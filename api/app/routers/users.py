from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import User, Conversation, ConversationParticipant, Message
from app.schemas.user import UserResponse
from app.schemas.message import MessageCreate, MessageResponse
from app.dependencies import get_current_user

router = APIRouter(prefix="/users", tags=["users"])


def _find_direct_conversation(db: Session, user_id_1: int, user_id_2: int) -> int | None:
    """Return conversation_id of the direct conversation between the two users, or None."""
    conv_id = (
        db.query(ConversationParticipant.conversation_id)
        .filter(ConversationParticipant.user_id.in_([user_id_1, user_id_2]))
        .group_by(ConversationParticipant.conversation_id)
        .having(func.count(ConversationParticipant.user_id) == 2)
        .scalar()
    )
    return conv_id


@router.get("", response_model=list[UserResponse])
def list_users(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    search: str | None = Query(None, min_length=1),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
):
    """List users (e.g. to start a conversation). Optionally filter by search. Excludes current user."""
    q = db.query(User).filter(User.id != current_user.id)
    if search:
        term = f"%{search}%"
        q = q.filter(
            (User.username.ilike(term)) | (User.email.ilike(term))
        )
    return q.offset(skip).limit(limit).all()


@router.post(
    "/{user_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Send a message to a user",
    description="Send a message from the current user to the user specified by `user_id`. "
    "If no direct conversation exists between the two users, one is created. "
    "Returns the created message and its conversation_id.",
)
def send_message_to_user(
    user_id: int,
    body: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a message to another user by their id. Creates a direct conversation if needed."""
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send a message to yourself",
        )
    recipient = db.query(User).filter(User.id == user_id).first()
    if not recipient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    conv_id = _find_direct_conversation(db, current_user.id, user_id)
    if conv_id is None:
        conv = Conversation()
        db.add(conv)
        db.flush()
        db.add(ConversationParticipant(user_id=current_user.id, conversation_id=conv.id))
        db.add(ConversationParticipant(user_id=user_id, conversation_id=conv.id))
        db.flush()
        conv_id = conv.id
    content = (body.content or "").strip()
    image_url = (body.image_url or "").strip() or None
    audio_url = (body.audio_url or "").strip() or None
    if image_url and len(image_url) > 2048:
        image_url = None
    if audio_url and len(audio_url) > 2048:
        audio_url = None
    if not content and not image_url and not audio_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message content, image or audio is required",
        )
    content = (content or " ")[:4096]
    message = Message(
        conversation_id=conv_id,
        sender_id=current_user.id,
        content=content,
        image_url=image_url,
        audio_url=audio_url,
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return MessageResponse(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        content=message.content,
        created_at=message.created_at,
        sender=current_user,
        image_url=message.image_url,
        audio_url=message.audio_url,
    )
