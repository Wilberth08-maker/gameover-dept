"""Recorte de prendas, compartido por extract_catalog.py y el panel.

Usa el modelo isnet-general-use con el mismo cálculo que rembg, pero sin importar
rembg: su arranque tardaba minutos en una laptop de 8 GB por funciones que no usamos.
"""

from __future__ import annotations

import base64
import hashlib
import io
import json
import os
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT_IMAGES = ROOT / "public" / "drops"
CACHE = ROOT / "scripts" / ".cache"

MODEL = "isnet-general-use"
MODEL_FILE = Path.home() / ".rembg" / "models" / MODEL / f"{MODEL}.onnx"
MODEL_URL = f"https://github.com/danielgatis/rembg/releases/download/v0.0.0/{MODEL}.onnx"
MODEL_MD5 = "fc16ebd8b0c10d971d3513d564d01e29"

MAX_HEIGHT = 900  # tope; nunca se amplía una foto más chica
WEBP_QUALITY = 84

# Formas de ayudar al modelo cuando solo ve el estampado o deja la tela translúcida
METHODS = ("normal", "margen", "luz", "oscuro")
# Recortes del PDF que necesitan ayuda. Coordenadas de 0 a 1 sobre la foto completa:
#   method   otro método de recorte
#   outline  contorno de toda la prenda, trazado a mano
#   neck     borde del cuello, de izquierda a derecha: lo que queda arriba (maniquí y gancho) se borra
#   clips    pinzas, varilla y ganchito reales que se conservan arriba de la cintura (pantalones y shorts)
FIXES = json.loads((ROOT / "scripts" / "cutout_fixes.json").read_text(encoding="utf-8"))


def ensure_model() -> Path:
    if MODEL_FILE.exists():
        return MODEL_FILE
    MODEL_FILE.parent.mkdir(parents=True, exist_ok=True)
    partial = MODEL_FILE.with_suffix(".part")
    print("Descargando el modelo de recorte (170 MB, solo la primera vez)...", flush=True)
    urllib.request.urlretrieve(MODEL_URL, partial)
    digest = hashlib.md5()
    with partial.open("rb") as file:
        while chunk := file.read(1 << 20):
            digest.update(chunk)
    if digest.hexdigest() != MODEL_MD5:
        partial.unlink()
        raise RuntimeError("El modelo se descargó incompleto. Vuelve a intentarlo.")
    partial.replace(MODEL_FILE)
    return MODEL_FILE


class Cutter:
    """Guarda cada máscara: repetir el proceso no repite el trabajo."""

    def __init__(self) -> None:
        self._session = None
        CACHE.mkdir(parents=True, exist_ok=True)

    def _predict(self, photo: Image.Image) -> Image.Image:
        if self._session is None:
            import onnxruntime as ort

            options = ort.SessionOptions()
            options.intra_op_num_threads = max(1, (os.cpu_count() or 2) // 2)
            self._session = ort.InferenceSession(
                str(ensure_model()), options, providers=["CPUExecutionProvider"]
            )
        pixels = np.asarray(photo.resize((1024, 1024), Image.Resampling.LANCZOS), dtype=np.float32)
        pixels = pixels / max(float(pixels.max()), 1e-6) - 0.5
        name = self._session.get_inputs()[0].name
        out = self._session.run(None, {name: pixels.transpose(2, 0, 1)[None]})[0][0, 0]
        span = float(out.max() - out.min())
        if span < 1e-6:
            raise ValueError("no se distinguió la prenda del fondo")
        mask = Image.fromarray(((out - out.min()) / span * 255).astype(np.uint8))
        return mask.resize(photo.size, Image.Resampling.LANCZOS)

    def _predict_with(self, photo: Image.Image, method: str) -> Image.Image:
        if method == "margen":
            w, h = photo.size
            m = int(h * 0.2)
            wide = photo.resize((w + 2 * m, h + 2 * m)).filter(ImageFilter.GaussianBlur(40))
            wide.paste(photo, (m, m))
            return self._predict(wide).crop((m, m, m + w, m + h))
        if method == "luz":
            photo = gamma(ImageOps.autocontrast(photo, 1), 0.55)
        elif method == "oscuro":
            photo = gamma(photo, 1.8)
        return self._predict(photo)

    def cut(
        self,
        data: bytes,
        method: str = "normal",
        outline: list | None = None,
        neck: list | None = None,
        clips: dict | None = None,
    ) -> Image.Image:
        if method not in METHODS:
            raise ValueError("método de recorte desconocido")
        photo = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
        if photo.height > MAX_HEIGHT:
            photo.thumbnail((MAX_HEIGHT * 2, MAX_HEIGHT), Image.Resampling.LANCZOS)
        suffix = "" if method == "normal" else f"-{method}"
        cached = CACHE / f"{hashlib.sha1(data).hexdigest()}-{MODEL}-{MAX_HEIGHT}{suffix}.png"
        if cached.exists():
            mask = Image.open(cached).convert("L")
        else:
            mask = self._predict_with(photo, method)
            mask.save(cached)
        if outline:
            mask = apply_outline(mask, outline)
        if neck:
            mask = apply_neck(mask, neck)
        if clips:
            mask = apply_clips(mask, clips)
        photo.putalpha(mask)
        return photo


def gamma(photo: Image.Image, power: float) -> Image.Image:
    return photo.point([round(255 * (v / 255) ** power) for v in range(256)] * 3)


def apply_outline(mask: Image.Image, outline: list) -> Image.Image:
    """Tela según el contorno manual; del modelo solo se conserva el gancho, arriba de la prenda."""
    w, h = mask.size
    big = Image.new("L", (w * 2, h * 2))
    ImageDraw.Draw(big).polygon([(x * w * 2, y * h * 2) for x, y in outline], fill=255)
    # Desenfocar y volver a endurecer redondea las esquinas del trazo
    soft = big.filter(ImageFilter.GaussianBlur(6)).point(lambda v: max(0, min(255, (v - 96) * 4)))
    shape = np.asarray(soft.resize((w, h), Image.Resampling.LANCZOS))
    hanger = np.asarray(mask).copy()
    top = int(min(y for _, y in outline) * h)
    hanger[top + int(h * 0.03) :] = 0
    hanger[hanger < 200] = 0
    return Image.fromarray(np.maximum(shape, hanger))


def apply_neck(mask: Image.Image, neck: list) -> Image.Image:
    """Borra lo que está arriba del cuello. Debajo de la línea no toca nada.

    A los lados la línea sigue recta a la altura de sus extremos, por eso deben quedar
    en los puntos más altos de la prenda: los hombros siempre van más abajo.
    """
    w, h = mask.size
    xs, ys = zip(*neck)
    line = np.interp(np.arange(w) + 0.5, np.array(xs) * w, np.array(ys) * h)
    keep = np.clip(np.arange(h)[:, None] + 1 - line[None], 0, 1)
    return Image.fromarray((np.asarray(mask) * keep).astype(np.uint8))


def apply_clips(mask: Image.Image, clips: dict) -> Image.Image:
    """Devuelve a la vista las pinzas, la varilla y el ganchito que `neck` borró.

    `dots` son círculos [x, y, radio], `polys` contornos y `wires` alambres [grosor, puntos].
    Radio y grosor se miden sobre el ancho de la foto.
    """
    w, h = mask.size
    k = 8
    big = Image.new("L", (w * k, h * k))
    draw = ImageDraw.Draw(big)
    scale = lambda points: [(x * w * k, y * h * k) for x, y in points]
    for x, y, radius in clips["dots"]:
        cx, cy, r = x * w * k, y * h * k, radius * w * k
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    for points in clips["polys"]:
        draw.polygon(scale(points), fill=255)
    for width, points in clips["wires"]:
        draw.line(scale(points), fill=255, width=round(width * w * k), joint="curve")
    shape = big.resize((w, h), Image.Resampling.BOX)
    return Image.fromarray(np.maximum(np.asarray(mask), np.asarray(shape)))


def trim(image: Image.Image, center: float | None = None) -> tuple[Image.Image, bool]:
    """Quita el aire transparente. Indica si la foto original cortaba la prenda por abajo.

    `center` (0 a 1) deja ese punto a la mitad del ancho: ahí cae el gancho que dibuja la web.
    """
    solid = np.asarray(image.getchannel("A")) > 24
    if not solid.any():
        raise ValueError("el recorte quedó vacío")
    rows, cols = np.flatnonzero(solid.any(axis=1)), np.flatnonzero(solid.any(axis=0))
    left, right = int(cols[0]), int(cols[-1]) + 1
    cropped = solid[-3:].any(axis=0).sum() > (right - left) * 0.25
    if center is not None:
        middle = round(center * image.width)
        half = max(middle - left, right - middle)
        left, right = middle - half, middle + half
    return image.crop((left, int(rows[0]), right, int(rows[-1]) + 1)), bool(cropped)


def full_layer(cutter: Cutter, data: bytes, **fix) -> dict:
    """Recorte del tamaño de la foto completa, para marcar el cuello encima. No guarda nada en la web."""
    image = cutter.cut(data, **fix)
    out = io.BytesIO()
    image.save(out, "WEBP", quality=WEBP_QUALITY)
    encoded = base64.b64encode(out.getvalue()).decode("ascii")
    return {"src": f"data:image/webp;base64,{encoded}", "width": image.width, "height": image.height}


def export_photo(cutter: Cutter, data: bytes, name: str, **fix) -> dict:
    """Recorta y publica una foto. Devuelve lo que se guarda en drops.json."""
    originals = CACHE / "originales"
    originals.mkdir(parents=True, exist_ok=True)
    OUT_IMAGES.mkdir(parents=True, exist_ok=True)
    source = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    source.thumbnail((1400, 1400))
    source.save(originals / f"{name}.jpg", quality=88)
    image, cropped = trim(cutter.cut(data, **fix), (fix.get("clips") or {}).get("center"))
    image.save(OUT_IMAGES / f"{name}.webp", quality=WEBP_QUALITY, method=4)
    return {"src": f"/drops/{name}.webp", "width": image.width, "height": image.height, "cropped": cropped}
