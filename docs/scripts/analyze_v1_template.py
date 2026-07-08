"""Analyze presentationv1.pptx for template reuse."""
from pathlib import Path
import re
import zipfile

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

TEMPLATE = Path(__file__).resolve().parent.parent / "presentationv1.pptx"
prs = Presentation(str(TEMPLATE))

print("SLIDES", len(prs.slides))
with zipfile.ZipFile(TEMPLATE) as z:
    for i in range(1, len(prs.slides) + 1):
        rel = z.read(f"ppt/slides/_rels/slide{i}.xml.rels").decode("utf-8", errors="ignore")
        imgs = re.findall(r'Target="../media/(image[^"]+)"', rel)
        print(f"slide{i} images: {imgs}")

for si, slide in enumerate(prs.slides):
    print(f"\n--- Slide {si + 1} ---")
    for shape in slide.shapes:
        if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
            print(f"  PIC {shape.name} {shape.width.inches:.1f}x{shape.height.inches:.1f}")
        if shape.has_text_frame and shape.text.strip():
            t = shape.text.strip().replace("\n", " | ")[:100]
            print(f"  TXT {shape.name}: {t}")
