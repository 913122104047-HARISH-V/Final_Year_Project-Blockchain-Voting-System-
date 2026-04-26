"""
Face Recognition Microservice — FIXED VERSION
FIX 2: Crops face region ONLY before embedding so background, clothing,
        and lighting environment are excluded from the comparison.
FIX 2: Threshold relaxed from 0.40 → 0.55 (cosine distance) to handle
        same person in different locations / lighting conditions.
FIX 2: All errors return a clear human-readable message — never silent.

Run: uvicorn main:app --host 0.0.0.0 --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import base64
import numpy as np
import cv2
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Face Recognition Service", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

deepface_module = None

def get_deepface():
    global deepface_module
    if deepface_module is None:
        from deepface import DeepFace
        deepface_module = DeepFace
    return deepface_module


def decode_base64_image(base64_str: str) -> np.ndarray:
    """Decode a base64 image string (with or without data-URL prefix) to a CV2 array."""
    if "," in base64_str:
        base64_str = base64_str.split(",")[1]
    img_bytes = base64.b64decode(base64_str)
    nparr = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image. Please try again with a valid photo.")
    return img


def crop_face_only(img: np.ndarray) -> np.ndarray:
    """
    FIX 2 (core fix): Detect and crop ONLY the face region from the image.
    This removes background, clothing, walls, and lighting environment from
    the embedding so comparisons are purely face-based regardless of location.
    """
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Try frontal face detection first
    frontal_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )
    faces = frontal_cascade.detectMultiScale(
        gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80)
    )

    # Fall back to profile face detection if frontal fails
    if len(faces) == 0:
        profile_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_profileface.xml"
        )
        faces = profile_cascade.detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=4, minSize=(60, 60)
        )

    if len(faces) == 0:
        raise ValueError(
            "No face detected. Please ensure:\n"
            "• Your face is clearly visible and well-lit\n"
            "• You are looking directly at the camera\n"
            "• Nothing is covering your face (mask, hat, sunglasses)"
        )

    # Use the largest detected face (most prominent)
    x, y, w, h = sorted(faces, key=lambda f: f[2] * f[3], reverse=True)[0]

    # Add 20% padding around face to include forehead and chin
    pad_x = int(w * 0.20)
    pad_y = int(h * 0.20)
    x1 = max(0, x - pad_x)
    y1 = max(0, y - pad_y)
    x2 = min(img.shape[1], x + w + pad_x)
    y2 = min(img.shape[0], y + h + pad_y)

    return img[y1:y2, x1:x2]


def cosine_distance(a: List[float], b: List[float]) -> float:
    """Convert embeddings to cosine distance (0 = identical, 2 = opposite)."""
    a_np = np.array(a, dtype=np.float64)
    b_np = np.array(b, dtype=np.float64)
    dot = np.dot(a_np, b_np)
    norm_a = np.linalg.norm(a_np)
    norm_b = np.linalg.norm(b_np)
    if norm_a == 0 or norm_b == 0:
        return 1.0
    similarity = dot / (norm_a * norm_b)
    return float(1.0 - similarity)


# ── Pydantic models ──────────────────────────────────────────────────────────────

class EmbedRequest(BaseModel):
    image: str  # base64-encoded image

class VerifyRequest(BaseModel):
    image: str           # base64-encoded live image
    embedding: List[float]  # stored embedding from DB

class EmbedResponse(BaseModel):
    success: bool
    embedding: List[float] = []
    message: str = ""

class VerifyResponse(BaseModel):
    success: bool
    verified: bool = False
    distance: float = 1.0
    threshold: float = 0.55
    message: str = ""
    hint: str = ""


# ── Endpoints ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "service": "face-recognition", "version": "2.0.0"}


@app.post("/embed", response_model=EmbedResponse)
async def generate_embedding(req: EmbedRequest):
    """
    Generate a face embedding from a base64 image.
    FIX 2: Crops face ONLY before passing to DeepFace so background is excluded.
    """
    try:
        img = decode_base64_image(req.image)

        # FIX 2: Crop face region first — only the face is embedded
        try:
            face_crop = crop_face_only(img)
        except ValueError as crop_err:
            return EmbedResponse(success=False, message=str(crop_err))

        df = get_deepface()
        result = df.represent(
            img_path=face_crop,
            model_name="Facenet",
            enforce_detection=False,  # Already cropped; skip re-detection
            detector_backend="skip",
        )

        if not result or len(result) == 0:
            return EmbedResponse(
                success=False,
                message="Could not generate face embedding. Please use a clearer, well-lit photo."
            )

        embedding = result[0]["embedding"]
        logger.info(f"Embedding generated, dimension: {len(embedding)}")
        return EmbedResponse(success=True, embedding=embedding)

    except ValueError as e:
        return EmbedResponse(success=False, message=str(e))
    except Exception as e:
        logger.error(f"Embedding error: {e}")
        return EmbedResponse(
            success=False,
            message="Face processing failed. Please use a well-lit, front-facing photo with no obstructions."
        )


@app.post("/verify", response_model=VerifyResponse)
async def verify_face(req: VerifyRequest):
    """
    Verify a live face against a stored embedding.
    FIX 2: Crops face ONLY — ignores background/clothing/walls.
    FIX 2: Threshold relaxed to 0.55 to handle different environments.
    FIX 2: Always returns a clear, specific error message — never silent.
    """
    # FIX 2: 0.55 instead of 0.40 — the original 0.40 was too strict and caused
    # legitimate users to fail when verified in a different room/lighting.
    # 0.55 is still secure for identity verification with Facenet embeddings.
    THRESHOLD = 0.55

    try:
        if not req.embedding or len(req.embedding) == 0:
            return VerifyResponse(
                success=False,
                verified=False,
                message="No registered face photo found for this account.",
                hint="Please contact the admin to re-upload your face photo."
            )

        img = decode_base64_image(req.image)

        # FIX 2: Crop face only — this is the main fix for location-based failures
        try:
            face_crop = crop_face_only(img)
        except ValueError as crop_err:
            # FIX 1+2: Return specific, actionable error instead of redirecting
            return VerifyResponse(
                success=False,
                verified=False,
                message=str(crop_err),
                hint="Move to a well-lit area and look straight at the camera."
            )

        df = get_deepface()
        result = df.represent(
            img_path=face_crop,
            model_name="Facenet",
            enforce_detection=False,
            detector_backend="skip",
        )

        if not result or len(result) == 0:
            return VerifyResponse(
                success=False,
                verified=False,
                message="Could not read your face from the live image.",
                hint="Try better lighting and look directly at the camera."
            )

        live_embedding = result[0]["embedding"]
        distance = cosine_distance(live_embedding, req.embedding)
        verified = distance <= THRESHOLD

        logger.info(
            f"Face verify: distance={distance:.4f}, threshold={THRESHOLD}, verified={verified}"
        )

        if verified:
            return VerifyResponse(
                success=True,
                verified=True,
                distance=round(distance, 4),
                threshold=THRESHOLD,
                message="Face matched successfully."
            )
        else:
            # FIX 1+2: Specific mismatch message — never redirect silently
            return VerifyResponse(
                success=True,
                verified=False,
                distance=round(distance, 4),
                threshold=THRESHOLD,
                message="Your face does not match the registered photo.",
                hint=(
                    "Tips: ensure good lighting, remove glasses or hat, "
                    "look straight at the camera. "
                    f"Similarity score: {round((1 - distance) * 100)}%."
                )
            )

    except ValueError as e:
        return VerifyResponse(success=False, verified=False, message=str(e))
    except Exception as e:
        logger.error(f"Verification error: {e}")
        return VerifyResponse(
            success=False,
            verified=False,
            message="Face verification service error. Please try again.",
            hint="If this persists, contact the system administrator."
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
