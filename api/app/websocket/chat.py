import json
from collections import defaultdict
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from app.database import SessionLocal
from app.models import User, Message, ConversationParticipant
from app.services.auth import decode_access_token


class ConnectionManager:
    """Per-conversation WebSocket room: conversation_id -> list of (user_id, websocket)."""

    def __init__(self):
        self.rooms: dict[int, list[tuple[int, WebSocket]]] = defaultdict(list)

    async def connect(
        self,
        websocket: WebSocket,
        conversation_id: int,
        user: User,
    ) -> None:
        await websocket.accept()
        self.rooms[conversation_id].append((user.id, websocket))

    def disconnect(self, conversation_id: int, user_id: int, websocket: WebSocket) -> None:
        if conversation_id in self.rooms:
            self.rooms[conversation_id] = [
                (uid, ws) for uid, ws in self.rooms[conversation_id]
                if ws != websocket or uid != user_id
            ]
            if not self.rooms[conversation_id]:
                del self.rooms[conversation_id]

    async def broadcast_in_room(
        self,
        conversation_id: int,
        payload: dict[str, Any],
        exclude_user_id: int | None = None,
    ) -> None:
        if conversation_id not in self.rooms:
            return
        dead = []
        for user_id, ws in self.rooms[conversation_id]:
            if exclude_user_id is not None and user_id == exclude_user_id:
                continue
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append((user_id, ws))
        for u, w in dead:
            self.rooms[conversation_id] = [
                (uid, ws) for uid, ws in self.rooms[conversation_id] if (uid, ws) != (u, w)
            ]

    async def send_to_others_in_room(
        self,
        conversation_id: int,
        from_user_id: int,
        payload: dict[str, Any],
    ) -> None:
        """Send payload to every participant in the room except from_user_id (e.g. for call signaling)."""
        await self.broadcast_in_room(conversation_id, payload, exclude_user_id=from_user_id)


manager = ConnectionManager()


def _user_in_conversation(db, user_id: int, conversation_id: int) -> bool:
    return (
        db.query(ConversationParticipant)
        .filter(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
        .first()
        is not None
    )


async def websocket_chat_endpoint(websocket: WebSocket, conversation_id: int) -> None:
    """Handle WebSocket for one conversation. Token must be in query: ?token=..."""
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4001)
        return
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        await websocket.close(code=4001)
        return
    user_id = payload.get("sub")
    if isinstance(user_id, str) and user_id.isdigit():
        user_id = int(user_id)
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            await websocket.close(code=4001)
            return
        if not _user_in_conversation(db, user.id, conversation_id):
            await websocket.close(code=4003)
            return
        await manager.connect(websocket, conversation_id, user)
        try:
            while True:
                data = await websocket.receive_text()
                try:
                    msg = json.loads(data)
                except json.JSONDecodeError:
                    await websocket.send_json({"type": "error", "detail": "Invalid JSON"})
                    continue
                # Call signaling: forward to other participant(s) only; include conversation_id for client
                if msg.get("type") == "call":
                    call_payload = {
                        "type": "call",
                        "conversation_id": conversation_id,
                        "from_user_id": user.id,
                        "call": msg.get("call"),  # "offer" | "answer" | "ice" | "hangup"
                        "sdp": msg.get("sdp"),
                        "sdp_type": msg.get("sdp_type"),
                        "candidate": msg.get("candidate"),
                    }
                    await manager.send_to_others_in_room(conversation_id, user.id, call_payload)
                    continue
                if msg.get("type") != "message":
                    await websocket.send_json({"type": "error", "detail": "Expected { type: 'message', ... } or { type: 'call', ... }"})
                    continue
                if "content" not in msg and "image_url" not in msg and "audio_url" not in msg:
                    await websocket.send_json({"type": "error", "detail": "content, image_url or audio_url required"})
                    continue
                content = msg.get("content")
                if not isinstance(content, str):
                    content = ""
                content = content.strip()[:4096]
                image_url = msg.get("image_url")
                audio_url = msg.get("audio_url")
                if not content and not (image_url if isinstance(image_url, str) else "") and not (audio_url if isinstance(audio_url, str) else ""):
                    await websocket.send_json({"type": "error", "detail": "content, image_url or audio_url required"})
                    continue
                if not content:
                    content = " "
                if image_url is not None and (not isinstance(image_url, str) or len(image_url) > 2048):
                    image_url = None
                if audio_url is not None and (not isinstance(audio_url, str) or len(audio_url) > 2048):
                    audio_url = None
                message = Message(
                    conversation_id=conversation_id,
                    sender_id=user.id,
                    content=content,
                    image_url=image_url or None,
                    audio_url=audio_url or None,
                )
                db.add(message)
                db.commit()
                db.refresh(message)
                from app.schemas.message import MessageResponse
                from app.schemas.user import UserResponse
                response_payload = {
                    "type": "message",
                    "message": {
                        "id": message.id,
                        "conversation_id": message.conversation_id,
                        "sender_id": message.sender_id,
                        "content": message.content,
                        "created_at": message.created_at.isoformat(),
                        "sender": UserResponse.model_validate(user).model_dump(),
                        "image_url": message.image_url,
                        "audio_url": message.audio_url,
                    },
                }
                await manager.broadcast_in_room(conversation_id, response_payload, exclude_user_id=None)
        except WebSocketDisconnect:
            pass
        finally:
            manager.disconnect(conversation_id, user.id, websocket)
    finally:
        db.close()
