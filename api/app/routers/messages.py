from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import User, Message, ConversationParticipant
from app.schemas.message import MessageResponse
from app.dependencies import get_current_user

router = APIRouter(tags=["messages"])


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


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageResponse])
def list_messages(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
):
    """Paginated message history for a conversation. User must be a participant."""
    if not _user_in_conversation(db, current_user.id, conversation_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant")
    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .options(joinedload(Message.sender))
        .order_by(Message.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    # Return chronological order (oldest first) for display
    messages = list(reversed(messages))
    return [
        MessageResponse(
            id=m.id,
            conversation_id=m.conversation_id,
            sender_id=m.sender_id,
            content=m.content,
            created_at=m.created_at,
            sender=m.sender,
            image_url=m.image_url,
            audio_url=m.audio_url,
        )
        for m in messages
    ]
