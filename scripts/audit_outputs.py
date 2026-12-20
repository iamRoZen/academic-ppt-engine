#!/usr/bin/env python3
"""Audit exported PDF + editable PPTX.

Usage: python tools/audit_outputs.py [projectRoot] [--base deck-output] [--pptx PATH] [--pdf PATH]
Dependencies: python-pptx, PyMuPDF (fitz). Exit code 1 on any failed invariant.
"""
from __future__ import annotations
import argparse, sys
from pathlib import Path
from pptx import Presentation
import fitz

FORBIDDEN = ["不是", "不只是", "不止", "并非", "而非", "不等于", "而不是", "不靠", "而是", "？", "?"]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("root", nargs="?", default=".")
    ap.add_argument("--base", default="deck-output")
    ap.add_argument("--pptx")
    ap.add_argument("--pdf")
    ap.add_argument("--allow-empty-notes", action="store_true")
    args = ap.parse_args()
    root = Path(args.root).resolve()
    pptx_path = Path(args.pptx).resolve() if args.pptx else root / (args.base + ".pptx")
    pdf_path = Path(args.pdf).resolve() if args.pdf else root / (args.base + ".pdf")
    errors: list[str] = []
    if not pptx_path.exists(): errors.append(f"missing PPTX: {pptx_path}")
    if not pdf_path.exists(): errors.append(f"missing PDF: {pdf_path}")
    if errors:
        print("\n".join(errors)); return 1
    prs = Presentation(str(pptx_path))
    pdf = fitz.open(str(pdf_path))
    if len(prs.slides) != pdf.page_count:
        errors.append(f"page mismatch: PPTX {len(prs.slides)} vs PDF {pdf.page_count}")
    native = 0; pics = 0; empty_notes = []
    ppt_texts: list[str] = []; notes: list[str] = []
    for i, slide in enumerate(prs.slides, 1):
        boxes = [sh for sh in slide.shapes if sh.has_text_frame and sh.text.strip()]
        pics_i = sum(1 for sh in slide.shapes if sh.shape_type == 13)
        native += len(boxes); pics += pics_i
        if not boxes: errors.append(f"slide {i}: no native editable text boxes")
        if pics_i < 1: errors.append(f"slide {i}: visual layer image missing")
        ppt_texts.extend(sh.text for sh in boxes)
        note = slide.notes_slide.notes_text_frame.text if slide.has_notes_slide else ""
        notes.append(note)
        if not note.strip(): empty_notes.append(i)
    if empty_notes and not args.allow_empty_notes:
        errors.append(f"empty speaker notes on slides: {empty_notes}")
    pdf_text = "".join(pg.get_text() for pg in pdf)
    native_text = "\n".join(ppt_texts); notes_text = "\n".join(notes)
    hits = []
    for term in FORBIDDEN:
        for label, txt in (("PPTX visible text", native_text), ("PPTX notes", notes_text), ("PDF visible text", pdf_text)):
            n = txt.count(term)
            if n: hits.append(f"{label}: {term!r} × {n}")
    if hits: errors.extend(hits)
    print(f"PPTX: {len(prs.slides)} slides, {native} native text boxes, {pics} visual-layer pictures")
    print(f"PDF : {pdf.page_count} pages, {len(pdf_text)} extractable characters")
    print(f"Notes: {len(notes)} total, empty: {len(empty_notes)}")
    print("Forbidden phrase counts: " + ("all zero" if not hits else f"{len(hits)} hit(s)"))
    if errors:
        print("\nOUTPUT AUDIT FAILED:"); [print(" -", e) for e in errors]; return 1
    print("OUTPUT AUDIT PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
