# Contact Sheet — Photography Portfolio

A photography portfolio with a filterable gallery, an interactive pin map, and shooting-habit
charts, powered by a small FastAPI backend and a static HTML/CSS/JS frontend.

## Structure

```
photo-site/
├── backend/
│   ├── main.py          # FastAPI app: /api/photos, /api/photos/{id}, /api/categories
│   ├── photos.json       # Your photo data lives here
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

## Run it

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

Then open **http://127.0.0.1:8000** — FastAPI serves both the API and the frontend from the
same origin, so there's no separate server to run.

## Add your own photos

Edit `backend/photos.json`. Each entry looks like:

```json
{
  "id": 9,
  "title": "Your Photo Title",
  "category": "landscape",   // landscape | street | portrait (or add your own — update the
                               // filter buttons in index.html and CATEGORY_COLORS in app.js)
  "url": "https://yourdomain.com/photos/full/9.jpg",
  "thumb": "https://yourdomain.com/photos/thumb/9.jpg",
  "date": "2025-07-01",
  "location": "Wherever you shot it",
  "lat": 0.0,
  "lng": 0.0,
  "camera": "Your Camera",
  "aperture": "f/2.8",
  "shutter": "1/250",
  "iso": 400,
  "focal_length": "35mm"
}
```

Right now `url`/`thumb` point at placeholder images from picsum.photos so you can see the site
working immediately. Swap them for your own images — either host them somewhere (S3, Cloudinary,
your own domain) and link directly, or drop them in `frontend/images/` and reference them as
`images/yourfile.jpg`.

**Adding a new category just works.** The filter buttons, map pin colors, and category chart are
all generated from whatever categories actually appear in `photos.json` (via the `/api/categories`
endpoint) — so adding `"category": "wildlife"` to a photo is enough; no HTML or JS edits needed.
New categories get an automatically assigned color from a small fallback palette in `app.js`
(`FALLBACK_COLORS`) — edit that list if you want to control the color yourself.

## What's using what

- **FastAPI** serves the photo data as JSON and hosts the static frontend files — no templating,
  just a clean API.
- **Leaflet** (`js` + `css` via CDN) renders the pin map, styled with a dark CARTO tile layer to
  match the site.
- **Chart.js** (via CDN) renders the two stat charts from the same photo data.
- Everything else — the grid, the EXIF hover ticket, scroll reveals, filter transitions — is
  plain CSS/JS, no framework.

## Next steps you might want

- Add a lightbox/fullscreen view when a photo is clicked (currently hover only shows the EXIF
  ticket).
- Add an admin route in FastAPI (with auth) to upload new photos + metadata instead of hand-editing
  `photos.json`.
- Swap `photos.json` for a real database (SQLite is a natural first step) once you're managing more
  than a few dozen photos.
- Deploy: the backend needs a host that runs Python continuously (Render, Fly.io, Railway, a VPS)
  since it's no longer a static site once FastAPI is serving it.
