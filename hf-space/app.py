"""
Atelier Croquis — Serveur FastAPI pour Hugging Face Spaces (Docker, port 7860).
"""
from __future__ import annotations

import threading
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel, Field

import pipeline

app = FastAPI(title="Atelier Croquis — Serveur Python IA", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PreviewMaskRequest(BaseModel):
    image_base64: str
    positive_points: List[List[float]] = Field(default_factory=list)
    negative_points: List[List[float]] = Field(default_factory=list)


class GenerateRequest(BaseModel):
    image_base64: str
    positive_points: List[List[float]] = Field(default_factory=list)
    negative_points: List[List[float]] = Field(default_factory=list)
    num_steps: int = 5
    highlight_color: str = "red"
    difficulty: str = "beginner"
    subject_focus: Optional[str] = ""


def _prewarm_models() -> None:
    try:
        pipeline.ensure_models_loaded()
    except Exception:
        # L'erreur reste consultable via /health ou au premier appel
        pass


@app.on_event("startup")
def on_startup() -> None:
    threading.Thread(target=_prewarm_models, daemon=True).start()


@app.exception_handler(HTTPException)
async def http_exception_handler(_request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"ok": False, "detail": str(exc.detail)},
    )


@app.get("/", response_class=HTMLResponse)
def root():
    ready = pipeline.is_models_ready()
    badge = "Modèles prêts" if ready else "Chargement des modèles en cours…"
    color = "#16a34a" if ready else "#d97706"
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Atelier Croquis — Serveur Python</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #faf6f0; color: #1f1c18; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }}
    .card {{ background: #fff; border: 1px solid #d4c7b4; border-radius: 16px; padding: 28px; max-width: 520px; box-shadow: 0 10px 30px rgba(0,0,0,0.06); }}
    h1 {{ margin: 0 0 8px; font-size: 22px; }}
    .pill {{ display: inline-block; padding: 4px 10px; border-radius: 999px; background: {color}20; color: {color}; font-weight: 600; font-size: 13px; margin-bottom: 14px; }}
    code {{ background: #f3ede4; padding: 2px 6px; border-radius: 5px; font-size: 13px; }}
    li {{ margin: 6px 0; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>Atelier Croquis — Serveur Python</h1>
    <div class="pill">{badge}</div>
    <p>Moteur : <strong>SAM 2 Hiera Tiny</strong> + <strong>Informative Drawings LineArt</strong> (ONNX CPU).</p>
    <ul>
      <li><code>GET /health</code> — état du serveur</li>
      <li><code>POST /api/preview-mask</code> — aperçu rapide du détourage</li>
      <li><code>POST /api/generate</code> — génération des étapes de dessin</li>
    </ul>
    <p style="font-size:13px;color:#5f564c;margin-top:16px;">Copiez l’URL de ce Space dans <strong>Atelier Croquis → Configurer l’API → Serveur Python</strong>.</p>
  </div>
</body>
</html>"""


@app.get("/health")
def health():
    err = pipeline.get_models_error()
    return {
        "ok": True,
        "service": "atelier-croquis-python",
        "version": "1.0",
        "models_ready": pipeline.is_models_ready(),
        "models_error": err,
        "models": ["sam2-hiera-tiny", "informative-drawings-lineart"],
    }


@app.post("/api/preview-mask")
def api_preview_mask(req: PreviewMaskRequest):
    try:
        raw_bytes, img_rgb = pipeline.decode_image_base64(req.image_base64)
        return pipeline.preview_mask(
            raw_bytes,
            img_rgb,
            req.positive_points,
            req.negative_points,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Erreur lors de l’aperçu du masque : {exc}"
        ) from exc


@app.post("/api/generate")
def api_generate(req: GenerateRequest):
    try:
        raw_bytes, img_rgb = pipeline.decode_image_base64(req.image_base64)
        return pipeline.generate_tutorial(
            raw_bytes,
            img_rgb,
            req.positive_points,
            req.negative_points,
            num_steps=req.num_steps,
            highlight_color=req.highlight_color,
            difficulty=req.difficulty,
            subject_focus=req.subject_focus or "",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Erreur lors de la génération des étapes : {exc}"
        ) from exc
