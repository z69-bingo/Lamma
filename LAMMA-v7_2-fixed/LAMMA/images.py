"""Safe image uploads for Lamma.

The browser's file name and MIME type are never trusted. Every upload is:
  1. checked for size (bytes) and emptiness,
  2. decoded with Pillow, restricted to a whitelist of raster formats detected from the
     file CONTENT (so a renamed .exe/.svg/.html is refused),
  3. checked against decompression-bomb limits (pixels, frames),
  4. re-encoded to a clean WebP chosen by the server (EXIF/GPS metadata is dropped, the
     orientation is applied, large pictures are scaled down, animation is kept),
  5. stored under a random name; the original file name is discarded.
All files of one request are validated BEFORE anything is written, so a bad file never
leaves half of the batch on disk.
"""
import io
import uuid
import warnings
from pathlib import Path

from PIL import Image, ImageOps, ImageSequence, UnidentifiedImageError

try:  # HEIC / HEIF / AVIF (iPhone photos). Optional: without it those formats are refused politely.
    import pillow_heif
    pillow_heif.register_heif_opener()
    HEIF_OK = True
except Exception:  # pragma: no cover - depends on the installation
    HEIF_OK = False

MAX_BYTES = 12 * 1024 * 1024        # per uploaded file (phone photos are 2-8 MB; the browser also shrinks them)
MAX_PIXELS = 60_000_000              # decompression-bomb guard (~7750x7750)
MAX_SIDE = 2000                      # stored pictures are scaled down to this longest side
MAX_FRAMES = 120                     # animated GIF/WebP: more frames than this -> first frame only
WEBP_QUALITY = 85

# Formats accepted (Pillow's names, detected from the bytes). SVG is deliberately NOT here: it can carry scripts.
ALLOWED_FORMATS = ["JPEG", "PNG", "WEBP", "GIF", "BMP", "TIFF", "MPO"]
if HEIF_OK:
    ALLOWED_FORMATS += ["HEIF", "AVIF"]

Image.init()  # load every plugin now so the whitelist names below are all registered
ALLOWED_FORMATS = [f for f in ALLOWED_FORMATS if f in Image.OPEN]

Image.MAX_IMAGE_PIXELS = MAX_PIXELS
warnings.simplefilter("error", Image.DecompressionBombWarning)  # near-limit images raise instead of warn

ACCEPT_ATTR = "image/*,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff"

MSG = {
    "empty": "الملف فارغ. · The file is empty.",
    "big": f"حجم الصورة يتجاوز {MAX_BYTES // (1024 * 1024)} ميغابايت. · Each image must be {MAX_BYTES // (1024 * 1024)} MB or smaller.",
    "bad": "الملف ليس صورة صالحة (المسموح: JPG, PNG, WEBP, GIF, HEIC, AVIF, BMP, TIFF). · Not a valid image (allowed: JPG, PNG, WEBP, GIF, HEIC, AVIF, BMP, TIFF).",
    "heic": "صيغة HEIC/AVIF غير مدعومة على هذا الخادم (ثبّت pillow-heif). · HEIC/AVIF is not enabled on this server (install pillow-heif).",
    "pixels": "أبعاد الصورة كبيرة جدًا. · The image dimensions are too large.",
}


class ImageRejected(ValueError):
    """Raised with a user-facing (bilingual) message."""


def _flatten_mode(im):
    """Return an image Pillow can encode as WebP (RGB or RGBA)."""
    if im.mode in ("RGB", "RGBA"):
        return im
    if im.mode in ("LA", "PA") or (im.mode == "P" and "transparency" in im.info):
        return im.convert("RGBA")
    return im.convert("RGB")


def _scaled(im):
    if max(im.size) > MAX_SIDE:
        im = im.copy()
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return im


def process_upload(storage):
    """Validate one werkzeug FileStorage and return clean WebP bytes. Raises ImageRejected."""
    raw = storage.read(MAX_BYTES + 1)
    if not raw:
        raise ImageRejected(MSG["empty"])
    if len(raw) > MAX_BYTES:
        raise ImageRejected(MSG["big"])
    try:
        probe = Image.open(io.BytesIO(raw), formats=ALLOWED_FORMATS)
        fmt = probe.format
        probe.verify()                                  # cheap structural check
        im = Image.open(io.BytesIO(raw), formats=ALLOWED_FORMATS)  # verify() invalidates the object: reopen
        if im.width < 1 or im.height < 1 or im.width * im.height > MAX_PIXELS:
            raise ImageRejected(MSG["pixels"])
        frames = getattr(im, "n_frames", 1)
        out = io.BytesIO()
        if frames > 1 and fmt in ("GIF", "WEBP") and frames <= MAX_FRAMES:
            seq, durations = [], []
            for fr in ImageSequence.Iterator(im):
                durations.append(int(fr.info.get("duration", 100)) or 100)
                seq.append(_flatten_mode(_scaled(fr.convert("RGBA"))))
            first, rest = seq[0], seq[1:]
            first.save(out, "WEBP", save_all=True, append_images=rest, duration=durations,
                       loop=int(im.info.get("loop", 0)), quality=WEBP_QUALITY, method=4)
        else:
            im.seek(0)
            im = ImageOps.exif_transpose(im)            # honour camera rotation, then metadata is dropped
            _flatten_mode(_scaled(im)).save(out, "WEBP", quality=WEBP_QUALITY, method=4)
        return out.getvalue()
    except ImageRejected:
        raise
    except (Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise ImageRejected(MSG["pixels"])
    except UnidentifiedImageError:
        # Distinguish "looks like HEIC but support is missing" from "not an image at all".
        if not HEIF_OK and raw[4:12] in (b"ftypheic", b"ftypheix", b"ftypmif1", b"ftypavif", b"ftyphevc", b"ftypheim", b"ftypheis"):
            raise ImageRejected(MSG["heic"])
        raise ImageRejected(MSG["bad"])
    except (OSError, SyntaxError, ValueError, EOFError, MemoryError):
        raise ImageRejected(MSG["bad"])


def save_uploads(files, dest_dir, url_prefix, limit, name_len=32):
    """Validate every file first, then write them. Returns (urls, error_message_or_None)."""
    files = [f for f in files if f and getattr(f, "filename", "")][:limit]
    blobs = []
    for f in files:
        try:
            blobs.append(process_upload(f))
        except ImageRejected as e:
            return [], str(e)
    dest_dir = Path(dest_dir)
    dest_dir.mkdir(parents=True, exist_ok=True)
    urls, written = [], []
    try:
        for data in blobs:
            name = uuid.uuid4().hex[:name_len] + ".webp"
            (dest_dir / name).write_bytes(data)
            written.append(dest_dir / name)
            urls.append(f"{url_prefix}/{name}")
    except OSError:
        remove_files(written)
        return [], "تعذّر حفظ الصورة. · Could not save the image."
    return urls, None


def remove_files(paths):
    for p in paths:
        try:
            Path(p).unlink()
        except OSError:
            pass


def delete_by_urls(urls, root, prefix="/static/uploads/"):
    """Delete stored uploads from their public URLs (only inside static/uploads)."""
    base = (Path(root) / "static" / "uploads").resolve()
    for u in urls or []:
        if not str(u).startswith(prefix):
            continue
        p = (Path(root) / str(u).lstrip("/")).resolve()
        if base in p.parents:
            remove_files([p])
