from pathlib import Path
import re

ROOT = Path(r"d:\الشغل\WODYAN NAJRAN")

HEADER_RE = re.compile(
    r'<header class="site-header" id="header">.*?</header>',
    re.S,
)

PAGES = {
    "about.html": ("about", False),
    "services.html": ("services", False),
    "why-us.html": ("why", False),
    "projects.html": ("projects", False),
    "testimonials.html": ("testimonials", False),
    "blog.html": ("blog", False),
    "contact.html": ("contact", False),
    "blog/finishing-tips.html": ("blog", True),
    "blog/choose-contractor.html": ("blog", True),
    "blog/villa-planning.html": ("blog", True),
}


def nav_link(href, label, active=False, cta=False):
    cls = []
    if active:
        cls.append("is-active")
    if cta:
        cls.append("nav-cta")
    attr = f' class="{" ".join(cls)}"' if cls else ""
    return f'<a href="{href}"{attr}>{label}</a>'


def header(active, nested):
    p = "../" if nested else ""
    links = "\n        ".join(
        [
            nav_link(f"{p}index.html", "الرئيسية", active == "home"),
            nav_link(f"{p}about.html", "من نحن", active == "about"),
            nav_link(f"{p}services.html", "خدماتنا", active == "services"),
            nav_link(f"{p}projects.html", "مشاريعنا", active == "projects"),
            nav_link(f"{p}why-us.html", "لماذا نحن", active == "why"),
            nav_link(f"{p}blog.html", "المدونة", active == "blog"),
            nav_link(f"{p}contact.html", "تواصل معنا", active == "contact", True),
        ]
    )
    return f'''<header class="site-header" id="header">
    <div class="header-inner">
      <a class="brand" href="{p}index.html" aria-label="وديان نجران — الرئيسية">
        <img src="{p}assets/logo-mark.png" alt="شعار وديان نجران" class="brand-logo" width="52" height="52" />
        <span class="brand-text">
          <span class="brand-ar">وديان نجران</span>
          <span class="brand-en">WODYAN NAJRAN</span>
          <span class="brand-sub">مقاولات · توريدات · استشارات · تطوير عقاري</span>
        </span>
      </a>
      <nav class="nav" id="nav" aria-label="القائمة الرئيسية">
        {links}
      </nav>
      <a class="header-phone" href="tel:+201003742246" aria-label="اتصل بنا">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.5-1.1a2 2 0 0 1 2.1-.4c.8.3 1.7.5 2.6.6A2 2 0 0 1 22 16.9z"/></svg>
        <span class="num">+20 10 0374 2246</span>
      </a>
      <button class="menu-toggle" id="menuToggle" aria-label="فتح القائمة" aria-expanded="false" aria-controls="nav">
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>'''


for rel, (active, nested) in PAGES.items():
    path = ROOT / rel
    text = path.read_text(encoding="utf-8")
    text = HEADER_RE.sub(header(active, nested), text, count=1)
    text = text.replace("css/styles.css?v=nav3", "css/styles.css?v=look2")
    text = text.replace("css/styles.css", "css/styles.css?v=look2")
    text = text.replace("css/styles.css?v=look2?v=look2", "css/styles.css?v=look2")
    path.write_text(text, encoding="utf-8")
    print("updated", rel)
