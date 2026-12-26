import sys, io, os
sys.path.insert(0, os.environ["PYMOD"])
import fitz

PDF = r"C:\Users\okazi\Desktop\Kitap\Yıldız Tohumunun İzinde_compressed.pdf"
PLAN = r"C:\Users\okazi\Desktop\Kitap\Yıldız Tohumunun İzinde - Senaryo ve Müzik Planı.pdf"
OUT = r"C:\Users\okazi\.kiro\crew\workspace\finduk-kitap\assets\pages"
os.makedirs(OUT, exist_ok=True)

doc = fitz.open(PDF)
print("pages:", doc.page_count, "size:", doc[0].rect)
for i, page in enumerate(doc, start=1):
    r = page.rect
    zoom = 1920 / r.width
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
    path = os.path.join(OUT, f"page-{i:02d}.jpg")
    pix.save(path, jpg_quality=82)
    print("saved", path, pix.width, pix.height)
doc.close()

plan = fitz.open(PLAN)
with io.open(os.path.join(os.environ["KIROCREW_SCRATCH"], "plan.txt"), "w", encoding="utf-8") as f:
    for i, page in enumerate(plan, start=1):
        f.write(f"\n===== PLAN PAGE {i} =====\n")
        f.write(page.get_text() or "(no text)")
plan.close()
print("plan text dumped")
