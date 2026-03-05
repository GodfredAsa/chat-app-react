from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import User, Conversation, ConversationParticipant, Message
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


def _unread_count(
    db: Session, conversation_id: int, user_id: int, last_read_at
) -> int:
    """Count messages in conversation from others after last_read_at."""
    q = (
        db.query(func.count(Message.id))
        .filter(
            Message.conversation_id == conversation_id,
            Message.sender_id != user_id,
        )
    )
    if last_read_at is not None:
        q = q.filter(Message.created_at > last_read_at)
    return q.scalar() or 0


@router.get("", response_model=list[ConversationWithParticipants])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all conversations the current user is part of, with unread_count."""
    participants = (
        db.query(ConversationParticipant)
        .filter(ConversationParticipant.user_id == current_user.id)
        .all()
    )
    part_by_conv = {p.conversation_id: p for p in participants}
    conv_ids = list(part_by_conv.keys())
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
        part = part_by_conv.get(c.id)
        unread = _unread_count(db, c.id, current_user.id, part.last_read_at if part else None)
        result.append(
            ConversationWithParticipants(
                id=c.id,
                created_at=c.created_at,
                participants=participants_list,
                unread_count=unread,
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
        unread_count=0,
    )


@router.post("/{conversation_id}/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_conversation_read(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark the conversation as read for the current user (updates last_read_at)."""
    if not _user_in_conversation(db, current_user.id, conversation_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant")
    part = (
        db.query(ConversationParticipant)
        .filter(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == current_user.id,
        )
        .first()
    )
    if part:
        part.last_read_at = datetime.utcnow()
        db.commit()
    return None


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
    part = (
        db.query(ConversationParticipant)
        .filter(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == current_user.id,
        )
        .first()
    )
    unread = _unread_count(
        db, conversation_id, current_user.id, part.last_read_at if part else None
    )
    return ConversationWithParticipants(
        id=conv.id,
        created_at=conv.created_at,
        participants=[p.user for p in conv.participants],
        unread_count=unread,
    )
