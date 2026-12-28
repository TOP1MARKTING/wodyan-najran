from pathlib import Path
import numpy as np
from PIL import Image

src = Path(r"d:\الشغل\WODYAN NAJRAN\WhatsApp Image 2026-12-16 at 3.05.17 PM.png")
out = Path(r"d:\الشغل\WODYAN NAJRAN\assets")

im = Image.open(src).convert("RGBA")
arr = np.asarray(im)
alpha = arr[:, :, 3]
ys, xs = np.where(alpha > 12)
pad = 18
box = (
    max(0, int(xs.min()) - pad),
    max(0, int(ys.min()) - pad),
    min(im.width, int(xs.max()) + pad + 1),
    min(im.height, int(ys.max()) + pad + 1),
)
logo = im.crop(box)
logo.save(out / "logo.png", optimize=True)
logo.save(out / "logo-transparent.png", optimize=True)

# Icon-only mark for compact header/footer use
row = (np.asarray(logo)[:, :, 3] > 20).sum(axis=1)
# Find gap between icon and Arabic text
start = int(np.where(row > 8)[0][0])
end = int(np.where(row > 8)[0][-1])
cut = None
for y in range(start + 80, end - 80):
    if row[y] < 18 and row[max(0, y - 30) : y].mean() > 80 and row[y + 10 : y + 40].mean() > 40:
        cut = y
        break
if cut is None:
    cut = start + int((end - start) * 0.52)

mark = logo.crop((0, 0, logo.width, cut))
marr = np.asarray(mark)
mys, mxs = np.where(marr[:, :, 3] > 12)
mark = mark.crop((
    max(0, int(mxs.min()) - 8),
    max(0, int(mys.min()) - 8),
    min(mark.width, int(mxs.max()) + 9),
    min(mark.height, int(mys.max()) + 9),
))
mark.save(out / "logo-mark.png", optimize=True)

side = max(mark.size)
sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
sq.paste(mark, ((side - mark.size[0]) // 2, (side - mark.size[1]) // 2), mark)
sq.resize((256, 256), Image.Resampling.LANCZOS).save(out / "favicon.png", optimize=True)

print("logo", logo.size)
print("mark", mark.size, "cut", cut)
