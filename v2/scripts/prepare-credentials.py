"""Generate permanently pixel-redacted, metadata-stripped WebP previews for V2 public certificates.

Reads original certificate sources under assets/certificates/ and assets/experience/
(never mutating originals) and writes clean WebP previews into
v2/public/assets/certificates/. Larger high-readability viewer variants (-view.webp)
are generated only when a certificate needs >45 KB at full width while keeping
the gallery thumbnail <=45 KB.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Iterable, Tuple

import fitz  # PyMuPDF
from PIL import Image, ImageDraw, ImageFont, ImageOps

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "v2" / "public" / "assets" / "certificates"

# Neutral dark slate fill matching Engineering Minimalism cards
REDACT_FILL = (24, 28, 40)
REDACT_TEXT_FILL = (224, 228, 240)
THUMB_MAX_W = 1200
THUMB_COMPACT_W = 820
VIEW_MAX_W = 1400
THUMB_SIZE_BUDGET = 45_000


def apply_normalized_redactions(
    img: Image.Image,
    boxes: Iterable[Tuple[float, float, float, float]],
    label: str = "REDACTED",
) -> Image.Image:
    w, h = img.size
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default()
    for x0, y0, x1, y1 in boxes:
        px0, py0 = int(round(x0 * w)), int(round(y0 * h))
        px1, py1 = int(round(x1 * w)), int(round(y1 * h))
        draw.rectangle([px0, py0, px1, py1], fill=REDACT_FILL)
        if (px1 - px0) >= 64 and (py1 - py0) >= 18:
            draw.text((px0 + 6, py0 + max(2, (py1 - py0 - 10) // 2)), label, fill=REDACT_TEXT_FILL, font=font)
    return img


def strip_save_webp(img: Image.Image, dest: Path, max_width: int, quality: int = 80) -> int:
    rgb = img.convert("RGB")
    if rgb.width > max_width:
        ratio = max_width / rgb.width
        rgb = rgb.resize((max_width, max(1, int(round(rgb.height * ratio)))), Image.Resampling.LANCZOS)
    clean = Image.new("RGB", rgb.size)
    clean.paste(rgb)
    dest.parent.mkdir(parents=True, exist_ok=True)
    clean.save(dest, format="WEBP", quality=quality, method=6)
    return dest.stat().st_size


def process_image_cert(
    src_rel: str,
    out_stem: str,
    boxes: Iterable[Tuple[float, float, float, float]],
    crop_norm: Tuple[float, float, float, float] | None = None,
) -> dict:
    src = REPO_ROOT / src_rel
    with Image.open(src) as opened:
        img = ImageOps.exif_transpose(opened).convert("RGB")

    if crop_norm is not None:
        cw, ch = img.size
        cx0, cy0, cx1, cy1 = crop_norm
        img = img.crop((int(cx0 * cw), int(cy0 * ch), int(cx1 * cw), int(cy1 * ch)))

    img = apply_normalized_redactions(img, boxes)
    thumb_path = OUT_DIR / f"{out_stem}.webp"

    size = strip_save_webp(img, thumb_path, THUMB_MAX_W, quality=80)
    view_path = None
    view_size = None

    if size > THUMB_SIZE_BUDGET:
        view_path = OUT_DIR / f"{out_stem}-view.webp"
        view_size = strip_save_webp(img, view_path, VIEW_MAX_W, quality=82)
        for q, mw in ((76, 920), (72, 820), (66, 720), (60, 660), (56, 560), (52, 500)):
            size = strip_save_webp(img, thumb_path, mw, quality=q)
            if size <= THUMB_SIZE_BUDGET:
                break

    return {
        "stem": out_stem,
        "thumb_bytes": size,
        "thumb_size": Image.open(thumb_path).size,
        "view_bytes": view_size,
        "view_size": Image.open(view_path).size if view_path else None,
    }


def render_pdf_and_process(
    src_rel: str,
    out_stem: str,
    text_redactions: Iterable[Tuple[float, float, float, float]] = (),
    dpi: int = 200,
) -> dict:
    src = REPO_ROOT / src_rel
    doc = fitz.open(src)
    page = doc[0]
    pw, ph = page.rect.width, page.rect.height
    for x0, y0, x1, y1 in text_redactions:
        rect = fitz.Rect(x0 * pw, y0 * ph, x1 * pw, y1 * ph)
        page.add_redact_annot(rect, fill=(24 / 255, 28 / 255, 40 / 255))
    if list(text_redactions):
        page.apply_redactions()

    pix = page.get_pixmap(dpi=dpi)
    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    if list(text_redactions):
        apply_normalized_redactions(img, text_redactions)

    thumb_path = OUT_DIR / f"{out_stem}.webp"
    size = strip_save_webp(img, thumb_path, THUMB_MAX_W, quality=80)
    view_path = None
    view_size = None

    if size > THUMB_SIZE_BUDGET:
        view_path = OUT_DIR / f"{out_stem}-view.webp"
        view_size = strip_save_webp(img, view_path, VIEW_MAX_W, quality=82)
        for q, mw in ((76, 920), (72, 820), (66, 720), (60, 660), (56, 560), (52, 500)):
            size = strip_save_webp(img, thumb_path, mw, quality=q)
            if size <= THUMB_SIZE_BUDGET:
                break

    return {
        "stem": out_stem,
        "thumb_bytes": size,
        "thumb_size": Image.open(thumb_path).size,
        "view_bytes": view_size,
        "view_size": Image.open(view_path).size if view_path else None,
    }


def main() -> None:
    results = []

    # Re-sanitize previously approved cards that displayed public Certificate IDs
    results.append(
        process_image_cert(
            "assets/certificates/Google cloud GEN AI .jpg",
            "Google_cloud_GEN_AI",
            [(0.185, 0.785, 0.405, 0.835)],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/ISRO_BAH.jpg",
            "ISRO_BAH",
            [(0.16, 0.87, 0.35, 0.91)],
        )
    )

    # 14th Anthropic card (PDF only -> clean WebP)
    results.append(
        render_pdf_and_process(
            "assets/certificates/AI Fluency for Educators.pdf",
            "AI_Fluency_for_Educators",
        )
    )

    # Group A — Competitions, Leadership & Civic Service
    results.append(
        process_image_cert(
            "assets/certificates/Colloquium_certificate.jpg",
            "Colloquium_2025_2nd_Prize",
            [
                (0.11, 0.742, 0.34, 0.91),
                (0.40, 0.742, 0.60, 0.91),
                (0.66, 0.742, 0.88, 0.91),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Colloquium_2026_certificate.jpg",
            "Colloquium_2026_Participation",
            [
                (0.05, 0.76, 0.21, 0.94),
                (0.35, 0.72, 0.62, 0.94),
                (0.74, 0.76, 0.96, 0.94),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Volunteering_Colloquium_certificate.jpg",
            "Colloquium_2025_Volunteering",
            [
                (0.08, 0.72, 0.30, 0.92),
                (0.40, 0.72, 0.60, 0.92),
                (0.69, 0.72, 0.90, 0.92),
            ],
            crop_norm=(0.0, 0.245, 1.0, 0.755),
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Samadhan_Organizer.jpg",
            "Samadhan_2026_Organizer",
            [
                (0.06, 0.76, 0.36, 0.93),
                (0.56, 0.76, 0.95, 0.93),
            ],
            crop_norm=(0.0, 0.242, 1.0, 0.758),
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/NSS_HEAD_Certificate.jpg",
            "NSS_Head_SFIT",
            [
                (0.05, 0.72, 0.34, 0.94),
                (0.35, 0.72, 0.64, 0.94),
                (0.65, 0.72, 0.95, 0.94),
            ],
            crop_norm=(0.0, 0.23, 1.0, 0.75),
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/NSS_Volunteer.jpg",
            "NSS_Volunteer_SFIT",
            [
                (0.07, 0.21, 0.21, 0.27),
                (0.568, 0.450, 0.675, 0.498),
                (0.07, 0.715, 0.92, 0.92),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/GSA_Certificate_Krish.jpg",
            "GSA_Semester_1",
            [
                (0.24, 0.75, 0.96, 0.96),
            ],
            crop_norm=(0.14, 0.04, 0.86, 0.93),
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/ICCC_Autumn_2026_Certificate.jpg",
            "ICCC_Autumn_2026",
            [
                (0.14, 0.728, 0.39, 0.87),
                (0.62, 0.728, 0.86, 0.87),
                (0.31, 0.872, 0.54, 0.916),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Prayas_certificate.jpg",
            "Prayas_2024",
            [(0.05, 0.70, 0.96, 0.95)],
        )
    )

    # Group B — Bootcamps & Workshops (all co-issuer variants preserved cleanly)
    results.append(
        process_image_cert(
            "assets/certificates/Devtown_ML_GDG.jpg",
            "Devtown_ML_GDG",
            [
                (0.05, 0.69, 0.27, 0.88),
                (0.58, 0.77, 0.77, 0.872),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Devtown_ML_MSIT.jpg",
            "Devtown_ML_MSIT",
            [
                (0.05, 0.69, 0.27, 0.88),
                (0.58, 0.75, 0.77, 0.844),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Devtown_ML_Participation.jpg",
            "Devtown_ML_Devtown",
            [
                (0.42, 0.80, 0.62, 0.96),
                (0.64, 0.85, 0.77, 0.97),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Devtown_NoSQL_GDG.png",
            "Devtown_NoSQL_GDG",
            [
                (0.05, 0.69, 0.27, 0.88),
                (0.58, 0.73, 0.77, 0.84),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Devtown_NoSQL_MSIT.png",
            "Devtown_NoSQL_MSIT",
            [
                (0.05, 0.69, 0.27, 0.88),
                (0.27, 0.78, 0.43, 0.89),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/Devtown_NoSQL_Participation.png",
            "Devtown_NoSQL_Devtown",
            [
                (0.42, 0.80, 0.62, 0.96),
                (0.64, 0.85, 0.77, 0.97),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/WebAuth_GDG_certificate.jpg",
            "WebAuth_GDG",
            [
                (0.05, 0.69, 0.27, 0.88),
                (0.58, 0.74, 0.77, 0.855),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/WebAuth_MSIT_certificate.jpg",
            "WebAuth_MSIT",
            [
                (0.05, 0.69, 0.27, 0.88),
                (0.27, 0.76, 0.42, 0.88),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/WebAuth_Participation_certificate.jpg",
            "WebAuth_Devtown",
            [
                (0.42, 0.80, 0.62, 0.96),
                (0.64, 0.85, 0.77, 0.97),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/NoviTech_Data_Analytics_certificate.jpg",
            "NoviTech_Data_Analytics",
            [
                (0.42, 0.02, 0.56, 0.08),
                (0.07, 0.64, 0.35, 0.90),
                (0.70, 0.64, 0.91, 0.90),
            ],
        )
    )
    results.append(
        render_pdf_and_process(
            "assets/certificates/Data Labeling.pdf",
            "Forage_Data_Labeling",
            text_redactions=[
                (0.77, 0.71, 0.95, 0.91),
                (0.05, 0.94, 0.60, 0.99),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/certificates/BotCampusAI_certificate.jpg",
            "BotCampusAI_Workshop",
            [(0.40, 0.74, 0.67, 0.91)],
        )
    )

    # Group D — Internship & Training Completion Certificates
    results.append(
        process_image_cert(
            "assets/experience/OrElse_Completion_certificate.jpg",
            "Exp_OVA_ORELSE_Completion",
            [
                (0.05, 0.05, 0.17, 0.22),
                (0.54, 0.76, 0.95, 0.95),
            ],
        )
    )
    results.append(
        process_image_cert(
            "assets/experience/inamigos-internship-completion-certificate.png",
            "Exp_InAmigos_Completion",
            [
                (0.60, 0.58, 0.81, 0.75),
                (0.64, 0.86, 0.75, 0.90),
                (0.05, 0.92, 0.92, 0.98),
            ],
        )
    )
    results.append(
        render_pdf_and_process(
            "assets/experience/completion-machine-learning.pdf",
            "Exp_FlyRank_ML_Completion",
            text_redactions=[
                (0.77, 0.08, 0.94, 0.12),
                (0.09, 0.70, 0.32, 0.87),
                (0.25, 0.87, 0.75, 0.93),
            ],
        )
    )
    results.append(
        render_pdf_and_process(
            "assets/experience/completion-ai-fluency.pdf",
            "Exp_FlyRank_AIFluency_Completion",
            text_redactions=[
                (0.77, 0.08, 0.94, 0.12),
                (0.09, 0.70, 0.32, 0.87),
                (0.25, 0.87, 0.75, 0.93),
            ],
        )
    )

    for r in results:
        print(
            f"{r['stem']}: thumb={r['thumb_bytes']}B {r['thumb_size']} | "
            f"view={r['view_bytes']}B {r['view_size']}"
        )


if __name__ == "__main__":
    main()
