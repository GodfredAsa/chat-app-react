from datetime import datetime
from pydantic import BaseModel, Field

from app.schemas.user import UserResponse


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=4096)


class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    created_at: datetime
    sender: UserResponse | None = None

    class Config:
        from_attributes = True
