#!/usr/bin/env python3
"""Audit exported PDF + editable PPTX.

Usage: python tools/audit_outputs.py [projectRoot] [--base deck-output] [--pptx PATH] [--pdf PATH]
Dependencies: python-pptx, PyMuPDF (fitz). Exit code 1 on any failed invariant.
"""
from __future__ import annotations
import argparse, sys, re
from pathlib import Path
from pptx import Presentation
import fitz

FORBIDDEN = ["不是", "不只是", "不止", "并非", "而非", "不等于", "而不是", "不靠", "而是", "？", "?"]
# Meta-commentary about how the presenter will talk is not slide content. State what the
# experiment showed directly. Natural temporal "先升到…再下降" is not matched.
META_PATTERNS = {
    "先…元话语": re.compile(r"(?<![预事原率优抢争])先(?:说|看|讲|给|抛|亮|介绍|汇报|交代|理解|认识|记住|了解|回顾|解释)"),
    "结论先行": re.compile(r"结论先行|先说结论|先给结论|直接上结论|先抛结论|一句话总结|敲黑板|划重点|首先|让我们(?:一起)?(?:来看|走进)|接下来(?:我们)?(?:来看|介绍|讲)"),
}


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
    native = 0; pics = 0; empty_notes = []; internal_links = 0
    ppt_texts: list[str] = []; notes: list[str] = []
    for i, slide in enumerate(prs.slides, 1):
        boxes = [sh for sh in slide.shapes if sh.has_text_frame and sh.text.strip()]
        pics_i = sum(1 for sh in slide.shapes if sh.shape_type == 13)
        native += len(boxes); pics += pics_i
        if not boxes: errors.append(f"slide {i}: no native editable text boxes")
        if pics_i < 1: errors.append(f"slide {i}: visual layer image missing")
        ppt_texts.extend(sh.text for sh in boxes)
        links_i = sum(1 for sh in slide.shapes if 'action="ppaction://hlinksldjump"' in sh._element.xml)
        internal_links += links_i
        slide_visible = "\n".join(sh.text for sh in boxes)
        if "目录" in slide_visible and "CONTENTS" in slide_visible and links_i == 0:
            errors.append(f"slide {i}: outline rail is present but has no internal slide-jump links")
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
    meta_hits = []
    for name, rx in META_PATTERNS.items():
        for label, txt in (("PPTX visible text", native_text), ("PPTX notes", notes_text), ("PDF visible text", pdf_text)):
            found = rx.findall(txt)
            if found: meta_hits.append(f"{label}: {name} [{', '.join(found[:4])}]")
    if hits: errors.extend(hits)
    if meta_hits: errors.extend(meta_hits)
    print(f"PPTX: {len(prs.slides)} slides, {native} native text boxes, {pics} visual-layer pictures")
    print(f"PDF : {pdf.page_count} pages, {len(pdf_text)} extractable characters")
    print(f"Notes: {len(notes)} total, empty: {len(empty_notes)}")
    print(f"Internal slide-jump shapes: {internal_links}")
    print("Forbidden phrase counts: " + ("all zero" if not hits else f"{len(hits)} hit(s)"))
    print("AI meta phrasing: " + ("all zero" if not meta_hits else f"{len(meta_hits)} hit(s)"))
    if errors:
        print("\nOUTPUT AUDIT FAILED:"); [print(" -", e) for e in errors]; return 1
    print("OUTPUT AUDIT PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
