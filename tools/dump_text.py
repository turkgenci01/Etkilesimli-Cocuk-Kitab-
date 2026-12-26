import sys, os
sys.path.insert(0, os.environ["PYMOD"])
import pymupdf as f
d = f.open(r"C:\Users\okazi\Desktop\Kitap\Yıldız Tohumunun İzinde_compressed.pdf")
for i, p in enumerate(d, start=1):
    print(f"--- PDF PAGE {i} ---")
    print((p.get_text() or "(no text)").strip())
