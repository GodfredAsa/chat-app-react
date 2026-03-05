from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_redoc_html
from fastapi.staticfiles import StaticFiles
from fastapi import WebSocket

from app.config import settings
from app.routers import auth, users, conversations, messages, upload
from app.websocket.chat import websocket_chat_endpoint

IMAGES_DIR = Path(__file__).resolve().parent.parent / "images"
AUDIO_DIR = Path(__file__).resolve().parent.parent / "audio"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title="Chat App API",
    description="REST + WebSocket API for the chat application.",
    version="1.0.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url=None,  # We serve ReDoc via custom route below
)


@app.get("/redoc", include_in_schema=False)
async def redoc_html():
    """Serve ReDoc using jsDelivr CDN (often more reliable than default)."""
    return get_redoc_html(
        openapi_url=app.openapi_url,
        title=app.title + " - ReDoc",
        redoc_js_url="https://cdn.jsdelivr.net/npm/redoc@next/bundles/redoc.standalone.js",
        redoc_favicon_url="https://fastapi.tiangolo.com/img/favicon.png",
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(conversations.router)
app.include_router(messages.router)
app.include_router(upload.router)
app.mount("/images", StaticFiles(directory=str(IMAGES_DIR)), name="images")
app.mount("/audio", StaticFiles(directory=str(AUDIO_DIR)), name="audio")


@app.websocket("/ws/conversations/{conversation_id}")
async def ws_conversation(websocket: WebSocket, conversation_id: int):
    await websocket_chat_endpoint(websocket, conversation_id)
