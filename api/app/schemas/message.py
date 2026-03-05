from datetime import datetime
from pydantic import BaseModel, Field

from app.schemas.user import UserResponse


class MessageCreate(BaseModel):
    content: str = Field("", max_length=4096)
    image_url: str | None = None
    audio_url: str | None = None


class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    created_at: datetime
    sender: UserResponse | None = None
    image_url: str | None = None
    audio_url: str | None = None

    class Config:
        from_attributes = True
