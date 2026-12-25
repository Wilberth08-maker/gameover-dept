"""Proceso que usa el panel para recortar fotos. Recibe y responde una línea JSON por foto.

Se queda abierto para no volver a cargar el modelo en cada foto.
"""

import json
import sys
from pathlib import Path

from PIL import UnidentifiedImageError

from cutout import Cutter, export_photo


def main() -> None:
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    replies, sys.stdout = sys.stdout, sys.stderr  # los avisos no deben mezclarse con las respuestas
    cutter = Cutter()
    for line in sys.stdin:
        job = json.loads(line)
        try:
            answer = {"image": export_photo(cutter, Path(job["path"]).read_bytes(), job["name"], method=job["method"])}
        except UnidentifiedImageError:
            answer = {"error": "No pude abrir la foto. Usa JPG, PNG o WebP (las HEIC de iPhone hay que convertirlas)."}
        except Exception as error:  # el proceso debe seguir vivo para la siguiente foto
            answer = {"error": f"No se pudo recortar: {error}"}
        print(json.dumps({"id": job["id"], **answer}), file=replies, flush=True)


if __name__ == "__main__":
    main()
