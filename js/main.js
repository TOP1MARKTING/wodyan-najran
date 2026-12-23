(() => {
  const header = document.getElementById("header");
  const nav = document.getElementById("nav");
  const menuToggle = document.getElementById("menuToggle");
  const navBackdrop = document.getElementById("navBackdrop");
  const year = document.getElementById("year");
  const form = document.getElementById("contactForm");
  const formNote = document.getElementById("formNote");
  const testimonials = [...document.querySelectorAll(".testimonial")];
  const dots = [...document.querySelectorAll(".dot")];

  if (year) year.textContent = String(new Date().getFullYear());

  if (!document.querySelector(".cta-bar")) {
    const bar = document.createElement("section");
    bar.className = "cta-bar";
    const prefix = location.pathname.includes("/blog/") ? "../" : "";
    bar.innerHTML = `
      <div class="cta-bar-inner">
        <div>
          <h2>هل تحتاج معاينة أو عرض سعر لمشروعك؟</h2>
          <p>تواصل معنا اليوم واحصل على استشارة مجانية من فريق وديان نجران.</p>
        </div>
        <div class="cta-bar-actions">
          <a class="btn btn-wa" href="https://wa.me/201003742246" target="_blank" rel="noopener noreferrer">تواصل عبر واتساب</a>
          <a class="btn btn-gold" href="tel:+201003742246">+20 10 0374 2246</a>
          <a class="btn btn-gold" href="tel:+201158980089">+20 11 5898 0089</a>
          <a class="btn btn-ghost" href="${prefix}contact.html">اطلب معاينة</a>
        </div>
      </div>`;
    const footer = document.querySelector(".site-footer");
    footer?.parentNode?.insertBefore(bar, footer);
  }

  if (!document.querySelector(".whatsapp-float")) {
    const wa = document.createElement("a");
    wa.className = "whatsapp-float";
    wa.href = "https://wa.me/201003742246";
    wa.target = "_blank";
    wa.rel = "noopener noreferrer";
    wa.setAttribute("aria-label", "تواصل عبر واتساب");
    wa.innerHTML =
      '<span>واتساب</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#fff" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>';
    document.body.appendChild(wa);
  }

  const onScroll = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const setMenuOpen = (open) => {
    nav?.classList.toggle("is-open", open);
    menuToggle?.classList.toggle("is-open", open);
    header?.classList.toggle("menu-open", open);
    navBackdrop?.classList.toggle("is-open", open);
    if (navBackdrop) navBackdrop.hidden = !open;
    menuToggle?.setAttribute("aria-expanded", open ? "true" : "false");
    menuToggle?.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    document.body.style.overflow = open ? "hidden" : "";
  };

  menuToggle?.addEventListener("click", () => {
    const open = !nav?.classList.contains("is-open");
    setMenuOpen(open);
  });

  navBackdrop?.addEventListener("click", () => setMenuOpen(false));

  nav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  let activeTestimonial = 0;
  let testimonialTimer;

  const showTestimonial = (index) => {
    activeTestimonial = (index + testimonials.length) % testimonials.length;
    testimonials.forEach((item, i) => {
      item.classList.toggle("is-active", i === activeTestimonial);
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === activeTestimonial);
    });
  };

  const startTestimonialLoop = () => {
    clearInterval(testimonialTimer);
    testimonialTimer = setInterval(() => {
      showTestimonial(activeTestimonial + 1);
    }, 5200);
  };

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      showTestimonial(Number(dot.dataset.index) || 0);
      startTestimonialLoop();
    });
  });

  if (testimonials.length && dots.length) startTestimonialLoop();

  document.querySelectorAll("[data-gallery]").forEach((gallery) => {
    const main = gallery.querySelector("[data-gallery-main]");
    const buttons = [...gallery.querySelectorAll(".project-thumbs button")];
    if (!main || !buttons.length) return;

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const src = button.dataset.src;
        const alt = button.dataset.alt || main.alt;
        if (!src) return;
        main.src = src;
        main.alt = alt;
        buttons.forEach((item) => item.classList.toggle("is-active", item === button));
      });
    });
  });

  const revealTargets = document.querySelectorAll(
    ".about-grid, .service-item, .why-item, .project-item, .project-feature, .contact-grid > *, .preview-card, .blog-card, .testimonials-grid .testimonial"
  );
  revealTargets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );

  revealTargets.forEach((el, index) => {
    el.style.transitionDelay = `${Math.min(index % 5, 4) * 70}ms`;
    observer.observe(el);
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const service = String(data.get("service") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (!name || !phone || !service || !message) {
      formNote.textContent = "من فضلك أكمل كل الحقول المطلوبة.";
      return;
    }

    formNote.textContent = "تم استلام طلبك — هنتواصل معاك قريب لمعاينة مجانية.";
    form.reset();
  });
})();
