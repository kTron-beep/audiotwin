import hmac
import io
import json
import os
import sys
import types
from http.server import BaseHTTPRequestHandler

import numpy as np
from PIL import Image, ImageEnhance, ImageOps

# EasyOCR imports ``skimage.io`` even when callers pass an image array. Vercel's
# Python bundler strips scikit-image's .pyi files, which makes that import fail
# during function startup. Supply only the small ``io.imread`` surface EasyOCR
# needs; actual OCR still runs through EasyOCR and OpenCV.
_skimage = types.ModuleType("skimage")
_skimage.__path__ = []
_skimage_io = types.ModuleType("skimage.io")


def _imread(source, *args, **kwargs):
    with Image.open(source) as image:
        return np.asarray(image.convert("RGB"))


_skimage_io.imread = _imread
_skimage.io = _skimage_io
sys.modules["skimage"] = _skimage
sys.modules["skimage.io"] = _skimage_io

import easyocr

_reader = None


def _get_reader():
    global _reader
    if _reader is None:
        _reader = easyocr.Reader(
            ["en"],
            gpu=False,
            verbose=False,
            model_storage_directory="/tmp/easyocr-models",
            download_enabled=True,
        )
    return _reader


class handler(BaseHTTPRequestHandler):
    def _respond(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        secret = os.environ.get("ADMIN_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
        authorization = self.headers.get("Authorization", "")
        expected = f"Bearer {secret}"
        if not secret or not hmac.compare_digest(authorization, expected):
            return self._respond(401, {"error": "Unauthorized"})

        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if content_type not in ("image/jpeg", "image/png", "image/webp"):
            return self._respond(415, {"error": "Unsupported image type"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        if size < 1000 or size > 4_000_000:
            return self._respond(413, {"error": "Image must be between 1 KB and 4 MB"})

        try:
            raw = self.rfile.read(size)
            if len(raw) != size:
                return self._respond(400, {"error": "Incomplete image upload"})
            Image.MAX_IMAGE_PIXELS = 20_000_000
            image = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            image.thumbnail((2200, 2200), Image.Resampling.LANCZOS)
            # Boost the low-contrast green type used on the Audio Twin cards.
            image = ImageOps.autocontrast(image, cutoff=1)
            image = ImageEnhance.Contrast(image).enhance(1.35)
            image = ImageEnhance.Sharpness(image).enhance(1.4)
            results = _get_reader().readtext(np.asarray(image), detail=1, paragraph=False, batch_size=1)
            results.sort(key=lambda row: (min(point[1] for point in row[0]), min(point[0] for point in row[0])))
            lines = [row[1].strip() for row in results if isinstance(row[1], str) and row[1].strip()]
            return self._respond(200, {"lines": lines})
        except Exception as exc:
            print(f"EasyOCR processing failed: {type(exc).__name__}")
            return self._respond(500, {"error": "Screenshot could not be processed"})

    def do_GET(self):
        return self._respond(405, {"error": "Method not allowed"})
