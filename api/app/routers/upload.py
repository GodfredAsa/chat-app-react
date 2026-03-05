"""Image and audio upload: save to api/images and api/audio, return URLs."""
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File

from app.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/upload", tags=["upload"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
ALLOWED_AUDIO_TYPES = {"audio/mpeg", "audio/mp3", "audio/wav", "audio/webm", "audio/ogg", "audio/mp4"}
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_AUDIO_SIZE = 5 * 1024 * 1024   # 5 MB

IMAGES_DIR = Path(__file__).resolve().parent.parent.parent / "images"
AUDIO_DIR = Path(__file__).resolve().parent.parent.parent / "audio"


def _ensure_images_dir() -> Path:
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    return IMAGES_DIR


def _get_extension(content_type: str) -> str:
    m = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/gif": ".gif",
        "image/webp": ".webp",
    }
    return m.get(content_type, ".jpg")


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Upload an image. File is stored in api/images. Returns URL path (e.g. /images/xxx.jpg).
    Allowed: JPEG, PNG, GIF, WebP; max 10 MB.
    """
    content_type = (file.content_type or "").strip().lower()
    if content_type not in ALLOWED_IMAGE_TYPES:
        name = (file.filename or "").lower()
        if not any(name.endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".gif", ".webp")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(ALLOWED_IMAGE_TYPES)}",
            )
        if name.endswith(".webp"):
            content_type = "image/webp"
        elif name.endswith(".gif"):
            content_type = "image/gif"
        elif name.endswith(".png"):
            content_type = "image/png"
        else:
            content_type = "image/jpeg"
    content = await file.read()
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Maximum size is 10 MB.",
        )
    ext = _get_extension(content_type)
    name = f"{uuid.uuid4().hex}{ext}"
    _ensure_images_dir()
    path = IMAGES_DIR / name
    path.write_bytes(content)
    return {"url": f"/images/{name}"}


def _ensure_audio_dir() -> Path:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    return AUDIO_DIR


def _get_audio_extension(content_type: str) -> str:
    m = {
        "audio/mpeg": ".mp3",
        "audio/mp3": ".mp3",
        "audio/wav": ".wav",
        "audio/webm": ".webm",
        "audio/ogg": ".ogg",
        "audio/mp4": ".m4a",
    }
    return m.get(content_type, ".webm")


@router.post("/audio", status_code=status.HTTP_201_CREATED)
async def upload_audio(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Upload an audio file (voice message). Stored in api/audio. Returns URL path (e.g. /audio/xxx.webm).
    Allowed: MP3, WAV, WebM, OGG, M4A; max 5 MB.
    """
    content_type = (file.content_type or "").strip().lower()
    if content_type not in ALLOWED_AUDIO_TYPES:
        name = (file.filename or "").lower()
        if not any(name.endswith(ext) for ext in (".mp3", ".wav", ".webm", ".ogg", ".m4a")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(ALLOWED_AUDIO_TYPES)}",
            )
        if name.endswith(".mp3"):
            content_type = "audio/mpeg"
        elif name.endswith(".wav"):
            content_type = "audio/wav"
        elif name.endswith(".webm"):
            content_type = "audio/webm"
        elif name.endswith(".ogg"):
            content_type = "audio/ogg"
        elif name.endswith(".m4a"):
            content_type = "audio/mp4"
        else:
            content_type = "audio/webm"
    content = await file.read()
    if len(content) > MAX_AUDIO_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Maximum size is 5 MB.",
        )
    ext = _get_audio_extension(content_type)
    name = f"{uuid.uuid4().hex}{ext}"
    _ensure_audio_dir()
    path = AUDIO_DIR / name
    path.write_bytes(content)
    return {"url": f"/audio/{name}"}
