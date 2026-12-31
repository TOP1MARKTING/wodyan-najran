from pathlib import Path
import subprocess
from PIL import Image

root = Path(r"d:\الشغل\WODYAN NAJRAN")
photos = root / "assets" / "photos"
photos.mkdir(parents=True, exist_ok=True)

sources = {
    "villa.jpg": "https://images.pexels.com/photos/17773876/pexels-photo-17773876.png?auto=compress&cs=tinysrgb&w=2000",
    "compound.jpg": "https://images.pexels.com/photos/34823930/pexels-photo-34823930.jpeg?auto=compress&cs=tinysrgb&w=2000",
    "construction.jpg": "https://images.pexels.com/photos/11027158/pexels-photo-11027158.jpeg?auto=compress&cs=tinysrgb&w=1800",
    "building.jpg": "https://images.pexels.com/photos/41490825/pexels-photo-41490825.jpeg?auto=compress&cs=tinysrgb&w=1600",
    "facade.jpg": "https://images.pexels.com/photos/37522397/pexels-photo-37522397.jpeg?auto=compress&cs=tinysrgb&w=1800",
    "finishing.jpg": "https://images.pexels.com/photos/20035976/pexels-photo-20035976.jpeg?auto=compress&cs=tinysrgb&w=1800",
    "shop.jpg": "https://images.pexels.com/photos/36592411/pexels-photo-36592411.jpeg?auto=compress&cs=tinysrgb&w=1600",
}

for name, url in sources.items():
    raw = photos / (name + ".src")
    subprocess.check_call([
        "curl.exe", "-k", "-L", "-s", "-A", "Mozilla/5.0", "-o", str(raw), url
    ])
    image = Image.open(raw).convert("RGB")
    image.save(photos / name, "JPEG", quality=86, optimize=True)
    raw.unlink()
    print(name, image.size)

replacements = {
    "photo-1600585154340-be6161a56a0c": "villa.jpg",
    "photo-1503387762-592deb58ef4e": "finishing.jpg",
    "photo-1504307651254-35680f356dfd": "construction.jpg",
    "photo-1600210492486-724fe5c67fb0": "finishing.jpg",
    "photo-1545324418-cc1a3fa10c00": "building.jpg",
    "photo-1441986300917-64674bd600d8": "shop.jpg",
    "photo-1487958449943-2429e8be8625": "facade.jpg",
    "photo-1560518883-ce09059eeffa": "villa.jpg",
    "photo-1454165804606-c3d57bc86b40": "compound.jpg",
    "photo-1423666639041-f56000c27a9a": "villa.jpg",
}

for path in root.rglob("*.html"):
    text = path.read_text(encoding="utf-8")
    original = text
    prefix = "../" if path.parent.name == "blog" else ""
    for photo_id, filename in replacements.items():
        needle_prefix = "https://images.unsplash.com/" + photo_id
        start = 0
        while True:
            idx = text.find(needle_prefix, start)
            if idx < 0:
                break
            end = text.find('"', idx)
            text = text[:idx] + f"{prefix}assets/photos/{filename}" + text[end:]
            start = idx + 1
    if text != original:
        path.write_text(text, encoding="utf-8")
        print("updated", path.relative_to(root))

index = root / "index.html"
text = index.read_text(encoding="utf-8")
text = text.replace(
    'src="assets/photos/building.jpg" alt="التطوير العقاري"',
    'src="assets/photos/compound.jpg" alt="التطوير العقاري"',
)
index.write_text(text, encoding="utf-8")
print("real-estate image set")
