from datetime import datetime
from pydantic import BaseModel

from app.schemas.user import UserResponse


class ConversationCreate(BaseModel):
    participant_ids: list[int]


class ConversationResponse(BaseModel):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationWithParticipants(ConversationResponse):
    participants: list[UserResponse]
    unread_count: int = 0
