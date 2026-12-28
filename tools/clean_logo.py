from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

src = Path(r"C:\Users\Eng Ahmed\.cursor\projects\d-WODYAN-NAJRAN\assets\image-0eaf98bd-f716-4c2f-bb8d-446ae30afa21.png")
out_dir = Path(r"d:\الشغل\WODYAN NAJRAN\assets")
out_dir.mkdir(parents=True, exist_ok=True)

img = Image.open(src).convert("RGBA")
arr = np.asarray(img).astype(np.float32)
r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
luma = 0.299 * r + 0.587 * g + 0.114 * b

near_black = (r < 30) & (g < 30) & (b < 30) & (luma < 32)
warm = (r > g - 12) & (r > b) & (luma > 42)
bright = luma > 52
seed = warm | bright | ((~near_black) & (luma > 34))

labeled, nlab = ndimage.label(seed)
sizes = ndimage.sum(seed, labeled, index=np.arange(nlab + 1))
seed = (sizes >= 35)[labeled]

struct = ndimage.generate_binary_structure(2, 1)
mask = ndimage.binary_dilation(seed, structure=struct, iterations=7)
mask = ndimage.binary_closing(mask, structure=struct, iterations=9)
mask = ndimage.binary_fill_holes(mask)

labeled, nlab = ndimage.label(mask)
sizes = ndimage.sum(mask, labeled, index=np.arange(nlab + 1))
order = [i for i in np.argsort(sizes)[::-1] if i != 0]
kept = []
if order:
    largest = float(sizes[order[0]])
    for i in order:
        if sizes[i] >= max(600, largest * 0.008):
            kept.append(i)
mask = np.isin(labeled, kept) if kept else mask

# Remove tiny bright dust clusters on the fringe only
core = ndimage.binary_erosion(mask, iterations=3)
fringe = mask & ~core
tiny_bright = fringe & (luma > 140)
lab_f, n_f = ndimage.label(tiny_bright)
if n_f:
    sz_f = ndimage.sum(tiny_bright, lab_f, index=np.arange(n_f + 1))
    dust_labels = [i for i in range(1, n_f + 1) if sz_f[i] < 18]
    if dust_labels:
        mask = mask & ~np.isin(lab_f, dust_labels)

mask_f = ndimage.gaussian_filter(mask.astype(np.float32), sigma=0.55)
alpha = np.clip(mask_f * 255.0, 0, 255).astype(np.uint8)
alpha[near_black & (mask_f < 0.28)] = 0

out = arr.astype(np.uint8).copy()
out[:, :, 3] = alpha

lab2, n2 = ndimage.label(out[:, :, 3] > 12)
if n2:
    sz2 = ndimage.sum(out[:, :, 3] > 12, lab2, index=np.arange(n2 + 1))
    keep_labels = [i for i in range(1, n2 + 1) if sz2[i] >= 400]
    out[:, :, 3] = np.where(np.isin(lab2, keep_labels), out[:, :, 3], 0)

ys, xs = np.where(out[:, :, 3] > 10)
if xs.size == 0:
    raise SystemExit("Mask empty — adjust thresholds")

pad = 26
x0, x1 = max(0, int(xs.min()) - pad), min(out.shape[1], int(xs.max()) + pad + 1)
y0, y1 = max(0, int(ys.min()) - pad), min(out.shape[0], int(ys.max()) + pad + 1)
out = out[y0:y1, x0:x1]

final = Image.fromarray(out, "RGBA")
final.save(out_dir / "logo-transparent.png", optimize=True)
final.save(out_dir / "logo.png", optimize=True)
Image.open(src).convert("RGBA").save(out_dir / "logo-source.png")

preview_bg = Image.new("RGB", final.size, (247, 244, 238))
preview_bg.paste(final, mask=final.split()[-1])
preview_bg.save(out_dir / "logo-preview-light.jpg", quality=93, optimize=True)

preview_dark = Image.new("RGB", final.size, (18, 18, 18))
preview_dark.paste(final, mask=final.split()[-1])
preview_dark.save(out_dir / "logo-preview-dark.jpg", quality=93, optimize=True)

a2 = np.asarray(final)[:, :, 3]
print("size", final.size)
print("opaque_px", int((a2 > 10).sum()))
print("transparent_ratio", round(1 - float((a2 > 10).mean()), 3))
print("ok")
