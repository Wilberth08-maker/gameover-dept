"""Extrae el catálogo de GAME OVER DEPT. desde el PDF.

Genera:
  public/drops/*.webp       prendas recortadas, con fondo transparente
  src/data/drops.json       datos tal como vienen en el PDF

Las correcciones manuales NO van aquí: viven en src/data/drops.overrides.json
y la web las aplica encima, así que volver a correr este script no las borra.

Uso (desde la raíz del proyecto):
  .venv/Scripts/python scripts/extract_catalog.py                 todo
  .venv/Scripts/python scripts/extract_catalog.py --solo-datos    precios y estados, sin tocar imágenes
  .venv/Scripts/python scripts/extract_catalog.py --solo CAM-017 HOD-001   prueba de recorte
"""

from __future__ import annotations

import argparse
import io
import json
import re
import sys
import time
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

import pymupdf
from PIL import Image

from cutout import FIXES, OUT_IMAGES, ROOT, Cutter, export_photo

PDF = ROOT / "Catalogo_Game_Over_ropa_VENTA ACTUALIZADO.pdf"
OUT_JSON = ROOT / "src" / "data" / "drops.json"
ORIGINALS = ROOT / "fotos-originales"

CATEGORIES = {
    "CAM": "camisas",
    "CDP": "deportivo",
    "HOD": "hoodies",
    "PAN": "pantalones",
    "SHO": "shorts",
    "PSD": "pans-shorts",
}

ITEM = re.compile(
    r"(?P<code>[A-Z]{3}-\d{3}) \| (?P<name>.+?) \| TALLA (?:\| )?(?P<size>.+?)"
    r"(?: (?:\| )?QUEDAN (?P<stock>\d+))? (?:\| )?(?P<box>[☐☒]) (?:\| )?VENDIDO \| PRECIO \| \$(?P<price>[\d,]+)"
)


@dataclass
class Garment:
    code: str
    name: str
    size: str
    price: int
    stock: int
    page: int
    sold_box: bool
    stamps: set[str] = field(default_factory=set)
    photos: list[tuple[float, bytes]] = field(default_factory=list)  # (x, imagen)

    @property
    def status(self) -> str:
        # El sello cuenta aunque nadie haya marcado la casilla.
        if self.sold_box or "vendido" in self.stamps:
            return "vendido"
        return "apartado" if "apartado" in self.stamps else "disponible"


def stamp_kind(image: Image.Image) -> str:
    """Rojo = vendido, ámbar = apartado, según el color de los píxeles opacos."""
    small = image.convert("RGBA").resize((160, 100))
    solid = [p for p in small.get_flattened_data() if p[3] > 200]
    if not solid:
        raise ValueError("sello sin píxeles opacos")
    red, green = (sum(p[i] for p in solid) / len(solid) for i in (0, 1))
    return "apartado" if green > red * 0.5 else "vendido"


def load_with_mask(doc: pymupdf.Document, xref: int, smask: int) -> Image.Image:
    image = Image.open(io.BytesIO(doc.extract_image(xref)["image"])).convert("RGB")
    mask = Image.open(io.BytesIO(doc.extract_image(smask)["image"])).convert("L")
    image.putalpha(mask.resize(image.size))
    return image


def read_catalog(pdf: Path) -> list[Garment]:
    doc = pymupdf.open(pdf)
    garments: list[Garment] = []
    kinds: dict[int, str] = {}

    for page in doc:
        text = " | ".join(" ".join(line.split()) for line in page.get_text().splitlines() if line.strip())
        found = [
            Garment(
                code=m["code"],
                name=re.sub(r"\s*\|\s*", " ", m["name"]).strip(),
                size=m["size"].strip(" |"),
                price=int(m["price"].replace(",", "")),
                stock=int(m["stock"] or 1),
                page=page.number + 1,
                sold_box=m["box"] == "☒",
            )
            for m in ITEM.finditer(text)
        ]
        codes = re.findall(r"\b[A-Z]{3}-\d{3}\b", text)
        if sorted(codes) != sorted(g.code for g in found):
            raise SystemExit(f"Pág. {page.number + 1}: no pude leer {set(codes) - {g.code for g in found}}")
        if not found:
            continue

        centers = {}
        for g in found:
            box = page.search_for(g.code)[0]
            centers[g.code] = (box.y0 + box.y1) / 2
        smasks = {img[0]: img[1] for img in page.get_images(full=True)}

        for info in page.get_image_info(xrefs=True):
            xref, box = info["xref"], pymupdf.Rect(info["bbox"])
            # Fondo de página y encabezado de categoría
            if box.width > page.rect.width * 0.6 and (box.height > 500 or box.height < 90):
                continue
            middle = (box.y0 + box.y1) / 2
            owner = min(found, key=lambda g: abs(centers[g.code] - middle))
            if smasks.get(xref):
                if xref not in kinds:
                    kinds[xref] = stamp_kind(load_with_mask(doc, xref, smasks[xref]))
                owner.stamps.add(kinds[xref])
            else:
                owner.photos.append((box.x0, doc.extract_image(xref)["image"]))
        garments += found

    for g in garments:
        g.photos.sort(key=lambda p: p[0])
    return garments


def original_photo(code: str, side: str) -> bytes | None:
    """fotos-originales/CAM-017-frente.jpg tiene prioridad sobre la foto del PDF."""
    for ext in ("jpg", "jpeg", "png", "webp"):
        path = ORIGINALS / f"{code}-{side}.{ext}"
        if path.exists():
            return path.read_bytes()
    return None


def report(garments: list[Garment]) -> None:
    print(f"\n{'CATEGORÍA':<14}{'PIEZAS':>7}{'VENDIDAS':>10}{'APARTADAS':>11}{'1 FOTO':>8}")
    for prefix, category in CATEGORIES.items():
        rows = [g for g in garments if g.code.startswith(prefix)]
        states = Counter(g.status for g in rows)
        single = sum(len(g.photos) < 2 for g in rows)
        print(f"{category:<14}{len(rows):>7}{states['vendido']:>10}{states['apartado']:>11}{single:>8}")
    print(f"{'TOTAL':<14}{len(garments):>7}{sum(g.status == 'vendido' for g in garments):>10}")
    odd = [g.code for g in garments if g.status == "vendido" and not g.sold_box]
    if odd:
        print(f"\nVendidas solo por el sello (casilla sin marcar): {', '.join(odd)}")
    for g in garments:
        if not 1 <= len(g.photos) <= 2:
            print(f"REVISAR {g.code}: tiene {len(g.photos)} fotos")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description="Extrae el catálogo del PDF")
    parser.add_argument("--pdf", type=Path, default=PDF)
    parser.add_argument("--solo-datos", action="store_true", help="no procesa imágenes")
    parser.add_argument("--solo", nargs="+", metavar="CODIGO", help="recorta solo estas piezas; no escribe drops.json")
    args = parser.parse_args()
    if not args.pdf.exists():
        raise SystemExit(f"No encuentro el PDF: {args.pdf}")

    garments = read_catalog(args.pdf)
    duplicated = [code for code, n in Counter(g.code for g in garments).items() if n > 1]
    unknown = [g.code for g in garments if g.code[:3] not in CATEGORIES]
    if duplicated or unknown:
        raise SystemExit(f"Códigos repetidos: {duplicated} · categoría desconocida: {unknown}")
    report(garments)

    previous = {}
    if args.solo_datos and OUT_JSON.exists():
        previous = {d["code"]: d for d in json.loads(OUT_JSON.read_text(encoding="utf-8"))}

    selected = [g for g in garments if not args.solo or g.code in args.solo]
    OUT_IMAGES.mkdir(parents=True, exist_ok=True)
    cutter, drops, failed, start = Cutter(), [], [], time.time()

    for n, g in enumerate(selected, 1):
        images: dict[str, dict | None] = {"frontImage": None, "backImage": None}
        if args.solo_datos:
            images = {k: previous.get(g.code, {}).get(k) for k in images}
        else:
            for index, (key, side) in enumerate((("frontImage", "frente"), ("backImage", "espalda"))):
                own = original_photo(g.code, side)
                data = own or (g.photos[index][1] if index < len(g.photos) else None)
                if data is None:
                    continue
                try:
                    name = f"{g.code}-{side}"
                    images[key] = export_photo(cutter, data, name, **({} if own else FIXES.get(name, {})))
                except ValueError as error:
                    failed.append(f"{g.code} {side}: {error}")
            print(f"[{n}/{len(selected)}] {g.code}  {time.time() - start:.0f}s", flush=True)
        drops.append(
            {
                "id": g.code.lower(),
                "code": g.code,
                "category": CATEGORIES[g.code[:3]],
                "name": g.name,
                "size": g.size,
                "price": g.price,
                "stock": 0 if g.status == "vendido" else g.stock,
                "status": g.status,
                **images,
            }
        )

    if failed:
        print("\nRecortes fallidos:\n  " + "\n  ".join(failed))
    if args.solo:
        return
    OUT_JSON.write_text(json.dumps(drops, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    weight = sum(f.stat().st_size for f in OUT_IMAGES.glob("*.webp")) / 1_048_576
    print(f"\n{len(drops)} piezas en {OUT_JSON.relative_to(ROOT)} · imágenes: {weight:.1f} MB")


if __name__ == "__main__":
    main()
