"""
Photography portfolio backend.

Serves:
  - GET /api/photos          -> list of photos with EXIF-style metadata + geo pins
  - GET /api/photos/{id}     -> single photo
  - GET /                    -> static frontend (index.html, css, js)

Run:
  pip install -r requirements.txt
  uvicorn main:app --reload
Then open http://127.0.0.1:8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import json

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"
DATA_FILE = BASE_DIR / "photos.json"

app = FastAPI(title="Photography Portfolio API")

# Not strictly needed once frontend + API are served from the same origin,
# but handy if you ever run the frontend separately during development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def load_photos():
    with open(DATA_FILE, "r") as f:
        return json.load(f)


@app.get("/api/photos")
def get_photos(category: str | None = None):
    photos = load_photos()
    if category and category != "all":
        photos = [p for p in photos if p["category"] == category]
    return photos


@app.get("/api/photos/{photo_id}")
def get_photo(photo_id: int):
    photos = load_photos()
    for p in photos:
        if p["id"] == photo_id:
            return p
    raise HTTPException(status_code=404, detail="Photo not found")


@app.get("/api/categories")
def get_categories():
    photos = load_photos()
    return sorted({p["category"] for p in photos})


# Serve the static frontend last, so /api/* routes above take priority.
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
