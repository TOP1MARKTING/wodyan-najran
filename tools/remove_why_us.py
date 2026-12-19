from pathlib import Path

root = Path(r"d:\الشغل\WODYAN NAJRAN")
needles = [
    '        <a href="why-us.html">لماذا نحن</a>\n',
    '        <a href="../why-us.html">لماذا نحن</a>\n',
    '        <a href="why-us.html" class="is-active">لماذا نحن</a>\n',
]

for path in root.rglob("*.html"):
    text = path.read_text(encoding="utf-8")
    new = text
    for needle in needles:
        new = new.replace(needle, "")
    if new != text:
        path.write_text(new, encoding="utf-8")
        print("updated", path.relative_to(root))
    else:
        print("no link", path.relative_to(root))
