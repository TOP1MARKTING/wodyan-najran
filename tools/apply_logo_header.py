from pathlib import Path
import re

root = Path(r"d:\الشغل\WODYAN NAJRAN")

phone = """      <a class="header-phone" href="tel:+201003742246" aria-label="اتصل بنا الآن">
        <span class="header-phone-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.4 21 3 13.6 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1L6.6 10.8z"/></svg>
        </span>
        <span class="header-phone-copy">
          <small>اتصل بنا الآن</small>
          <strong>+20 10 0374 2246</strong>
        </span>
      </a>"""

phone_re = re.compile(
    r'<a class="header-phone"[^>]*>.*?</a>',
    re.S,
)

brand_re = re.compile(
    r'(<a class="brand"[^>]*>)\s*'
    r'<img src="(?:\.\./)?assets/logo-mark\.png"[^>]*class="brand-logo"[^>]*>\s*'
    r'<span class="brand-text">.*?</span>\s*'
    r'(</a>)',
    re.S,
)

for path in root.rglob("*.html"):
    text = path.read_text(encoding="utf-8")
    original = text
    prefix = "../" if path.parent.name == "blog" else ""

    def brand_sub(match, prefix=prefix):
        return (
            f'{match.group(1)}\n'
            f'        <img src="{prefix}assets/logo.png" alt="شعار وديان نجران" class="brand-logo" width="78" height="70" />\n'
            f'      {match.group(2)}'
        )

    text = brand_re.sub(brand_sub, text)
    text = phone_re.sub(phone, text)
    text = text.replace("css/styles.css?v=logo3", "css/styles.css?v=logo4")
    text = text.replace('src="js/main.js"', 'src="js/main.js?v=wa2"')
    text = text.replace('src="../js/main.js"', 'src="../js/main.js?v=wa2"')
    if text != original:
        path.write_text(text, encoding="utf-8")
        print("updated", path.relative_to(root))
    else:
        print("unchanged", path.relative_to(root))
