"""Image upload: save to api/images and return URL."""
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File

from app.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/upload", tags=["upload"])

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# api/images directory
IMAGES_DIR = Path(__file__).resolve().parent.parent.parent / "images"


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
    if content_type not in ALLOWED_CONTENT_TYPES:
        name = (file.filename or "").lower()
        if not any(name.endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".gif", ".webp")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(ALLOWED_CONTENT_TYPES)}",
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
    if len(content) > MAX_FILE_SIZE:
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
