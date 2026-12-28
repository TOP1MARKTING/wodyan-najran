import numpy as np
from PIL import Image
from pathlib import Path

im = Image.open(r"d:\الشغل\WODYAN NAJRAN\assets\logo-transparent.png").convert("RGBA")
a = np.asarray(im)[:, :, 3]
row_density = (a > 20).sum(axis=1).astype(float)
cols = np.where(a.max(axis=0) > 20)[0]
rows = np.where(a.max(axis=1) > 20)[0]
start = int(rows[0])
end = int(rows[-1])

# Local minima between icon and Arabic text
best_y = None
best_score = -1e9
for y in range(start + 120, end - 120):
    window = row_density[y - 3 : y + 4].mean()
    before = row_density[y - 50 : y - 10].mean()
    after = row_density[y + 10 : y + 50].mean()
    # prefer deep valley between two dense regions
    if before > 250 and after > 180 and window < before * 0.55:
        score = (before + after) - window * 2
        if score > best_score:
            best_score = score
            best_y = y

if best_y is None:
    best_y = start + int((end - start) * 0.55)

print("icon_end", best_y, "score", best_score)
pad = 14
mark = im.crop(
    (
        max(0, int(cols[0]) - pad),
        max(0, start - pad),
        min(im.width, int(cols[-1]) + pad + 1),
        min(im.height, int(best_y) + pad),
    )
)
out = Path(r"d:\الشغل\WODYAN NAJRAN\assets\logo-mark.png")
mark.save(out, optimize=True)

# Favicon-friendly square
side = max(mark.size)
square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
ox = (side - mark.size[0]) // 2
oy = (side - mark.size[1]) // 2
square.paste(mark, (ox, oy), mark)
square_sm = square.resize((256, 256), Image.Resampling.LANCZOS)
square_sm.save(Path(r"d:\الشغل\WODYAN NAJRAN\assets\favicon.png"), optimize=True)
print("saved", out, mark.size)
