"""
Atelier Croquis — Pipeline Python de détourage et décomposition progressive.
Utilise SAM 2 Hiera Tiny (ONNX) + Informative Drawings LineArt (ONNX) +
vectorisation et tri hiérarchique des traits.
"""
from __future__ import annotations

import base64
import hashlib
import io
import math
import os
import shutil
import threading
import time
from collections import OrderedDict
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
import onnxruntime as ort
from huggingface_hub import hf_hub_download
from PIL import Image, ImageDraw
from skimage.morphology import skeletonize

CANVAS_SIZE = 800
MARGIN_RATIO = 0.06
PREVIEW_MAX_SIDE = 720
MAX_EMBEDDING_CACHE = 6
ALLOWED_STEPS = (4, 5, 6, 8)

MODEL_SPECS = (
    ("onnx-community/sam2-hiera-tiny", "onnx/vision_encoder.onnx", "sam2_hiera_tiny_encoder.onnx"),
    ("onnx-community/sam2-hiera-tiny", "onnx/prompt_encoder_mask_decoder.onnx", "sam2_hiera_tiny_decoder.onnx"),
    ("rocca/informative-drawings-line-art-onnx", "model.onnx", "informative_lineart.onnx"),
)

_MODELS_DIR = os.environ.get("CROQUIS_MODELS_DIR", "/tmp/croquis_models")
_model_lock = threading.Lock()
_cache_lock = threading.Lock()
_sessions: Dict[str, ort.InferenceSession] = {}
_models_ready = False
_models_error: Optional[str] = None
_embedding_cache: "OrderedDict[str, dict]" = OrderedDict()


def is_models_ready() -> bool:
    return _models_ready


def get_models_error() -> Optional[str]:
    return _models_error


def _download_if_missing(repo_id: str, remote_name: str, local_name: str) -> str:
    os.makedirs(_MODELS_DIR, exist_ok=True)
    local_path = os.path.join(_MODELS_DIR, local_name)
    if os.path.exists(local_path) and os.path.getsize(local_path) > 1024:
        return local_path
    downloaded = hf_hub_download(repo_id=repo_id, filename=remote_name)
    tmp_path = local_path + ".tmp"
    shutil.copyfile(downloaded, tmp_path)
    os.replace(tmp_path, local_path)
    return local_path


def ensure_models_loaded() -> None:
    """Télécharge (si besoin) et charge en RAM les 3 sessions ONNX une seule fois."""
    global _models_ready, _models_error
    if _models_ready:
        return
    with _model_lock:
        if _models_ready:
            return
        try:
            providers = ["CPUExecutionProvider"]
            paths = {}
            for repo_id, remote_name, local_name in MODEL_SPECS:
                paths[local_name] = _download_if_missing(repo_id, remote_name, local_name)

            opts = ort.SessionOptions()
            opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL

            _sessions["sam_encoder"] = ort.InferenceSession(
                paths["sam2_hiera_tiny_encoder.onnx"], sess_options=opts, providers=providers
            )
            _sessions["sam_decoder"] = ort.InferenceSession(
                paths["sam2_hiera_tiny_decoder.onnx"], sess_options=opts, providers=providers
            )
            _sessions["lineart"] = ort.InferenceSession(
                paths["informative_lineart.onnx"], sess_options=opts, providers=providers
            )
            _models_error = None
            _models_ready = True
        except Exception as exc:
            _models_error = str(exc)
            raise


def decode_image_base64(image_b64: str) -> Tuple[bytes, np.ndarray]:
    """Accepte du base64 brut ou une data URL (data:image/...;base64,...)."""
    if not image_b64 or not isinstance(image_b64, str):
        raise ValueError("Image manquante ou vide.")
    raw_str = image_b64.strip()
    if "," in raw_str and raw_str.lower().startswith("data:"):
        raw_str = raw_str.split(",", 1)[1].strip()
    try:
        raw_bytes = base64.b64decode(raw_str, validate=False)
    except Exception as exc:
        raise ValueError("Impossible de décoder l’image en base64.") from exc
    if not raw_bytes:
        raise ValueError("Les données de l’image sont vides.")
    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    except Exception as exc:
        raise ValueError("Format d’image invalide (JPG, PNG ou WebP attendu).") from exc

    # Garde une résolution raisonnable pour la rapidité CPU
    w, h = pil_img.size
    max_side = max(w, h)
    if max_side > 1600:
        scale = 1600.0 / float(max_side)
        pil_img = pil_img.resize(
            (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
            Image.Resampling.LANCZOS,
        )
    img_rgb = np.array(pil_img, dtype=np.uint8)
    return raw_bytes, img_rgb


def _normalize_points(points: Optional[List[List[float]]]) -> List[Tuple[float, float]]:
    result: List[Tuple[float, float]] = []
    if not points:
        return result
    for pt in points:
        if not isinstance(pt, (list, tuple)) or len(pt) < 2:
            continue
        try:
            nx = float(pt[0])
            ny = float(pt[1])
        except (TypeError, ValueError):
            continue
        if not (math.isfinite(nx) and math.isfinite(ny)):
            continue
        result.append((max(0.0, min(1.0, nx)), max(0.0, min(1.0, ny))))
    return result


def _get_or_compute_embeddings(image_key: str, img_rgb: np.ndarray) -> Tuple[dict, bool]:
    """Calcule ou réutilise l'embedding SAM 2 pour une photo donnée (LRU max 6)."""
    with _cache_lock:
        cached = _embedding_cache.get(image_key)
        if cached is not None:
            _embedding_cache.move_to_end(image_key)
            return cached, True

    H, W = img_rgb.shape[:2]
    scale = 1024.0 / float(max(H, W))
    rw = max(1, int(round(W * scale)))
    rh = max(1, int(round(H * scale)))
    interp = cv2.INTER_AREA if scale < 1.0 else cv2.INTER_CUBIC
    resized = cv2.resize(img_rgb, (rw, rh), interpolation=interp)

    x = resized.astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    x = (x - mean) / std
    padded = np.zeros((1024, 1024, 3), dtype=np.float32)
    padded[:rh, :rw, :] = x
    pixel_values = np.transpose(padded, (2, 0, 1))[None, ...]

    high_res_0, high_res_1, image_embeddings = _sessions["sam_encoder"].run(
        None, {"pixel_values": pixel_values}
    )
    entry = {
        "high_res_0": high_res_0,
        "high_res_1": high_res_1,
        "image_embeddings": image_embeddings,
        "rw": rw,
        "rh": rh,
        "orig_w": W,
        "orig_h": H,
    }
    with _cache_lock:
        _embedding_cache[image_key] = entry
        _embedding_cache.move_to_end(image_key)
        while len(_embedding_cache) > MAX_EMBEDDING_CACHE:
            _embedding_cache.popitem(last=False)
    return entry, False


def _segment_with_sam2(
    image_key: str,
    img_rgb: np.ndarray,
    pos_norm: List[Tuple[float, float]],
    neg_norm: List[Tuple[float, float]],
) -> Tuple[np.ndarray, float, bool]:
    ensure_models_loaded()
    effective_pos = pos_norm if pos_norm else [(0.5, 0.5)]
    emb, was_cached = _get_or_compute_embeddings(image_key, img_rgb)

    rw, rh = emb["rw"], emb["rh"]
    W, H = emb["orig_w"], emb["orig_h"]

    pts = [[nx * rw, ny * rh] for nx, ny in effective_pos] + [
        [nx * rw, ny * rh] for nx, ny in neg_norm
    ]
    labels = [1.0] * len(effective_pos) + [0.0] * len(neg_norm)

    pred_masks, iou_scores = _sessions["sam_decoder"].run(
        None,
        {
            "image_embeddings": emb["image_embeddings"],
            "high_res_feats_0": emb["high_res_0"],
            "high_res_feats_1": emb["high_res_1"],
            "input_points": np.array([pts], dtype=np.float32),
            "input_labels": np.array([labels], dtype=np.float32),
            "input_masks": np.zeros((1, 1, 256, 256), dtype=np.float32),
            "has_input_masks": np.array([0.0], dtype=np.float32),
        },
    )

    scores = iou_scores[0]
    best_idx = int(np.argmax(scores))
    best_iou = float(scores[best_idx])
    pm_h, pm_w = pred_masks.shape[2], pred_masks.shape[3]
    valid_h = max(1, int(round(rh * (pm_h / 1024.0))))
    valid_w = max(1, int(round(rw * (pm_w / 1024.0))))

    best_crop = pred_masks[0, best_idx, :valid_h, :valid_w]
    full_logit = cv2.resize(best_crop, (W, H), interpolation=cv2.INTER_LINEAR)
    raw_mask = (full_logit > 0.0).astype(np.uint8)

    if raw_mask.sum() < 100:
        # Filet de sécurité si les points ont vidé tout le masque
        raw_mask = (full_logit > -1.0).astype(np.uint8)
    if raw_mask.sum() < 100:
        raise ValueError(
            "Aucun sujet détecté avec ces points. Essayez de placer au moins un point (+) sur le personnage ou l’objet."
        )

    # Fermeture douce sans ouverture agressive (préserve tresses, oreilles, chaussures)
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    clean_mask = cv2.morphologyEx(raw_mask, cv2.MORPH_CLOSE, k_close)

    # Garde uniquement les composantes connectées contenant au moins un point (+)
    num_l, cc = cv2.connectedComponents(clean_mask)
    keep = np.zeros_like(clean_mask)
    for nx, ny in effective_pos:
        px = int(np.clip(round(nx * W), 0, W - 1))
        py = int(np.clip(round(ny * H), 0, H - 1))
        lbl = cc[py, px]
        if lbl > 0:
            keep[cc == lbl] = 1
    if keep.sum() > 200:
        clean_mask = keep

    # Remplit uniquement les petits trous internes (< 9000 px) pour conserver les exclusions franches
    inv = (1 - clean_mask).astype(np.uint8)
    n_inv, cc_inv, stats_inv, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    border_labels = set()
    border_labels.update(np.unique(cc_inv[0, :]).tolist())
    border_labels.update(np.unique(cc_inv[-1, :]).tolist())
    border_labels.update(np.unique(cc_inv[:, 0]).tolist())
    border_labels.update(np.unique(cc_inv[:, -1]).tolist())
    # Adapte le seuil de remplissage à la taille de l'image
    area_thresh = max(1500, int(9000 * (W * H) / (1126.0 * 2000.0)))
    for l in range(1, n_inv):
        if l in border_labels:
            continue
        if stats_inv[l, cv2.CC_STAT_AREA] < area_thresh:
            clean_mask[cc_inv == l] = 1

    return clean_mask, best_iou, was_cached


def _pil_to_data_url(img: Image.Image, fmt: str = "PNG", quality: int = 88) -> str:
    buf = io.BytesIO()
    if fmt.upper() == "JPEG":
        img.convert("RGB").save(buf, format="JPEG", quality=quality, optimize=True)
        mime = "image/jpeg"
    else:
        img.save(buf, format="PNG", optimize=True)
        mime = "image/png"
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def preview_mask(
    image_bytes: bytes,
    img_rgb: np.ndarray,
    positive_points: Optional[List[List[float]]],
    negative_points: Optional[List[List[float]]],
) -> dict:
    """Renvoie une image d'aperçu JPEG du masque courant (réutilise l'embedding en cache)."""
    t0 = time.perf_counter()
    image_key = hashlib.sha256(image_bytes).hexdigest()
    pos_norm = _normalize_points(positive_points)
    neg_norm = _normalize_points(negative_points)

    mask, best_iou, was_cached = _segment_with_sam2(image_key, img_rgb, pos_norm, neg_norm)
    area_pct = float(100.0 * mask.mean())

    vis = img_rgb.copy()
    vis[mask == 0] = (vis[mask == 0].astype(np.float32) * 0.24 + 255.0 * 0.76).astype(np.uint8)
    cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    thickness = max(3, int(round(max(img_rgb.shape[:2]) / 320.0)))
    cv2.drawContours(vis, cnts, -1, (22, 163, 74), thickness=thickness)

    pil_vis = Image.fromarray(vis)
    if max(pil_vis.size) > PREVIEW_MAX_SIDE:
        pil_vis.thumbnail((PREVIEW_MAX_SIDE, PREVIEW_MAX_SIDE), Image.Resampling.LANCZOS)

    elapsed_ms = int(round((time.perf_counter() - t0) * 1000.0))
    return {
        "ok": True,
        "preview_overlay_data_url": _pil_to_data_url(pil_vis, fmt="JPEG", quality=85),
        "mask_area_pct": round(area_pct, 1),
        "iou": round(best_iou, 3),
        "cached_embedding": was_cached,
        "elapsed_ms": elapsed_ms,
    }


def _isolate_and_center(
    img_rgb: np.ndarray, mask: np.ndarray, size: int = CANVAS_SIZE, margin_ratio: float = MARGIN_RATIO
) -> Tuple[np.ndarray, np.ndarray]:
    ys, xs = np.where(mask > 0)
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())

    pad = 12
    h, w = img_rgb.shape[:2]
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(w - 1, x1 + pad)
    y1 = min(h - 1, y1 + pad)

    crop_rgb = img_rgb[y0 : y1 + 1, x0 : x1 + 1]
    crop_mask = (mask[y0 : y1 + 1, x0 : x1 + 1] * 255).astype(np.uint8)

    soft_alpha = cv2.GaussianBlur(crop_mask, (3, 3), 0).astype(np.float32) / 255.0
    comp = crop_rgb.astype(np.float32) * soft_alpha[..., None] + 255.0 * (1.0 - soft_alpha[..., None])
    comp = np.clip(comp, 0, 255).astype(np.uint8)

    ch, cw = comp.shape[:2]
    avail = int(round(size * (1.0 - 2.0 * margin_ratio)))
    scale = min(avail / float(max(1, cw)), avail / float(max(1, ch)))
    dw = max(1, int(round(cw * scale)))
    dh = max(1, int(round(ch * scale)))

    interp = cv2.INTER_AREA if scale < 1.0 else cv2.INTER_CUBIC
    resized_rgb = cv2.resize(comp, (dw, dh), interpolation=interp)
    resized_mask = cv2.resize(crop_mask, (dw, dh), interpolation=interp)
    resized_mask = (resized_mask >= 128).astype(np.uint8)

    canvas_rgb = np.full((size, size, 3), 255, dtype=np.uint8)
    canvas_mask = np.zeros((size, size), dtype=np.uint8)
    dx = (size - dw) // 2
    dy = (size - dh) // 2
    canvas_rgb[dy : dy + dh, dx : dx + dw] = resized_rgb
    canvas_mask[dy : dy + dh, dx : dx + dw] = resized_mask
    return canvas_rgb, canvas_mask


def _extract_clean_lineart(
    centered_rgb: np.ndarray, centered_mask: np.ndarray, difficulty: str = "beginner", infer_size: int = 640
) -> np.ndarray:
    ensure_models_loaded()
    h, w = centered_rgb.shape[:2]
    resized = cv2.resize(centered_rgb, (infer_size, infer_size), interpolation=cv2.INTER_AREA)
    x = resized.astype(np.float32) / 255.0
    x = np.transpose(x, (2, 0, 1))[None, ...]

    sess = _sessions["lineart"]
    in_name = sess.get_inputs()[0].name
    out = sess.run(None, {in_name: x})[0][0, 0]

    if float(out.max()) > 2.0:
        la_gray = np.clip(out, 0, 255).astype(np.uint8)
    else:
        la_gray = np.clip(out * 255.0, 0, 255).astype(np.uint8)
    la_gray = cv2.resize(la_gray, (w, h), interpolation=cv2.INTER_CUBIC)

    gray = cv2.cvtColor(centered_rgb, cv2.COLOR_RGB2GRAY)
    blur = cv2.GaussianBlur(gray, (0, 0), sigmaX=7)
    local_dark = np.clip((blur.astype(np.float32) - gray.astype(np.float32)) / 58.0, 0.0, 1.0)
    true_ink = np.clip((88.0 - gray.astype(np.float32)) / 62.0, 0.0, 1.0)

    k_erode = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    inner_mask = cv2.erode(centered_mask, k_erode, iterations=1)

    inv = (255.0 - la_gray.astype(np.float32)) / 255.0
    suppression = 0.12 if difficulty == "intermediate" else 0.17
    denom = 0.70 if difficulty == "intermediate" else 0.66
    la_s = np.clip((inv - suppression) / denom, 0.0, 1.0) * inner_mask

    ink_weight = 0.85 if difficulty == "intermediate" else 0.80
    dark_weight = 0.65 if difficulty == "intermediate" else 0.55
    ink_strength = np.maximum(la_s, ink_weight * np.maximum(true_ink, dark_weight * local_dark) * inner_mask)
    return np.clip(ink_strength, 0.0, 1.0)


def _chaikin_smooth(pts: np.ndarray, iterations: int = 3, closed: bool = True) -> np.ndarray:
    arr = pts.astype(np.float32)
    for _ in range(iterations):
        n = len(arr)
        if n < (3 if closed else 2):
            break
        out = []
        if not closed:
            out.append(arr[0])
        limit = n if closed else n - 1
        for i in range(limit):
            p0 = arr[i]
            p1 = arr[(i + 1) % n]
            out.append(0.75 * p0 + 0.25 * p1)
            out.append(0.25 * p0 + 0.75 * p1)
        if not closed:
            out.append(arr[-1])
        arr = np.array(out, dtype=np.float32)
    return arr


def _fit_construction_guides(mask: np.ndarray):
    h, w = mask.shape
    ys, xs = np.where(mask > 0)
    top, bot = int(ys.min()), int(ys.max())
    bh = max(1, bot - top)

    guides = []

    def add_ellipse_for_band(mask_band: np.ndarray, label: str, scale_x=1.0, scale_y=1.0, min_area=500):
        pts_y, pts_x = np.where(mask_band > 0)
        if len(pts_x) < min_area:
            return None
        cnts, _ = cv2.findContours(mask_band.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        if not cnts:
            return None
        largest = max(cnts, key=cv2.contourArea)
        if len(largest) >= 5 and cv2.contourArea(largest) >= min_area:
            (cx, cy), (ma, MA), angle = cv2.fitEllipse(largest)
            rx = max(12.0, (ma * 0.5) * scale_x)
            ry = max(12.0, (MA * 0.5) * scale_y)
            g = {"type": "ellipse", "cx": cx, "cy": cy, "rx": rx, "ry": ry, "angle": angle, "label": label}
            guides.append(g)
            return g
        return None

    head_band = np.zeros_like(mask)
    head_band[top : int(top + bh * 0.27), :] = mask[top : int(top + bh * 0.27), :]
    k_h = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))
    head_core = cv2.morphologyEx(head_band, cv2.MORPH_OPEN, k_h)
    head_g = add_ellipse_for_band(head_core, "head", scale_x=0.98, scale_y=1.02, min_area=1000)

    belly_band = np.zeros_like(mask)
    belly_band[int(top + bh * 0.23) : int(top + bh * 0.80), :] = mask[
        int(top + bh * 0.23) : int(top + bh * 0.80), :
    ]
    k_b = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    belly_core = cv2.morphologyEx(belly_band, cv2.MORPH_OPEN, k_b)
    belly_g = add_ellipse_for_band(belly_core, "body", scale_x=0.96, scale_y=0.98, min_area=3000)

    feet_band = np.zeros_like(mask)
    y_f0 = int(top + bh * 0.78)
    feet_band[y_f0 : bot + 1, :] = mask[y_f0 : bot + 1, :]
    num_l, cc = cv2.connectedComponents(feet_band)
    comps = []
    for l in range(1, num_l):
        area = int((cc == l).sum())
        if area > 900:
            comps.append((area, l))
    comps.sort(reverse=True)
    for _, l in comps[:2]:
        add_ellipse_for_band((cc == l).astype(np.uint8), "base", scale_x=0.95, scale_y=0.92, min_area=900)

    if not guides:
        add_ellipse_for_band(mask, "body", scale_x=0.96, scale_y=0.96, min_area=200)

    axes = []
    if head_g and belly_g:
        cx_axis = head_g["cx"] * 0.45 + belly_g["cx"] * 0.55
        axes.append((cx_axis, max(16, top - 8), cx_axis, min(h - 16, bot + 8)))
    elif belly_g:
        cx_axis = belly_g["cx"]
        axes.append((cx_axis, max(16, top - 8), cx_axis, min(h - 16, bot + 8)))
    else:
        cx_axis = float(xs.mean())
        axes.append((cx_axis, max(16, top - 8), cx_axis, min(h - 16, bot + 8)))

    if head_g:
        axes.append((head_g["cx"] - head_g["rx"] * 0.9, head_g["cy"], head_g["cx"] + head_g["rx"] * 0.9, head_g["cy"]))
        axes.append((head_g["cx"], head_g["cy"] - head_g["ry"] * 0.9, head_g["cx"], head_g["cy"] + head_g["ry"] * 0.9))

    return guides, axes


def _draw_dashed_ellipse(draw: ImageDraw.ImageDraw, g: dict, color, width: int = 3, dash: int = 10, gap: int = 7):
    cx, cy, rx, ry = g["cx"], g["cy"], g["rx"], g["ry"]
    ang = math.radians(g["angle"])
    ca, sa = math.cos(ang), math.sin(ang)
    perim = math.pi * (3 * (rx + ry) - math.sqrt(max(1.0, (3 * rx + ry) * (rx + 3 * ry))))
    steps = max(90, int(perim / 2.5))
    pts = []
    for i in range(steps + 1):
        t = (2.0 * math.pi * i) / steps
        lx = rx * math.cos(t)
        ly = ry * math.sin(t)
        pts.append((cx + lx * ca - ly * sa, cy + lx * sa + ly * ca))

    drawing = True
    acc = 0.0
    seg = [pts[0]]
    for i in range(1, len(pts)):
        d = math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
        acc += d
        seg.append(pts[i])
        limit = dash if drawing else gap
        if acc >= limit:
            if drawing and len(seg) >= 2:
                draw.line(seg, fill=color, width=width, joint="curve")
            drawing = not drawing
            acc = 0.0
            seg = [pts[i]]
    if drawing and len(seg) >= 2:
        draw.line(seg, fill=color, width=width, joint="curve")


def _draw_dashed_line(draw: ImageDraw.ImageDraw, x1, y1, x2, y2, color, width: int = 2, dash: int = 9, gap: int = 7):
    dist = math.hypot(x2 - x1, y2 - y1)
    if dist < 1:
        return
    ux, uy = (x2 - x1) / dist, (y2 - y1) / dist
    pos = 0.0
    while pos < dist:
        end = min(dist, pos + dash)
        draw.line([(x1 + ux * pos, y1 + uy * pos), (x1 + ux * end, y1 + uy * end)], fill=color, width=width)
        pos += dash + gap


def _extract_outer_contours(mask: np.ndarray):
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    smoothed = []
    for cnt in contours:
        if cv2.contourArea(cnt) < 250:
            continue
        approx = cv2.approxPolyDP(cnt, 1.8, True).reshape(-1, 2)
        if len(approx) >= 4:
            smoothed.append(_chaikin_smooth(approx, iterations=3, closed=True))
    return smoothed


def _trace_skeleton_strokes(ink_strength: np.ndarray, difficulty: str = "beginner"):
    binary_thresh = 0.21 if difficulty == "intermediate" else 0.25
    min_len = 8 if difficulty == "intermediate" else 11
    min_area = 6 if difficulty == "intermediate" else 9

    binary = (ink_strength >= binary_thresh).astype(np.uint8)
    num_l, cc, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    cleaned = np.zeros_like(binary)
    for l in range(1, num_l):
        if stats[l, cv2.CC_STAT_AREA] >= min_area:
            cleaned[cc == l] = 1

    skel = skeletonize(cleaned > 0).astype(np.uint8)
    h, w = skel.shape
    kernel = np.array([[1, 1, 1], [1, 0, 1], [1, 1, 1]], dtype=np.uint8)
    deg = cv2.filter2D(skel, cv2.CV_8U, kernel) * skel

    neighbors_offsets = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    visited_edges = set()
    raw_strokes = []

    def get_neighbors(y, x):
        return [
            (y + dy, x + dx)
            for dy, dx in neighbors_offsets
            if 0 <= y + dy < h and 0 <= x + dx < w and skel[y + dy, x + dx]
        ]

    def edge_key(p1, p2):
        return (p1, p2) if p1 < p2 else (p2, p1)

    ys, xs = np.where((skel == 1) & (deg != 2))
    for sy, sx in zip(ys.tolist(), xs.tolist()):
        for ny, nx in get_neighbors(sy, sx):
            ek = edge_key((sy, sx), (ny, nx))
            if ek in visited_edges:
                continue
            visited_edges.add(ek)
            chain = [(sx, sy), (nx, ny)]
            prev, curr = (sy, sx), (ny, nx)
            while True:
                if deg[curr[0], curr[1]] != 2:
                    break
                nbs = [nb for nb in get_neighbors(curr[0], curr[1]) if nb != prev]
                if not nbs:
                    break
                nxt = nbs[0]
                ek2 = edge_key(curr, nxt)
                if ek2 in visited_edges:
                    break
                visited_edges.add(ek2)
                chain.append((nxt[1], nxt[0]))
                prev, curr = curr, nxt
            if len(chain) >= 2:
                raw_strokes.append(np.array(chain, dtype=np.float32))

    lys, lxs = np.where(skel == 1)
    for sy, sx in zip(lys.tolist(), lxs.tolist()):
        for ny, nx in get_neighbors(sy, sx):
            ek = edge_key((sy, sx), (ny, nx))
            if ek in visited_edges:
                continue
            visited_edges.add(ek)
            chain = [(sx, sy), (nx, ny)]
            prev, curr = (sy, sx), (ny, nx)
            while True:
                nbs = [nb for nb in get_neighbors(curr[0], curr[1]) if nb != prev]
                if not nbs:
                    break
                nxt = nbs[0]
                ek2 = edge_key(curr, nxt)
                if ek2 in visited_edges:
                    break
                visited_edges.add(ek2)
                chain.append((nxt[1], nxt[0]))
                prev, curr = curr, nxt
                if curr == (sy, sx):
                    break
            if len(chain) >= 3:
                raw_strokes.append(np.array(chain, dtype=np.float32))

    strokes = []
    for chain in raw_strokes:
        diffs = np.diff(chain, axis=0)
        length = float(np.hypot(diffs[:, 0], diffs[:, 1]).sum())
        if length < min_len:
            continue
        xi = np.clip(np.round(chain[:, 0]).astype(int), 0, w - 1)
        yi = np.clip(np.round(chain[:, 1]).astype(int), 0, h - 1)
        mean_strength = float(ink_strength[yi, xi].mean())
        if mean_strength < 0.24 and length < 22:
            continue
        poly = chain.reshape(-1, 1, 2)
        closed = len(chain) > 6 and np.hypot(*(chain[0] - chain[-1])) < 2.5
        approx = cv2.approxPolyDP(poly, 1.3, closed).reshape(-1, 2)
        sm = _chaikin_smooth(approx, iterations=2, closed=closed) if len(approx) >= 3 else approx
        score = (length ** 1.15) * (0.45 + 0.55 * mean_strength)
        strokes.append(
            {
                "pts": sm,
                "closed": closed,
                "length": length,
                "strength": mean_strength,
                "score": score,
            }
        )

    strokes.sort(key=lambda s: s["score"], reverse=True)
    return strokes


def _render_step_canvas(
    size: int,
    guides=None,
    axes=None,
    guide_color=None,
    outer_contours=None,
    outer_color=None,
    outer_width=3,
    strokes=None,
    stroke_color=None,
    stroke_width=2.3,
    prev_strokes=None,
    prev_stroke_color=None,
    prev_stroke_width=2.2,
) -> Image.Image:
    ss = 2
    img = Image.new("RGB", (size * ss, size * ss), (255, 255, 255))
    draw = ImageDraw.Draw(img)

    if guides and guide_color:
        for g in guides:
            g_ss = {
                **g,
                "cx": g["cx"] * ss,
                "cy": g["cy"] * ss,
                "rx": g["rx"] * ss,
                "ry": g["ry"] * ss,
            }
            _draw_dashed_ellipse(draw, g_ss, guide_color, width=int(2.4 * ss), dash=11 * ss, gap=7 * ss)
    if axes and guide_color:
        for x1, y1, x2, y2 in axes:
            _draw_dashed_line(
                draw, x1 * ss, y1 * ss, x2 * ss, y2 * ss, guide_color, width=int(1.8 * ss), dash=10 * ss, gap=7 * ss
            )

    if prev_strokes and prev_stroke_color:
        for s in prev_strokes:
            pts = [(float(x) * ss, float(y) * ss) for x, y in s["pts"]]
            if s["closed"] and len(pts) >= 3:
                pts = pts + [pts[0]]
            if len(pts) >= 2:
                w_px = max(2, int(round(prev_stroke_width * (0.85 + 0.35 * s["strength"]) * ss)))
                draw.line(pts, fill=prev_stroke_color, width=w_px, joint="curve")

    if outer_contours and outer_color:
        for cnt in outer_contours:
            pts = [(float(x) * ss, float(y) * ss) for x, y in cnt]
            pts.append(pts[0])
            draw.line(pts, fill=outer_color, width=outer_width * ss, joint="curve")

    if strokes and stroke_color:
        for s in strokes:
            pts = [(float(x) * ss, float(y) * ss) for x, y in s["pts"]]
            if s["closed"] and len(pts) >= 3:
                pts = pts + [pts[0]]
            if len(pts) >= 2:
                w_px = max(2, int(round(stroke_width * (0.85 + 0.38 * s["strength"]) * ss)))
                draw.line(pts, fill=stroke_color, width=w_px, joint="curve")

    return img.resize((size, size), Image.Resampling.LANCZOS)


def _split_strokes_into_buckets(strokes: List[dict], num_buckets: int) -> List[List[dict]]:
    if num_buckets <= 0:
        return []
    buckets: List[List[dict]] = [[] for _ in range(num_buckets)]
    total_len = sum(s["length"] for s in strokes)
    if total_len <= 0:
        return buckets
    acc = 0.0
    for s in strokes:
        ratio = acc / total_len
        idx = min(num_buckets - 1, int(ratio * num_buckets))
        buckets[idx].append(s)
        acc += s["length"]
    return buckets


def _step_metadata(step_idx: int, total_steps: int, subject_label: str) -> dict:
    if step_idx == 0:
        return {
            "phase": "construction",
            "title": "Formes de base",
            "instruction": f"Tracez légèrement les grands ovales bleus et l’axe central pour placer les proportions de « {subject_label} ».",
            "newElements": ["Ovales directeurs", "Axe vertical d’équilibre", "Repères de tête"],
            "tip": "Appuyez très peu sur le crayon : ces repères seront gommés à la fin.",
        }
    if step_idx == 1:
        return {
            "phase": "silhouette",
            "title": "Silhouette extérieure",
            "instruction": "En vous aidant des ovales estompés, dessinez le grand contour extérieur continu du sujet.",
            "newElements": ["Contour global fermé", "Courbes principales"],
            "tip": "Regardez la forme globale plutôt que les petits détails intérieurs.",
        }
    if step_idx == total_steps - 1:
        return {
            "phase": "final",
            "title": "Encrage final propre",
            "instruction": "Gommez les traits de construction puis repassez proprement l’ensemble du dessin au feutre fin ou au crayon foncé.",
            "newElements": ["Encrage net noir", "Nettoyage des repères"],
            "tip": "Effectuez des gestes sûrs et continus pour un rendu façon bande dessinée.",
        }

    mid_idx = step_idx - 2
    mid_count = total_steps - 3
    progress = (mid_idx + 1) / float(max(1, mid_count))
    if progress <= 0.5:
        titles = ["Grandes lignes intérieures", "Structure principale", "Repères majeurs", "Volumes essentiels"]
        return {
            "phase": "structure",
            "title": titles[min(mid_idx, len(titles) - 1)],
            "instruction": "Ajoutez les grandes lignes internes mises en couleur : ce sont les traits les plus longs qui organisent le sujet.",
            "newElements": ["Lignes structurantes", "Séparations principales"],
            "tip": "Vérifiez la distance entre chaque nouveau trait et la silhouette.",
        }
    titles_det = ["Détails et expression", "Traits secondaires", "Finitions et reliefs", "Derniers détails"]
    return {
        "phase": "details",
        "title": titles_det[min(max(0, mid_idx - (mid_count // 2)), len(titles_det) - 1)],
        "instruction": "Complétez avec les traits fins mis en couleur : visage, plis, textures et petits accessoires.",
        "newElements": ["Traits fins", "Expression et textures"],
        "tip": "Ne cherchez pas la perfection au pixel près : l’essentiel est l’équilibre général.",
    }


def generate_tutorial(
    image_bytes: bytes,
    img_rgb: np.ndarray,
    positive_points: Optional[List[List[float]]],
    negative_points: Optional[List[List[float]]],
    num_steps: int = 5,
    highlight_color: str = "red",
    difficulty: str = "beginner",
    subject_focus: str = "",
) -> dict:
    """Pipeline complet : SAM 2 -> centrage -> LineArt ONNX -> 4/5/6/8 étapes PNG."""
    t_all0 = time.perf_counter()
    if num_steps not in ALLOWED_STEPS:
        num_steps = min(ALLOWED_STEPS, key=lambda n: abs(n - int(num_steps)))
    hl_key = "blue" if highlight_color == "blue" else "red"
    diff_key = "intermediate" if difficulty == "intermediate" else "beginner"
    subject_label = (subject_focus or "").strip() or "Mon sujet photo"

    image_key = hashlib.sha256(image_bytes).hexdigest()
    pos_norm = _normalize_points(positive_points)
    neg_norm = _normalize_points(negative_points)

    t_sam0 = time.perf_counter()
    mask, best_iou, was_cached = _segment_with_sam2(image_key, img_rgb, pos_norm, neg_norm)
    t_sam_ms = int(round((time.perf_counter() - t_sam0) * 1000.0))

    centered_rgb, centered_mask = _isolate_and_center(img_rgb, mask, size=CANVAS_SIZE, margin_ratio=MARGIN_RATIO)

    t_la0 = time.perf_counter()
    ink_strength = _extract_clean_lineart(centered_rgb, centered_mask, difficulty=diff_key, infer_size=640)
    t_la_ms = int(round((time.perf_counter() - t_la0) * 1000.0))

    t_dec0 = time.perf_counter()
    guides, axes = _fit_construction_guides(centered_mask)
    outer_contours = _extract_outer_contours(centered_mask)
    strokes = _trace_skeleton_strokes(ink_strength, difficulty=diff_key)

    num_mid = max(1, num_steps - 3)
    buckets = _split_strokes_into_buckets(strokes, num_mid)

    GUIDE_BLUE = (37, 99, 235)
    LIGHT_GUIDE = (203, 213, 225)
    FAINT_GUIDE = (226, 232, 240)
    HL_COLOR = (37, 99, 235) if hl_key == "blue" else (220, 38, 38)
    SLATE = (30, 41, 59)
    INK = (17, 24, 39)

    steps_out = []
    acc_strokes: List[dict] = []

    for i in range(num_steps):
        if i == 0:
            im = _render_step_canvas(CANVAS_SIZE, guides=guides, axes=axes, guide_color=GUIDE_BLUE)
        elif i == 1:
            im = _render_step_canvas(
                CANVAS_SIZE,
                guides=guides,
                axes=axes,
                guide_color=LIGHT_GUIDE,
                outer_contours=outer_contours,
                outer_color=HL_COLOR,
                outer_width=3,
            )
        elif i == num_steps - 1:
            im = _render_step_canvas(
                CANVAS_SIZE,
                outer_contours=outer_contours,
                outer_color=INK,
                outer_width=3,
                strokes=strokes,
                stroke_color=INK,
                stroke_width=2.3,
            )
        else:
            b_idx = i - 2
            cur_strokes = buckets[b_idx]
            guide_c = FAINT_GUIDE if b_idx == 0 else None
            im = _render_step_canvas(
                CANVAS_SIZE,
                guides=guides if guide_c else None,
                axes=axes if guide_c else None,
                guide_color=guide_c,
                outer_contours=outer_contours,
                outer_color=SLATE,
                outer_width=3,
                prev_strokes=acc_strokes,
                prev_stroke_color=SLATE,
                prev_stroke_width=2.2,
                strokes=cur_strokes,
                stroke_color=HL_COLOR,
                stroke_width=2.4,
            )
            acc_strokes = acc_strokes + cur_strokes

        meta = _step_metadata(i, num_steps, subject_label)
        steps_out.append(
            {
                "stepNumber": i + 1,
                "phase": meta["phase"],
                "title": meta["title"],
                "instruction": meta["instruction"],
                "newElements": meta["newElements"],
                "tip": meta["tip"],
                "visualPrompt": "",
                "imageUrl": _pil_to_data_url(im, fmt="PNG"),
                "imageMimeType": "image/png",
            }
        )

    t_dec_ms = int(round((time.perf_counter() - t_dec0) * 1000.0))
    total_ms = int(round((time.perf_counter() - t_all0) * 1000.0))

    ref_img = Image.fromarray(centered_rgb)
    ref_data_url = _pil_to_data_url(ref_img, fmt="JPEG", quality=88)

    return {
        "ok": True,
        "subject": subject_label,
        "subjectCategory": "Photo détourée (SAM 2)",
        "proportionTip": (
            f"Le sujet a été isolé par SAM 2 puis centré avec {len(guides)} repère(s) géométrique(s) "
            f"et {len(strokes)} trait(s) classés des plus structurants aux plus fins."
        ),
        "highlightColor": hl_key,
        "difficulty": diff_key,
        "referenceImage": ref_data_url,
        "steps": steps_out,
        "stats": {
            "total_ms": total_ms,
            "sam_ms": t_sam_ms,
            "lineart_ms": t_la_ms,
            "decompose_ms": t_dec_ms,
            "cached_embedding": was_cached,
            "iou": round(best_iou, 3),
            "num_guides": len(guides),
            "num_strokes": len(strokes),
        },
    }
