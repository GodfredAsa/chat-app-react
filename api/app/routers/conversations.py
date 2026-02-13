from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import User, Conversation, ConversationParticipant
from app.schemas.conversation import (
    ConversationCreate,
    ConversationResponse,
    ConversationWithParticipants,
)
from app.dependencies import get_current_user

router = APIRouter(prefix="/conversations", tags=["conversations"])


def _user_in_conversation(db: Session, user_id: int, conversation_id: int) -> bool:
    return (
        db.query(ConversationParticipant)
        .filter(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
        .first()
        is not None
    )


@router.get("", response_model=list[ConversationWithParticipants])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all conversations the current user is part of."""
    participants = (
        db.query(ConversationParticipant)
        .filter(ConversationParticipant.user_id == current_user.id)
        .all()
    )
    conv_ids = [p.conversation_id for p in participants]
    conversations = (
        db.query(Conversation)
        .filter(Conversation.id.in_(conv_ids))
        .options(joinedload(Conversation.participants).joinedload(ConversationParticipant.user))
        .order_by(Conversation.created_at.desc())
        .all()
    )
    result = []
    for c in conversations:
        participants_list = [p.user for p in c.participants]
        result.append(
            ConversationWithParticipants(
                id=c.id,
                created_at=c.created_at,
                participants=participants_list,
            )
        )
    return result


@router.post("", response_model=ConversationWithParticipants, status_code=status.HTTP_201_CREATED)
def create_conversation(
    data: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new conversation with the given participant user IDs. Current user is added automatically."""
    all_ids = set(data.participant_ids) | {current_user.id}
    if len(all_ids) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one other participant is required",
        )
    # Validate users exist
    users = db.query(User).filter(User.id.in_(all_ids)).all()
    if len(users) != len(all_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more participant IDs are invalid",
        )
    conv = Conversation()
    db.add(conv)
    db.flush()
    for uid in all_ids:
        db.add(ConversationParticipant(user_id=uid, conversation_id=conv.id))
    db.commit()
    db.refresh(conv)
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conv.id)
        .options(joinedload(Conversation.participants).joinedload(ConversationParticipant.user))
        .first()
    )
    participants_list = [p.user for p in conv.participants]
    return ConversationWithParticipants(
        id=conv.id,
        created_at=conv.created_at,
        participants=participants_list,
    )


@router.get("/{conversation_id}", response_model=ConversationWithParticipants)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a single conversation by ID. User must be a participant."""
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id)
        .options(joinedload(Conversation.participants).joinedload(ConversationParticipant.user))
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    if not _user_in_conversation(db, current_user.id, conversation_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant")
    return ConversationWithParticipants(
        id=conv.id,
        created_at=conv.created_at,
        participants=[p.user for p in conv.participants],
    )
