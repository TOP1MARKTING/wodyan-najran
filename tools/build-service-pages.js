const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const { siteUrl } = require("./site-url");
const BASE = siteUrl();
const OUT = path.join(ROOT, "services");

const services = [
  {
    slug: "design",
    name: "التصميم",
    eyebrow: "خدمة التصميم",
    h1: "تصميم معماري وإنشائي وديكورات 3D",
    lead: "نبدأ مشروعك من الفكرة: مخططات واضحة، واجهة مدروسة، وتصور ثلاثي الأبعاد قبل التنفيذ.",
    metaTitle: "التصميم المعماري والإنشائي | وديان نجران",
    metaDescription: "خدمة التصميم في وديان نجران: تصميم معماري وإنشائي وديكورات 3D للمباني السكنية والتجارية في مصر.",
    keywords: "تصميم معماري, تصميم إنشائي, ديكور 3D, مصر, وديان نجران",
    ogTitle: "التصميم | وديان نجران",
    ogDescription: "تصميم معماري وإنشائي وديكورات 3D من أول فكرة حتى الرسومات التنفيذية.",
    hero: "/assets/photos/eg-facade.jpg",
    ogImage: "/assets/photos/og/design.jpg",
    ogAlt: "واجهة مبنى سكني — خدمة التصميم في وديان نجران",
    intro: [
      "التصميم عند وديان نجران مش رسمة شكل وبس. بنحوّل احتياجك لمخططات قابلة للتنفيذ: توزيع الفراغات، الواجهة، والحسابات الإنشائية بما يناسب الأرض والموقع.",
      "قبل ما يبدأ التنفيذ بنراجع معاك التصور، ونجهّز ديكورات 3D عشان تشوف النتيجة قبل الصرف على الخامات والتشطيب.",
    ],
    points: [
      "تصميم معماري للمباني السكنية والتجارية والإدارية",
      "تصميم إنشائي يراعي الأحمال والمواصفات",
      "ديكورات داخلية وتصور 3D قبل التنفيذ",
      "رسومات تنفيذية تسهّل الشغل في الموقع",
      "تعديلات واضحة لحد اعتماد التصميم",
    ],
  },
  {
    slug: "construction",
    name: "التنفيذ",
    eyebrow: "خدمة التنفيذ",
    h1: "تنفيذ مباني سكنية وتجارية وإدارية",
    lead: "هيكل خرساني وتشطيبات بإشراف هندسي، من أول صبة لحد التسليم.",
    metaTitle: "تنفيذ المباني والهيكل الخرساني | وديان نجران",
    metaDescription: "تنفيذ مباني سكنية وتجارية وإدارية في مصر: هيكل خرساني وتشطيبات بإشراف هندسي من وديان نجران.",
    keywords: "تنفيذ مباني, هيكل خرساني, مقاول تنفيذ, مصر, وديان نجران",
    ogTitle: "التنفيذ | وديان نجران",
    ogDescription: "تنفيذ مباني سكنية وتجارية وإدارية بهيكل خرساني وتشطيبات وجودة موقع.",
    hero: "/assets/photos/construction.jpg",
    ogImage: "/assets/photos/og/construction.jpg",
    ogAlt: "موقع تنفيذ إنشائي — خدمة التنفيذ في وديان نجران",
    intro: [
      "التنفيذ عندنا مربوط بالرسومات والمواصفات، مش بالاجتهاد في الموقع. بنشتغل على المباني السكنية والتجارية والإدارية، من الهيكل الخرساني لحد التشطيبات.",
      "كل مرحلة لها متابعة: تسليح، صب، عزل، وبعدين التشطيب. الهدف إنك تستلم مشروع ماشي على الجدول وبجودة ظاهرة في الموقع.",
    ],
    points: [
      "تنفيذ هيكل خرساني للمباني السكنية والتجارية",
      "متابعة يومية للموقع والخامات",
      "تنسيق بين البنود الإنشائية والتشطيب",
      "التزام بالمواعيد المتفق عليها في العقد",
      "تسليم واضح بعد المراجعة النهائية",
    ],
  },
  {
    slug: "supervision",
    name: "الإشراف",
    eyebrow: "خدمة الإشراف",
    h1: "إشراف هندسي على التنفيذ والجودة",
    lead: "نتابع الموقع والخامات والمراحل عشان التنفيذ يفضل مطابق للرسومات.",
    metaTitle: "الإشراف الهندسي على التنفيذ | وديان نجران",
    metaDescription: "إشراف هندسي كامل من وديان نجران على التنفيذ والجودة والخامات في مواقع مصر.",
    keywords: "إشراف هندسي, إشراف موقع, جودة تنفيذ, مصر, وديان نجران",
    ogTitle: "الإشراف الهندسي | وديان نجران",
    ogDescription: "إشراف هندسي كامل على التنفيذ والجودة والخامات حتى التسليم.",
    hero: "/assets/photos/project-4/07-crew.jpg",
    ogImage: "/assets/photos/og/supervision.jpg",
    ogAlt: "متابعة حدادة وتسليح في الموقع — خدمة الإشراف في وديان نجران",
    intro: [
      "الإشراف هو الضمان إن الشغل في الموقع ما يبعدش عن الرسومات. فريقنا بيتابع الاستلام، الخامات، والتنفيذ مرحلة بمرحلة.",
      "لو عندك مقاول وعايز جهة هندسية تراجع الجودة، أو المشروع بيتنفذ معانا، الإشراف بيحافظ على المواصفات ويقلل إعادة الشغل.",
    ],
    points: [
      "متابعة التنفيذ حسب الرسومات والمواصفات",
      "استلام الخامات قبل التركيب أو الصب",
      "مراجعة المراحل الإنشائية والتشطيبات",
      "ملاحظات مكتوبة لأي بند يحتاج تصحيح",
      "تقارير متابعة توضح موقف المشروع",
    ],
  },
  {
    slug: "finishing",
    name: "التشطيبات",
    eyebrow: "خدمة التشطيبات",
    h1: "تشطيبات كاملة من السباكة للواجهات",
    lead: "سباكة، كهرباء، دهانات، أرضيات، وواجهات بتسليم نظيف وجاهز للسكن.",
    metaTitle: "التشطيبات الكاملة | وديان نجران",
    metaDescription: "تشطيبات كاملة في مصر: سباكة وكهرباء ودهانات وأرضيات وواجهات مع وديان نجران.",
    keywords: "تشطيبات, تشطيب شقق, دهانات, أرضيات, واجهات, مصر, وديان نجران",
    ogTitle: "التشطيبات | وديان نجران",
    ogDescription: "تشطيبات كاملة: سباكة، كهرباء، دهانات، أرضيات، وواجهات.",
    hero: "/assets/photos/finishing.jpg",
    ogImage: "/assets/photos/og/finishing.jpg",
    ogAlt: "فراغ داخلي مشطب — خدمة التشطيبات في وديان نجران",
    intro: [
      "التشطيب هو اللي بيظهر في الآخر. بننفذ التشطيبات الكاملة للشقق والفلل والمحلات: تأسيس سباكة وكهرباء، محارة، دهانات، أرضيات، وأسقف وواجهات.",
      "بنحدد الخامات والمستوى معاك من الأول، عشان التكلفة تبقى واضحة والنتيجة متناسقة من أول بند لآخر لمسة.",
    ],
    points: [
      "تأسيس وتشطيب سباكة وكهرباء",
      "محارة ودهانات وأسقف",
      "أرضيات وتكسيات داخلية",
      "واجهات ومداخل",
      "تسليم الوحدة جاهزة للاستخدام",
    ],
  },
  {
    slug: "contracting",
    name: "المقاولات العامة",
    eyebrow: "خدمة المقاولات العامة",
    h1: "مقاولات عامة للبناء والترميم",
    lead: "أعمال البناء والبنية التحتية والترميمات تحت إدارة هندسية واحدة.",
    metaTitle: "المقاولات العامة | وديان نجران",
    metaDescription: "مقاولات عامة في مصر: أعمال البناء والبنية التحتية والترميمات مع شركة وديان نجران.",
    keywords: "مقاولات عامة, ترميم, بنية تحتية, بناء, مصر, وديان نجران",
    ogTitle: "المقاولات العامة | وديان نجران",
    ogDescription: "أعمال البناء والبنية التحتية والترميمات بإدارة هندسية واضحة.",
    hero: "/assets/photos/project-3/01-facade.jpg",
    ogImage: "/assets/photos/og/contracting.jpg",
    ogAlt: "عمارة تحت التنفيذ — خدمة المقاولات العامة في وديان نجران",
    intro: [
      "المقاولات العامة عند وديان نجران بتغطي أعمال البناء والترميم والبنية التحتية المرتبطة بالمشروع. بندير البنود تحت مسؤولية واحدة بدل تعدد المقاولين.",
      "سواء مشروع جديد أو ترميم قائم، بنبدأ بمعاينة ونحدد نطاق الشغل والمدة والتكلفة قبل التنفيذ.",
    ],
    points: [
      "أعمال البناء للمباني السكنية والتجارية",
      "ترميمات وإصلاحات إنشائية ومعمارية",
      "أعمال بنية تحتية مرتبطة بالموقع",
      "تنسيق العمالة والخامات والمعدات",
      "متابعة هندسية حتى إغلاق البنود",
    ],
  },
  {
    slug: "supplies",
    name: "التوريدات العمومية",
    eyebrow: "خدمة التوريدات العمومية",
    h1: "توريد مواد بناء وخامات للمشاريع",
    lead: "نوفر مواد البناء والخامات والتشطيبات للمشاريع والشركات بمواصفات واضحة.",
    metaTitle: "التوريدات العمومية ومواد البناء | وديان نجران",
    metaDescription: "توريد مواد بناء وخامات وتشطيبات للمشاريع والشركات في مصر من وديان نجران.",
    keywords: "توريدات عمومية, مواد بناء, توريد خامات, حديد تسليح, مصر, وديان نجران",
    ogTitle: "التوريدات العمومية | وديان نجران",
    ogDescription: "توريد مواد بناء وخامات وتشطيبات للمشاريع والشركات.",
    hero: "/assets/photos/project-4/03-rebar.jpg",
    ogImage: "/assets/photos/og/supplies.jpg",
    ogAlt: "حديد تسليح جاهز في الموقع — خدمة التوريدات في وديان نجران",
    intro: [
      "لو محتاج توريد من غير ما تدخل في تنفيذ كامل، بنوفر مواد البناء والخامات وبنود التشطيب للمشاريع والشركات.",
      "التوريد عندنا مربوط بالمواصفة والكمية وموعد الوصول للموقع، عشان الشغل ما يقفش بسبب نقص خامة أو صنف غير مطابق.",
    ],
    points: [
      "توريد مواد بناء للمواقع والمشاريع",
      "خامات تشطيب حسب المستوى المتفق عليه",
      "كميات ومواصفات مكتوبة قبل التوريد",
      "تنسيق مواعيد الوصول مع جدول الموقع",
      "توريد للشركات والمقاولين وأصحاب المشاريع",
    ],
  },
  {
    slug: "real-estate",
    name: "التطوير العقاري",
    eyebrow: "خدمة التطوير العقاري",
    h1: "تطوير وبناء وبيع وحدات سكنية وتجارية",
    lead: "من دراسة المشروع للبناء والتسويق، بمواصفات واضحة للوحدات.",
    metaTitle: "التطوير العقاري | وديان نجران",
    metaDescription: "تطوير عقاري في مصر: بناء وبيع وحدات سكنية وتجارية بمواصفات واضحة من وديان نجران.",
    keywords: "تطوير عقاري, وحدات سكنية, وحدات تجارية, مصر, وديان نجران",
    ogTitle: "التطوير العقاري | وديان نجران",
    ogDescription: "تطوير وبناء وبيع وحدات سكنية وتجارية بمواصفات واضحة.",
    hero: "/assets/photos/eg-compound.jpg",
    ogImage: "/assets/photos/og/real-estate.jpg",
    ogAlt: "مجمع سكني وحدائق — خدمة التطوير العقاري في وديان نجران",
    intro: [
      "التطوير العقاري عندنا بيجمع التصميم والتنفيذ والتشطيب في مشروع واحد: وحدات سكنية وتجارية بمواصفات معلنة من البداية.",
      "بندرس الموقع والاستخدام، وبعدين نبني ونجهز الوحدات للبيع بمستوى تنفيذ يمكن معاينته على الطبيعة.",
    ],
    points: [
      "تطوير مشروعات سكنية وتجارية",
      "بناء الوحدات حتى التشطيب",
      "مواصفات واضحة قبل البيع",
      "متابعة الجودة في كل مرحلة",
      "إدارة المشروع من الفكرة حتى التسليم",
    ],
  },
];

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function relatedMarkup(current) {
  return services
    .filter((item) => item.slug !== current.slug)
    .map((item) => `<a class="service-related-card" href="/services/${item.slug}">
            <img src="${escapeHtml(item.ogImage)}" alt="${escapeHtml(item.ogAlt)}" />
            <span>
              <strong>${escapeHtml(item.name)}</strong>
              <small>${escapeHtml(item.lead)}</small>
            </span>
          </a>`)
    .join("\n          ");
}

function pageHtml(service) {
  const url = `${BASE}/services/${service.slug}`;
  const image = `${BASE}${service.ogImage}`;
  const contact = `/contact?service=${encodeURIComponent(service.name)}`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(service.metaTitle)}</title>
  <meta name="description" content="${escapeHtml(service.metaDescription)}" />
  <meta name="keywords" content="${escapeHtml(service.keywords)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${escapeHtml(url)}" />
  <meta property="og:locale" content="ar_EG" />
  <meta property="og:site_name" content="وديان نجران" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(service.ogTitle)}" />
  <meta property="og:description" content="${escapeHtml(service.ogDescription)}" />
  <meta property="og:url" content="${escapeHtml(url)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(service.ogAlt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(service.ogTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(service.ogDescription)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
  <meta name="twitter:image:alt" content="${escapeHtml(service.ogAlt)}" />
  <link rel="image_src" href="${escapeHtml(image)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css?v=menu4" />
  <link rel="icon" href="/assets/favicon.png" type="image/png" />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.metaDescription,
    image,
    url,
    provider: {
      "@type": "GeneralContractor",
      name: "وديان نجران",
      telephone: "+201003742246",
      address: { "@type": "PostalAddress", addressLocality: "العاشر من رمضان", addressCountry: "EG" },
    },
    areaServed: { "@type": "Country", name: "مصر" },
  })}</script>
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${BASE}/` },
      { "@type": "ListItem", position: 2, name: "خدماتنا", item: `${BASE}/services` },
      { "@type": "ListItem", position: 3, name: service.name, item: url },
    ],
  })}</script>
</head>
<body class="has-page-hero">
  <div class="page-glow" aria-hidden="true"></div>
  <div class="nav-backdrop" id="navBackdrop" hidden></div>

  <header class="site-header" id="header">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="وديان نجران — الرئيسية">
        <img src="/assets/logo.png" alt="شعار وديان نجران" class="brand-logo" width="78" height="70" />
      </a>
      <nav class="nav" id="nav" aria-label="القائمة الرئيسية">
        <a href="/">الرئيسية</a>
        <a href="/about">من نحن</a>
        <a href="/services" class="is-active">خدماتنا</a>
        <a href="/projects">مشاريعنا</a>
        <a href="/contact" class="nav-cta">تواصل معنا</a>
      </nav>
      <div class="header-phone">
        <a class="header-phone-icon" href="tel:+201003742246" aria-label="اتصل على +20 10 0374 2246">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.4 21 3 13.6 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1L6.6 10.8z"/></svg>
        </a>
        <span class="header-phone-copy">
          <small>واتساب</small>
          <a href="https://wa.me/201003742246" target="_blank" rel="noopener noreferrer" title="واتساب +20 10 0374 2246" dir="ltr">+20 10 0374 2246</a>
        </span>
      </div>
      <button class="menu-toggle" id="menuToggle" aria-label="فتح القائمة" aria-expanded="false" aria-controls="nav">
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>

  <main class="page-shell">
    <section class="page-hero">
      <div class="page-hero-media" aria-hidden="true">
        <img src="${escapeHtml(service.hero)}" alt="" />
        <div class="page-hero-veil"></div>
        <div class="page-hero-curve"></div>
      </div>
      <div class="page-hero-content">
        <p class="eyebrow" style="color: var(--gold-soft)"><a href="/services">خدماتنا</a> / ${escapeHtml(service.name)}</p>
        <h1>${escapeHtml(service.h1)}</h1>
        <p>${escapeHtml(service.lead)}</p>
      </div>
    </section>

    <section class="section service-page">
      <div class="container service-page-grid">
        <div class="service-page-copy">
          <p class="eyebrow">${escapeHtml(service.eyebrow)}</p>
          <h2>${escapeHtml(service.name)} مع وديان نجران</h2>
          ${service.intro.map((text) => `<p>${escapeHtml(text)}</p>`).join("\n          ")}
          <ul class="about-points">
            ${service.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("\n            ")}
          </ul>
          <div class="hero-actions" style="margin-top: 1.5rem">
            <a href="${escapeHtml(contact)}" class="btn btn-gold">اطلب عرض سعر</a>
            <a href="https://wa.me/201003742246" class="btn btn-dark" target="_blank" rel="noopener noreferrer">تواصل واتساب</a>
          </div>
        </div>
        <aside class="service-page-aside">
          <img src="${escapeHtml(service.ogImage)}" alt="${escapeHtml(service.ogAlt)}" />
          <div class="service-page-aside-copy">
            <strong>وديان نجران</strong>
            <p>مدير المكتب: م. حسام خليل</p>
            <p>نعمل في جميع أنحاء مصر</p>
            <a class="phone-chip" href="tel:+201003742246" dir="ltr">+20 10 0374 2246</a>
          </div>
        </aside>
      </div>
    </section>

    <section class="section" style="background:#fff">
      <div class="container">
        <div class="section-head">
          <p class="section-kicker">خدمات أخرى</p>
          <h2>باقي خدمات المكتب</h2>
        </div>
        <div class="service-related">
          ${relatedMarkup(service)}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">
        <img src="/assets/logo-mark.png" alt="" width="44" height="44" />
        <div>
          <strong>وديان نجران</strong>
          <span>WODYAN NAJRAN</span>
        </div>
      </div>
      <nav class="footer-nav" aria-label="روابط سريعة">
        <a href="/about">من نحن</a>
        <a href="/services">خدماتنا</a>
        <a href="/projects">مشاريعنا</a>
        <a href="/contact">تواصل معنا</a>
      </nav>
      <p class="footer-tagline">نبني بثقة... نشيد المستقبل</p>
      <p class="footer-manager">مدير المكتب: م. حسام خليل</p>
      <p class="footer-phones">
        <a class="phone-chip" href="tel:+201003742246" dir="ltr">+20 10 0374 2246</a>
        <a class="phone-chip" href="tel:+201158980089" dir="ltr">+20 11 5898 0089</a>
      </p>
      <p class="footer-copy">© <span id="year"></span> وديان نجران. جميع الحقوق محفوظة.</p>
    </div>
  </footer>
  <script src="/js/main.js?v=cleanurl1"></script>
</body>
</html>
`;
}

fs.mkdirSync(OUT, { recursive: true });
for (const service of services) {
  fs.writeFileSync(path.join(OUT, `${service.slug}.html`), pageHtml(service), "utf8");
}

const pagesPath = path.join(ROOT, "data", "pages.json");
const pages = JSON.parse(fs.readFileSync(pagesPath, "utf8")).filter((page) => !String(page.path || "").startsWith("/services/"));
const servicesIndex = pages.findIndex((page) => page.path === "/services" || page.path === "/services.html");
const servicePages = services.map((service) => ({
  id: `services/${service.slug}.html`,
  path: `/services/${service.slug}`,
  file: `services/${service.slug}.html`,
  label: service.name,
  metaTitle: service.metaTitle,
  metaDescription: service.metaDescription,
  metaKeywords: service.keywords,
  canonicalPath: `/services/${service.slug}`,
  ogTitle: service.ogTitle,
  ogDescription: service.ogDescription,
  ogImage: service.ogImage.replace(/^\//, ""),
  ogImageAlt: service.ogAlt,
  index: true,
  follow: true,
}));
const servicesPage = pages[servicesIndex];
if (servicesPage) {
  servicesPage.ogImage = "assets/photos/og/services.jpg";
  servicesPage.ogImageAlt = "خدمات وديان نجران";
}
pages.splice(servicesIndex + 1, 0, ...servicePages);
fs.writeFileSync(pagesPath, `${JSON.stringify(pages, null, 2)}\n`, "utf8");

fs.writeFileSync(path.join(ROOT, "data", "services.json"), `${JSON.stringify(services, null, 2)}\n`, "utf8");
console.log("service pages", services.length);
