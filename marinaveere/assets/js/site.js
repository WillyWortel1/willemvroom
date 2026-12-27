/* Marina Veere — Accessible UI interactions (zero external deps) */
(function () {
  "use strict";

  // 1. Accessible Mobile Drawer
  const menuBtn = document.getElementById("mobile-menu-btn");
  const drawer = document.getElementById("mobile-drawer");
  const scrim = document.getElementById("mobile-drawer-scrim");

  if (menuBtn && drawer && scrim) {
    const iconOpen = menuBtn.querySelector("[data-icon='open']");
    const iconClose = menuBtn.querySelector("[data-icon='close']");

    const setMenuOpen = (open, restoreFocus) => {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Menu sluiten" : "Menu openen");
      drawer.classList.toggle("is-open", open);
      scrim.classList.toggle("is-open", open);
      drawer.inert = !open;
      drawer.setAttribute("aria-hidden", String(!open));
      if (iconOpen) iconOpen.hidden = open;
      if (iconClose) iconClose.hidden = !open;
      if (open) {
        const firstLink = drawer.querySelector("a");
        if (firstLink) firstLink.focus();
      } else if (restoreFocus) {
        menuBtn.focus();
      }
    };

    // Initialize closed & inert
    drawer.inert = true;
    drawer.setAttribute("aria-hidden", "true");

    menuBtn.addEventListener("click", () => {
      const isOpen = menuBtn.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isOpen, false);
    });

    scrim.addEventListener("click", () => setMenuOpen(false, true));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false, true);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768 && menuBtn.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false, false);
      }
    });
  }

  // 2. Accessible Keyboard Lightbox (/historie)
  const lightbox = document.getElementById("history-lightbox");
  const galleryButtons = Array.from(document.querySelectorAll("[data-lightbox-index]"));

  if (lightbox && galleryButtons.length > 0) {
    const imgEl = lightbox.querySelector("#lightbox-img");
    const captionEl = lightbox.querySelector("#lightbox-caption");
    const counterEl = lightbox.querySelector("#lightbox-counter");
    const closeBtn = lightbox.querySelector("#lightbox-close");
    const prevBtn = lightbox.querySelector("#lightbox-prev");
    const nextBtn = lightbox.querySelector("#lightbox-next");

    let activeIndex = -1;
    let lastTrigger = null;

    const showIndex = (idx) => {
      activeIndex = (idx + galleryButtons.length) % galleryButtons.length;
      const btn = galleryButtons[activeIndex];
      const fullSrc = btn.getAttribute("data-full-src") || "";
      const caption = btn.getAttribute("data-caption") || "";
      if (imgEl) {
        imgEl.src = fullSrc;
        imgEl.alt = caption;
      }
      if (captionEl) captionEl.textContent = caption;
      if (counterEl) counterEl.textContent = (activeIndex + 1) + " / " + galleryButtons.length;
    };

    const openLightbox = (idx, trigger) => {
      lastTrigger = trigger;
      showIndex(idx);
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    };

    const closeLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.style.overflow = "";
      activeIndex = -1;
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    };

    galleryButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => openLightbox(idx, btn));
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (prevBtn) prevBtn.addEventListener("click", (e) => { e.stopPropagation(); showIndex(activeIndex - 1); });
    if (nextBtn) nextBtn.addEventListener("click", (e) => { e.stopPropagation(); showIndex(activeIndex + 1); });

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (lightbox.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        showIndex(activeIndex + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        showIndex(activeIndex - 1);
      }
    });

    window.addEventListener("pagehide", () => {
      document.body.style.overflow = "";
    });
  }

  // 3. Preview-only Form Handling (/contact & /berth-request)
  const previewForms = document.querySelectorAll("form[data-preview-form]");
  previewForms.forEach((form) => {
    const startInput = form.querySelector("#startDate");
    const endInput = form.querySelector("#endDate");
    const errorBox = form.querySelector("[data-form-error]");
    const successBox = document.querySelector("[data-preview-success]");
    const summaryEl = document.querySelector("[data-preview-summary]");
    const resetBtn = document.querySelector("[data-preview-reset]");

    if (startInput && endInput) {
      startInput.addEventListener("change", () => {
        if (startInput.value) endInput.min = startInput.value;
      });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (errorBox) {
        errorBox.hidden = true;
        errorBox.textContent = "";
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      if (startInput && endInput && startInput.value && endInput.value && endInput.value < startInput.value) {
        if (errorBox) {
          errorBox.textContent = "De einddatum kan niet vóór de startdatum liggen.";
          errorBox.hidden = false;
        }
        endInput.focus();
        return;
      }

      const data = new FormData(form);
      const lines = [];
      for (const [k, v] of data.entries()) {
        const val = String(v).trim();
        if (!val) continue;
        const label = form.querySelector("label[for='" + k + "']");
        const labelText = label ? label.textContent.trim() : k;
        lines.push(labelText + ": " + val);
      }

      if (summaryEl) {
        summaryEl.innerHTML = lines
          .map((line) => "<div>" + line.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) + "</div>")
          .join("");
      }

      form.hidden = true;
      if (successBox) {
        successBox.hidden = false;
        successBox.focus();
      }
    });

    if (resetBtn && successBox) {
      resetBtn.addEventListener("click", () => {
        form.reset();
        successBox.hidden = true;
        form.hidden = false;
      });
    }
  });
})();
