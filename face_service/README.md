# Face Recognition Microservice

A FastAPI microservice using DeepFace + OpenCV for face embedding generation and verification.

## Setup

```bash
cd face_service
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Run

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The service will be available at `http://localhost:8000`.

## API Endpoints

### `POST /embed`
Generate a face embedding from a base64 image.

**Request:**
```json
{ "image": "base64_encoded_jpeg_string" }
```
**Response:**
```json
{ "success": true, "embedding": [0.123, -0.456, ...] }
```

### `POST /verify`
Verify a live face against a stored embedding.

**Request:**
```json
{
  "image": "base64_encoded_live_jpeg",
  "embedding": [0.123, -0.456, ...]
}
```
**Response:**
```json
{
  "success": true,
  "verified": true,
  "distance": 0.21,
  "threshold": 0.4
}
```

### `GET /health`
Health check.

## Notes
- Model: `Facenet` (128-dim embeddings)
- Threshold: cosine distance ≤ 0.4 = match
- First run downloads model weights (~90 MB) automatically
- For production, consider caching the model in memory and using GPU acceleration
