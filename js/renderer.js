/**
 * VOWCRAFT STUDIO — Universal Interactive Invitation Renderer
 * Renders any client project or showcase template into a self-contained
 * interactive mobile phone invitation shell.
 */

(function (global) {
  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  class InvitationInstance {
    constructor(container, project, options = {}) {
      this.container = container;
      this.project = project;
      this.options = options; // { showGuestControls: true, initialStep: 0, onStepChange }
      this.currentStep = options.initialStep || 0;
      this.timers = [];
      this.rafIds = [];
      this.audio = null;
      this.isPlaying = false;
      this._userPaused = false;
      this._unlockAudio = null;
      this._onFocus = null;
      this.render();
    }

    _removeUnlockListeners() {
      if (this._unlockAudio) {
        document.removeEventListener("touchend", this._unlockAudio);
        document.removeEventListener("click", this._unlockAudio);
        this._unlockAudio = null;
      }
    }

    destroy() {
      this.timers.forEach((id) => clearInterval(id));
      this.rafIds.forEach((id) => cancelAnimationFrame(id));
      this.timers = [];
      this.rafIds = [];
      this._removeUnlockListeners();
      if (this._onVisChange) document.removeEventListener("visibilitychange", this._onVisChange);
      if (this._onFocus) window.removeEventListener("focus", this._onFocus);
      if (this._onPageHide) {
        window.removeEventListener("pagehide", this._onPageHide);
        window.removeEventListener("beforeunload", this._onPageHide);
      }
      if (this.audio) {
        this.audio.pause();
        this.audio = null;
      }
    }

    async renderOriginalDefaultIframe(c) {
      this.container.innerHTML = "";
      const iframe = document.createElement("iframe");
      iframe.className = "w-full h-full border-0 rounded-3xl shadow-2xl";
      iframe.style.maxWidth = "430px";
      iframe.style.height = "min(82vh, 840px)";
      iframe.style.maxHeight = "860px";
      iframe.setAttribute("allow", "autoplay");
      this.container.appendChild(iframe);

      if (!global.__VOWCRAFT_DEFAULT_HTML__) {
        global.__VOWCRAFT_DEFAULT_HTML__ = await fetch("templates/default-card.html?v=" + Date.now(), { cache: "no-store" }).then((r) => r.text());
      }
      let html = global.__VOWCRAFT_DEFAULT_HTML__;
      const baseHref = window.location.origin + window.location.pathname.replace(/[^/]*$/, "");
      html = html.replace("<head>", `<head>\n<base href="${baseHref}">`);

      const safeContent = JSON.stringify(c).replace(/<\/script>/gi, "<\\/script>");
      html = html.replace(
        /<script id="embedded-wedding-data" type="application\/json">[\s\S]*?<\/script>/,
        `<script id="embedded-wedding-data" type="application/json">\n${safeContent}\n</script>`
      );

      if (this.options.autoplay === false) {
        html = html.replace("<head>", `<head>\n<script>window.__VOWCRAFT_NO_CURTAIN__=true;</script>`);
        html = html.replace("aud.play().catch(()=>{});", "");
      }

      // Apply custom theme overrides if user changed colors/fonts/mode on Default template
      const th = this.project.theme || {};
      const customCss = `<style id="vowcraft-theme-override">
        ${th.bgPrimary ? `body { background: ${th.bgOuter || th.bgPrimary} !important; } #app-shell { background: radial-gradient(circle at 50% 15%, ${th.bgSecondary || th.bgPrimary} 0%, ${th.bgPrimary} 65%, ${th.bgOuter || th.bgPrimary} 100%) !important; }` : ""}
        ${th.textPrimary ? `body, #app-shell { color: ${th.textPrimary} !important; }` : ""}
        ${th.fontHeading ? `.font-bodoni, h1, h2, h3, h4 { font-family: '${th.fontHeading}', serif !important; }` : ""}
        ${th.interactionMode === "normal" || th.interactionMode === "minimal-flat" ? `.wax-seal-btn { animation: none !important; } .flip-inner { transition: none !important; }` : ""}
      </style>`;
      html = html.replace("</head>", customCss + "\n</head>");
      iframe.srcdoc = html;

      // Overlay custom particle effect if changed from default "embers"
      if (th.particleEffect && th.particleEffect !== "embers") {
        this.container.style.position = "relative";
        const pCanvas = document.createElement("canvas");
        pCanvas.className = "absolute inset-0 w-full h-full pointer-events-none z-20 mx-auto";
        pCanvas.style.maxWidth = "430px";
        pCanvas.style.maxHeight = "860px";
        this.container.appendChild(pCanvas);
        this.initParticles(pCanvas, th.particleEffect);
      }

      // Stop iframe music if parent browser tab is minimized/closed, and resume when reopened
      const tryStartIframeAudio = () => {
        try {
          const aud = iframe.contentDocument?.getElementById("bg-music");
          if (aud && aud.paused) {
            aud.play().then(() => {
              this._removeUnlockListeners();
            }).catch(() => {});
          } else if (aud && !aud.paused) {
            this._removeUnlockListeners();
          }
        } catch (_) {}
      };
      if (this.options.autoplay !== false) {
        this._unlockAudio = tryStartIframeAudio;
        document.addEventListener("touchend", this._unlockAudio, { passive: true });
        document.addEventListener("click", this._unlockAudio, { passive: true });
      }
      let iframeWasPlaying = false;
      const pauseIframeAudio = () => {
        try {
          iframe.contentWindow?.postMessage({ type: "VOWCRAFT_AUDIO", action: "pause" }, "*");
          const aud = iframe.contentDocument?.getElementById("bg-music");
          if (aud && !aud.paused) {
            iframeWasPlaying = true;
            aud.pause();
          }
        } catch (_) {}
      };
      const resumeIframeAudio = () => {
        try {
          if (!document.hidden) {
            iframe.contentWindow?.postMessage({ type: "VOWCRAFT_AUDIO", action: "resume" }, "*");
          }
          if (iframeWasPlaying && !document.hidden) {
            const aud = iframe.contentDocument?.getElementById("bg-music");
            if (aud && aud.paused) aud.play().catch(() => {});
            iframeWasPlaying = false;
          }
        } catch (_) {}
      };
      this._onVisChange = () => {
        if (document.hidden) pauseIframeAudio();
        else resumeIframeAudio();
      };
      this._onPageHide = () => pauseIframeAudio();
      this._onFocus = () => resumeIframeAudio();
      document.addEventListener("visibilitychange", this._onVisChange);
      window.addEventListener("pagehide", this._onPageHide);
      window.addEventListener("beforeunload", this._onPageHide);
      window.addEventListener("focus", this._onFocus);
    }

    getActiveScreens() {
      const s = this.project.sections || {};
      const list = [];
      if (s.envelope !== false) list.push({ id: "envelope", label: "Invite" });
      if (s.cinemaScratch !== false) list.push({ id: "cinema", label: "Reveal" });
      if (s.couple !== false) list.push({ id: "couple", label: "Couple" });
      if (s.countdownVenue !== false) list.push({ id: "venue", label: "Date" });
      if (s.events !== false) list.push({ id: "events", label: "Events" });
      if (s.gallery !== false) list.push({ id: "gallery", label: "Gallery" });
      if (s.rsvp !== false) list.push({ id: "rsvp", label: "RSVP" });
      if (list.length === 0) list.push({ id: "couple", label: "Couple" });
      return list;
    }

    applyThemeVars(shell) {
      const t = this.project.theme || {};
      const styleMap = {
        "--inv-bg": t.bgPrimary || "#160206",
        "--inv-surface": t.bgSecondary || "#28040B",
        "--inv-outer": t.bgOuter || "#090002",
        "--inv-accent": t.accent || "#D4AF37",
        "--inv-accent-bright": t.accentBright || "#F4D87E",
        "--inv-text": t.textPrimary || "#FAF3E3",
        "--inv-muted": t.textMuted || "rgba(250,243,227,0.75)",
        "--inv-btn-text": t.buttonText || "#160206",
        "--inv-font-heading": `'${t.fontHeading || "Cinzel"}', serif`,
        "--inv-font-body": `'${t.fontBody || "Plus Jakarta Sans"}', sans-serif`,
        "--inv-radius": t.cardRadius || "20px",
        "--inv-border": t.isLight
          ? `color-mix(in srgb, ${t.accent || "#4A6B53"} 30%, transparent)`
          : `color-mix(in srgb, ${t.accent || "#D4AF37"} 38%, transparent)`,
      };
      Object.entries(styleMap).forEach(([k, v]) => shell.style.setProperty(k, v));
      shell.setAttribute("data-motif", t.motif || "royal-arch");
      shell.setAttribute("data-light", t.isLight ? "true" : "false");
      shell.setAttribute("data-mode", t.interactionMode || "3d");
    }

    render() {
      this.destroy();
      const c = this.project.content || {};
      const t = this.project.theme || {};
      const screens = this.getActiveScreens();
      if (this.currentStep >= screens.length) this.currentStep = 0;

      this.container.innerHTML = "";
      const shell = document.createElement("div");
      shell.className = "inv-shell mx-auto";
      this.applyThemeVars(shell);

      // Particle Canvas
      const particleCanvas = document.createElement("canvas");
      particleCanvas.className = "absolute inset-0 w-full h-full pointer-events-none z-20";
      shell.appendChild(particleCanvas);

      const layoutStyle = t.layoutStyle || (this.project.templateId === "default" ? "original-default" : "royal-booklet");
      if (layoutStyle === "original-default") {
        this.renderOriginalDefaultIframe(c);
        return;
      }
      const continuousLayouts = [
        "editorial-scroll", "patrika-scroll", "boarding-pass", "polaroid-scrapbook",
        "split-magazine", "neon-nightlife", "countdown-hero", "timeline-vertical",
        "split-arch", "minimal-grid", "gatefold-reveal",
        "accordion-cards", "envelope-poster", "carousel-deck",
        "newspaper-gazette", "passport-book", "filmstrip-cinema"
      ];
      if (continuousLayouts.includes(layoutStyle)) {
        this.renderContinuousLayout(shell, layoutStyle, c, t);
      } else {
        this.renderPagedLayout(shell, layoutStyle, screens, c, t);
      }

      this.container.appendChild(shell);
      this.shell = shell;
      this.screens = screens;

      if (this.options.autoplay !== false) {
        this.mountCurtainOverlay(shell, c, t);
      }

      this.bindEvents();
      this.initParticles(particleCanvas, t.particleEffect || "embers");
      this.initCinemaAndScratch();
      this.initCountdown();
      if (!continuousLayouts.includes(layoutStyle)) {
        this.updateNavUI();
      }

      // Autoplay music by default when invitation opens (with persistent mobile tap unlock until playing)
      if (c.audioSrc && this.options.autoplay !== false) {
        if (!this.audio) {
          this.audio = new Audio(c.audioSrc);
          this.audio.loop = true;
          this.audio.preload = "auto";
        }
        this.tryPlayAudio();
        this._unlockAudio = () => {
          if (!this.isPlaying && !this._userPaused) this.tryPlayAudio();
        };
        document.addEventListener("touchend", this._unlockAudio, { passive: true });
        document.addEventListener("click", this._unlockAudio, { passive: true });
      }

      // Stop music when browser is minimized, switched, or closed — and resume when reopened
      let wasPlayingBeforeHide = false;
      const pauseMainAudio = () => {
        if (this.audio && !this.audio.paused) {
          wasPlayingBeforeHide = true;
          this.audio.pause();
          this.isPlaying = false;
          const icon = this.shell?.querySelector('[data-role="audio-icon"]');
          if (icon) icon.textContent = "🔇";
        }
      };
      const resumeMainAudio = () => {
        if (wasPlayingBeforeHide && !document.hidden && !this._userPaused && this.audio) {
          this.audio.play().then(() => {
            this.isPlaying = true;
            const icon = this.shell?.querySelector('[data-role="audio-icon"]');
            if (icon) icon.textContent = "🔊";
          }).catch(() => {});
          wasPlayingBeforeHide = false;
        }
      };
      this._onVisChange = () => {
        if (document.hidden) pauseMainAudio();
        else resumeMainAudio();
      };
      this._onPageHide = () => pauseMainAudio();
      this._onFocus = () => resumeMainAudio();
      document.addEventListener("visibilitychange", this._onVisChange);
      window.addEventListener("pagehide", this._onPageHide);
      window.addEventListener("beforeunload", this._onPageHide);
      window.addEventListener("focus", this._onFocus);
    }

    getCurtainVariant(t) {
      const motif = String(t.motif || "").toLowerCase();
      const layout = String(t.layoutStyle || "").toLowerCase();
      const particle = String(t.particleEffect || "").toLowerCase();
      if (t.isLight || motif.includes("botanical") || motif.includes("floral") || particle.includes("petal") || particle.includes("cherry") || layout === "floral-story" || layout === "envelope-poster") {
        return { style: "silk-organza", emblem: "🌸", label: "Silk Organza Drape", cta: "Open Silk Curtain" };
      }
      if (motif.includes("temple") || motif.includes("mandala") || motif.includes("jaipur") || motif.includes("heritage") || layout === "patrika-scroll" || layout === "gatefold-reveal" || layout === "timeline-vertical") {
        return { style: "banarasi-brocade", emblem: "🪔", label: "Royal Zari Curtain", cta: "Part Royal Curtain" };
      }
      if (particle.includes("star") || particle.includes("firefly") || particle.includes("snow") || motif.includes("celestial") || layout === "neon-nightlife" || layout === "countdown-hero" || layout === "filmstrip-cinema") {
        return { style: "starry-velvet", emblem: "✨", label: "Starlit Velvet Curtain", cta: "Open Velvet Curtain" };
      }
      if (motif.includes("minimal") || motif.includes("editorial") || layout === "editorial-scroll" || layout === "minimal-grid" || layout === "split-magazine" || layout === "newspaper-gazette" || layout === "accordion-cards") {
        return { style: "linen-editorial", emblem: "❖", label: "Tailored Linen Drape", cta: "Open Linen Curtain" };
      }
      if (motif.includes("deco") || motif.includes("geometric") || layout === "boarding-pass" || layout === "passport-book" || layout === "polaroid-scrapbook" || layout === "carousel-deck" || layout === "vip-tabbed") {
        return { style: "artdeco-velvet", emblem: "🏛️", label: "Grand Velvet Curtain", cta: "Open Grand Curtain" };
      }
      return { style: "velvet-palace", emblem: "👑", label: "Palace Velvet Curtain", cta: "Tap to Open Curtain" };
    }

    mountCurtainOverlay(shell, c, t) {
      const variant = this.getCurtainVariant(t);
      const isLight = Boolean(t.isLight);
      const mainColor = t.bgSurface || t.bgSecondary || t.bgPrimary || "#2A0610";
      const darkColor = t.bgOuter || t.bgPrimary || "#140206";
      const trimColor = t.accent || "#D4AF37";
      const trimBright = t.accentBright || t.accent || "#FFDF9E";
      const textColor = isLight ? (t.textPrimary || "#2D1E18") : (t.textPrimary || "#FAF3E3");
      const coupleNames = `${esc(c.brideName || "Bride")} & ${esc(c.groomName || "Groom")}`;
      const inviteLabel = esc(c.envelopeTitle || "Wedding Invitation");

      const curtain = document.createElement("div");
      curtain.className = "inv-curtain-overlay";
      curtain.dataset.curtainStyle = variant.style;
      curtain.setAttribute("role", "button");
      curtain.setAttribute("tabindex", "0");
      curtain.setAttribute("aria-label", `Tap to open curtain for ${c.brideName || ""} and ${c.groomName || ""}`);
      curtain.style.setProperty("--curtain-main", mainColor);
      curtain.style.setProperty("--curtain-dark", darkColor);
      curtain.style.setProperty("--curtain-trim", trimColor);
      curtain.style.setProperty("--curtain-trim-bright", trimBright);

      curtain.innerHTML = `
        <div class="inv-curtain-valance"></div>
        <div class="inv-curtain-panel left"></div>
        <div class="inv-curtain-panel right"></div>
        <div class="inv-curtain-clasp" style="color:${textColor};">
          <div style="font-size:24px;line-height:1;margin-bottom:6px;">${variant.emblem}</div>
          <p style="font-size:9px;letter-spacing:0.26em;text-transform:uppercase;color:${trimBright};margin:0 0 6px;font-weight:700;">${inviteLabel}</p>
          <h2 class="inv-heading" style="font-size:24px;line-height:1.15;margin:0;color:${textColor};">${coupleNames}</h2>
          <div class="inv-curtain-cta">
            <span class="inv-curtain-arrow-l">‹</span>
            <span>${variant.cta}</span>
            <span class="inv-curtain-arrow-r">›</span>
          </div>
          <p style="font-size:10px;margin:8px 0 0;opacity:0.82;letter-spacing:0.04em;">🎵 Tap anywhere to open &amp; start music</p>
        </div>
      `;

      let opened = false;
      const openCurtain = (e) => {
        if (opened) return;
        opened = true;
        if (e) e.stopPropagation();
        this._userPaused = false;
        this.tryPlayAudio();
        curtain.classList.add("is-opening");
        setTimeout(() => curtain.remove(), 1350);
      };

      curtain.addEventListener("click", openCurtain);
      curtain.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") openCurtain(e);
      });

      shell.appendChild(curtain);
    }

    renderPagedLayout(shell, layoutStyle, screens, c, t) {
      const isVip = layoutStyle === "vip-tabbed";
      const isFloral = layoutStyle === "floral-story";

      // Top Header
      const header = document.createElement("header");
      header.className = "relative z-30 flex items-center gap-2 px-4 pt-3.5 pb-2";
      if (isFloral) {
        header.innerHTML = `
          <div class="flex-1 flex items-center gap-1 overflow-x-auto thin-scroll" data-role="step-bars">
            ${screens
              .map(
                (sc, idx) => `
              <button type="button" data-goto="${idx}"
                class="px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer transition"
                style="background:${idx === this.currentStep ? "var(--inv-accent)" : "color-mix(in srgb, var(--inv-text) 10%, transparent)"}; color:${idx === this.currentStep ? "var(--inv-btn-text)" : "var(--inv-text)"};">
                ${esc(sc.label)}
              </button>`
              )
              .join("")}
          </div>
          ${
            c.audioSrc
              ? `<button type="button" data-role="audio-btn" class="inv-glass-pill px-2.5 py-1 rounded-full border text-[10px] font-semibold flex items-center gap-1 cursor-pointer"><span data-role="audio-icon">🔇</span></button>`
              : ""
          }
        `;
      } else {
        header.innerHTML = `
          <div class="flex-1 flex items-center gap-1" data-role="step-bars">
            ${screens
              .map(
                (sc, idx) => `
              <button type="button" data-goto="${idx}" title="${esc(sc.label)}"
                class="h-1.5 flex-1 rounded-full transition-all duration-300 cursor-pointer"
                style="background:${idx === this.currentStep ? "var(--inv-accent)" : "color-mix(in srgb, var(--inv-text) 20%, transparent)"};"></button>
            `
              )
              .join("")}
          </div>
          <span class="text-[10px] font-semibold tracking-wider opacity-80 whitespace-nowrap" data-role="step-counter">${this.currentStep + 1}/${screens.length}</span>
          ${
            c.audioSrc
              ? `<button type="button" data-role="audio-btn" class="inv-glass-pill px-2.5 py-1 rounded-full border text-[10px] font-semibold flex items-center gap-1 cursor-pointer">
                  <span data-role="audio-icon">🔇</span><span>Music</span>
                </button>`
              : ""
          }
        `;
      }
      shell.appendChild(header);

      const isSidebar = layoutStyle === "sidebar-nav";
      if (isSidebar) {
        const bodyRow = document.createElement("div");
        bodyRow.className = "relative flex-1 min-h-0 z-10 flex";
        const rail = document.createElement("aside");
        rail.className = "w-14 border-r flex flex-col items-center py-3 gap-2 z-20";
        rail.style.borderColor = "var(--inv-border)";
        const icons = { envelope: "✉️", cinema: "🎬", couple: "💑", venue: "📍", events: "📅", gallery: "🖼️", rsvp: "✅" };
        rail.innerHTML = screens
          .map(
            (sc, idx) => `
          <button type="button" data-goto="${idx}" title="${esc(sc.label)}"
            class="w-10 h-10 rounded-xl flex items-center justify-center text-sm cursor-pointer transition"
            style="background:${idx === this.currentStep ? "var(--inv-accent)" : "color-mix(in srgb, var(--inv-text) 8%, transparent)"}; color:${idx === this.currentStep ? "var(--inv-btn-text)" : "var(--inv-text)"};">
            ${icons[sc.id] || "•"}
          </button>`
          )
          .join("");
        bodyRow.appendChild(rail);
        const stage = document.createElement("div");
        stage.className = "relative flex-1 min-h-0";
        screens.forEach((sc, idx) => {
          const sec = document.createElement("section");
          sec.className = `inv-screen thin-scroll ${idx === this.currentStep ? "active" : ""}`;
          sec.dataset.step = String(idx);
          sec.innerHTML = this.renderScreenHtml(sc.id, c, t);
          stage.appendChild(sec);
        });
        bodyRow.appendChild(stage);
        shell.appendChild(bodyRow);
        return;
      }

      // Screen Stage
      const stage = document.createElement("div");
      stage.className = "relative flex-1 min-h-0 z-10";
      screens.forEach((sc, idx) => {
        const sec = document.createElement("section");
        sec.className = `inv-screen thin-scroll ${idx === this.currentStep ? "active" : ""}`;
        sec.dataset.step = String(idx);
        sec.innerHTML = this.renderScreenHtml(sc.id, c, t);
        stage.appendChild(sec);
      });
      shell.appendChild(stage);

      // Footer
      const footer = document.createElement("footer");
      footer.className = "relative z-30 flex items-center justify-between gap-2 px-4 py-2.5 border-t";
      footer.style.borderColor = "var(--inv-border)";
      if (isVip) {
        const icons = { envelope: "💎", cinema: "🎬", couple: "💑", venue: "📍", events: "🥂", gallery: "📸", rsvp: "✉️" };
        footer.innerHTML = `
          <div class="w-full flex items-center justify-around">
            ${screens
              .map(
                (sc, idx) => `
              <button type="button" data-goto="${idx}" class="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg cursor-pointer transition ${idx === this.currentStep ? "opacity-100 scale-105" : "opacity-55"}">
                <span class="text-sm">${icons[sc.id] || "✦"}</span>
                <span class="text-[9px] font-bold uppercase tracking-wider">${esc(sc.label)}</span>
              </button>`
              )
              .join("")}
          </div>
        `;
      } else {
        footer.innerHTML = `
          <button type="button" data-role="prev-btn" class="inv-btn-outline px-3.5 py-1.5 text-xs font-semibold cursor-pointer">← Prev</button>
          <span class="text-[11px] font-medium opacity-75 truncate">${esc(c.monogram || "")} • ${esc(screens[this.currentStep].label)}</span>
          <button type="button" data-role="next-btn" class="inv-btn-primary px-4 py-1.5 text-xs cursor-pointer">Next →</button>
        `;
      }
      shell.appendChild(footer);
    }

    renderContinuousLayout(shell, layoutStyle, c, t) {
      const isPatrika = layoutStyle === "patrika-scroll";
      const headerLabel = {
        "patrika-scroll": "SHUBHA VIVAHA",
        "boarding-pass": "FIRST CLASS PASS",
        "polaroid-scrapbook": "OUR SCRAPBOOK",
        "split-magazine": "COVER STORY",
        "neon-nightlife": "VIP AFTERPARTY",
        "countdown-hero": "COUNTDOWN",
        "timeline-vertical": "TIMELINE",
        "split-arch": "ROYAL ARCH",
        "minimal-grid": "BENTO SUITE",
        "gatefold-reveal": "GATEFOLD",
        "accordion-cards": "ACCORDION",
        "envelope-poster": "ROYAL POSTER",
        "carousel-deck": "SWIPE DECK",
        "newspaper-gazette": "THE GAZETTE",
        "passport-book": "PASSPORT",
        "filmstrip-cinema": "FILMSTRIP",
      }[layoutStyle] || "THE WEDDING EDITION";

      const header = document.createElement("header");
      header.className = "relative z-30 flex items-center justify-between px-4 py-3 border-b";
      header.style.borderColor = "var(--inv-border)";
      header.innerHTML = `
        <span class="inv-heading text-xs font-bold tracking-[0.2em] uppercase" style="color:var(--inv-accent);">${esc(c.monogram || "")} • ${headerLabel}</span>
        ${
          c.audioSrc
            ? `<button type="button" data-role="audio-btn" class="inv-glass-pill px-2.5 py-1 rounded-full border text-[10px] font-semibold flex items-center gap-1 cursor-pointer">
                <span data-role="audio-icon">🔇</span><span>Music</span>
              </button>`
            : ""
        }
      `;
      shell.appendChild(header);

      const scroller = document.createElement("div");
      scroller.className = "relative z-10 flex-1 overflow-y-auto thin-scroll p-4 space-y-6";
      const s = this.project.sections || {};

      if (layoutStyle === "boarding-pass") {
        scroller.innerHTML = `
          <div class="inv-card overflow-hidden border-2" style="border-color:var(--inv-accent);">
            <div class="px-4 py-2.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest" style="background:var(--inv-accent); color:var(--inv-btn-text);">
              <span>✈ WEDDING BOARDING PASS</span>
              <span>FIRST CLASS</span>
            </div>
            <div class="p-4 space-y-3">
              <div class="flex items-center justify-between text-center">
                <div>
                  <p class="text-[9px] uppercase opacity-65">FROM</p>
                  <p class="inv-heading text-xl font-bold">SINGLE</p>
                </div>
                <div class="flex-1 px-3 flex items-center gap-1 opacity-75">
                  <div class="h-px flex-1 border-b border-dashed" style="border-color:var(--inv-accent);"></div>
                  <span class="text-sm">✈</span>
                  <div class="h-px flex-1 border-b border-dashed" style="border-color:var(--inv-accent);"></div>
                </div>
                <div>
                  <p class="text-[9px] uppercase opacity-65">DESTINATION</p>
                  <p class="inv-heading text-xl font-bold inv-foil">${esc((c.city || "FOREVER").toUpperCase())}</p>
                </div>
              </div>
              <div class="border-t border-dashed pt-3 grid grid-cols-2 gap-2 text-xs" style="border-color:var(--inv-border);">
                <div><span class="text-[9px] uppercase opacity-60 block">PASSENGERS</span><strong>${esc(c.brideName)} &amp; ${esc(c.groomName)}</strong></div>
                <div><span class="text-[9px] uppercase opacity-60 block">DEPARTURE</span><strong>${esc(c.displayDate)}</strong></div>
                <div class="col-span-2"><span class="text-[9px] uppercase opacity-60 block">GATE / VENUE</span><strong>${esc(c.primaryVenue)}</strong></div>
              </div>
            </div>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "polaroid-scrapbook") {
        scroller.innerHTML = `
          <div class="text-center space-y-1 pt-1">
            <span class="inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest inv-glass-pill border">📸 Love Scrapbook</span>
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-80">${esc(c.displayDate)} • ${esc(c.city)}</p>
          </div>
          <div class="grid grid-cols-2 gap-3 px-1">
            <div class="bg-white text-stone-900 p-2 pb-4 rounded shadow-lg -rotate-2">
              <img src="${esc(c.bridePhoto)}" class="w-full h-36 object-cover rounded-sm">
              <p class="text-center font-bold text-xs mt-2">${esc(c.brideName)}</p>
              <p class="text-center text-[9px] text-stone-500 truncate">${esc(c.brideParents)}</p>
            </div>
            <div class="bg-white text-stone-900 p-2 pb-4 rounded shadow-lg rotate-2 mt-3">
              <img src="${esc(c.groomPhoto)}" class="w-full h-36 object-cover rounded-sm">
              <p class="text-center font-bold text-xs mt-2">${esc(c.groomName)}</p>
              <p class="text-center text-[9px] text-stone-500 truncate">${esc(c.groomParents)}</p>
            </div>
          </div>
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "split-magazine") {
        const heroImg = c.couplePhoto || (c.gallery && c.gallery[0] && c.gallery[0].url) || c.bridePhoto;
        scroller.innerHTML = `
          <div class="relative rounded-2xl overflow-hidden h-64 border" style="border-color:var(--inv-border);">
            <img src="${esc(heroImg)}" class="w-full h-full object-cover">
            <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex flex-col justify-end p-4 text-white">
              <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent-bright);">${esc(c.envelopeHeading || "SAVE THE DATE")}</span>
              <h1 class="inv-heading text-2xl font-bold mt-0.5">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
              <p class="text-xs opacity-90">${esc(c.displayDate)} • ${esc(c.city)}</p>
            </div>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "neon-nightlife") {
        scroller.innerHTML = `
          <div class="p-5 rounded-2xl border-2 text-center space-y-2" style="border-color:var(--inv-accent); box-shadow:0 0 28px color-mix(in srgb, var(--inv-accent) 35%, transparent); background:color-mix(in srgb, var(--inv-surface) 85%, transparent);">
            <span class="px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-[0.25em]" style="background:var(--inv-accent); color:var(--inv-btn-text);">🥂 SANGEET &amp; COCKTAIL</span>
            <h1 class="inv-heading text-3xl font-extrabold inv-foil pt-1">${esc(c.brideName)} × ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-85">${esc(c.displayDate)} • ${esc(c.muhuratTime)}</p>
            <p class="text-[11px] font-semibold" style="color:var(--inv-accent-bright);">📍 ${esc(c.primaryVenue)}</p>
          </div>
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "countdown-hero") {
        scroller.innerHTML = `
          <div class="inv-card p-5 text-center space-y-2">
            <p class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">Counting Down To Forever</p>
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-80">${esc(c.displayDate)} • ${esc(c.city)}</p>
          </div>
          ${this.htmlVenueCountdown(c)}
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "timeline-vertical") {
        const events = c.events || [];
        scroller.innerHTML = `
          <div class="text-center space-y-1">
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-80">${esc(c.displayDate)} • ${esc(c.city)}</p>
          </div>
          <div class="relative pl-6 space-y-4 border-l-2 ml-3" style="border-color:var(--inv-accent);">
            ${events
              .map(
                (ev) => `
              <div class="relative inv-card p-3">
                <span class="absolute -left-[31px] top-4 w-3.5 h-3.5 rounded-full border-2" style="background:var(--inv-bg); border-color:var(--inv-accent);"></span>
                <p class="text-[10px] font-bold uppercase tracking-wider" style="color:var(--inv-accent);">${esc(ev.dateTime)}</p>
                <h3 class="inv-heading text-sm font-bold mt-0.5">${esc(ev.icon || "✦")} ${esc(ev.title)}</h3>
                <p class="text-xs opacity-80 mt-0.5">📍 ${esc(ev.venue)}</p>
              </div>`
              )
              .join("")}
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "split-arch") {
        scroller.innerHTML = `
          <div class="text-center space-y-1">
            <p class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">${esc(c.envelopeHeading || "The Royal Union")}</p>
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="inv-card p-2.5 text-center space-y-1.5">
              <div class="w-full h-36 rounded-t-full rounded-b-lg p-1" style="background:linear-gradient(180deg, var(--inv-accent-bright), var(--inv-accent));">
                <img src="${esc(c.bridePhoto)}" class="w-full h-full object-cover rounded-t-full rounded-b-md">
              </div>
              <h3 class="inv-heading text-sm font-bold">${esc(c.brideName)}</h3>
              <p class="text-[9px] opacity-75 line-clamp-2">${esc(c.brideParents)}</p>
            </div>
            <div class="inv-card p-2.5 text-center space-y-1.5">
              <div class="w-full h-36 rounded-t-full rounded-b-lg p-1" style="background:linear-gradient(180deg, var(--inv-accent-bright), var(--inv-accent));">
                <img src="${esc(c.groomPhoto)}" class="w-full h-full object-cover rounded-t-full rounded-b-md">
              </div>
              <h3 class="inv-heading text-sm font-bold">${esc(c.groomName)}</h3>
              <p class="text-[9px] opacity-75 line-clamp-2">${esc(c.groomParents)}</p>
            </div>
          </div>
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "minimal-grid") {
        scroller.innerHTML = `
          <div class="grid grid-cols-2 gap-2.5">
            <div class="col-span-2 inv-card p-4 text-center">
              <span class="text-[10px] uppercase tracking-widest font-bold" style="color:var(--inv-accent);">${esc(c.monogram)}</span>
              <h1 class="inv-heading text-2xl font-bold inv-foil mt-0.5">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            </div>
            <div class="inv-card p-3 text-center">
              <p class="text-[9px] uppercase opacity-65">DATE</p>
              <p class="text-xs font-bold mt-1">${esc(c.displayDate)}</p>
            </div>
            <div class="inv-card p-3 text-center">
              <p class="text-[9px] uppercase opacity-65">CITY</p>
              <p class="text-xs font-bold mt-1">${esc(c.city)}</p>
            </div>
            <div class="col-span-2 inv-card p-3 text-center">
              <p class="text-[9px] uppercase opacity-65">VENUE</p>
              <p class="text-xs font-bold mt-0.5">${esc(c.primaryVenue)}</p>
            </div>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "gatefold-reveal") {
        scroller.innerHTML = `
          <div class="grid grid-cols-2 gap-1 border-2 rounded-2xl p-2" style="border-color:var(--inv-accent); background:color-mix(in srgb, var(--inv-surface) 70%, transparent);">
            <div class="p-3 border-r text-center flex flex-col justify-center" style="border-color:var(--inv-border);">
              <p class="text-[9px] uppercase tracking-widest opacity-70">BRIDE</p>
              <h2 class="inv-heading text-lg font-bold inv-foil mt-1">${esc(c.brideName)}</h2>
              <p class="text-[10px] opacity-75 mt-1">${esc(c.brideParents)}</p>
            </div>
            <div class="p-3 text-center flex flex-col justify-center">
              <p class="text-[9px] uppercase tracking-widest opacity-70">GROOM</p>
              <h2 class="inv-heading text-lg font-bold inv-foil mt-1">${esc(c.groomName)}</h2>
              <p class="text-[10px] opacity-75 mt-1">${esc(c.groomParents)}</p>
            </div>
            <div class="col-span-2 border-t pt-2.5 mt-1 text-center" style="border-color:var(--inv-border);">
              <p class="text-xs font-bold" style="color:var(--inv-accent-bright);">${esc(c.displayDate)} • ${esc(c.city)}</p>
              <p class="text-[11px] opacity-80">${esc(c.primaryVenue)}</p>
            </div>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "accordion-cards") {
        scroller.innerHTML = `
          <div class="text-center space-y-1">
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-80">${esc(c.displayDate)} • ${esc(c.city)}</p>
          </div>
          <details open class="inv-card p-3">
            <summary class="inv-heading text-sm font-bold cursor-pointer" style="color:var(--inv-accent);">💑 The Couple</summary>
            <div class="mt-3">${this.htmlCouple(c)}</div>
          </details>
          <details class="inv-card p-3">
            <summary class="inv-heading text-sm font-bold cursor-pointer" style="color:var(--inv-accent);">📍 Date &amp; Venue</summary>
            <div class="mt-3">${this.htmlVenueCountdown(c)}</div>
          </details>
          <details class="inv-card p-3">
            <summary class="inv-heading text-sm font-bold cursor-pointer" style="color:var(--inv-accent);">📅 Wedding Events (${(c.events || []).length})</summary>
            <div class="mt-3">${this.htmlEvents(c)}</div>
          </details>
          <details class="inv-card p-3">
            <summary class="inv-heading text-sm font-bold cursor-pointer" style="color:var(--inv-accent);">📸 Photo Gallery</summary>
            <div class="mt-3">${this.htmlGallery(c)}</div>
          </details>
          <details class="inv-card p-3">
            <summary class="inv-heading text-sm font-bold cursor-pointer" style="color:var(--inv-accent);">✉️ RSVP &amp; Blessings</summary>
            <div class="mt-3">${this.htmlRsvp(c)}</div>
          </details>
        `;
      } else if (layoutStyle === "envelope-poster") {
        scroller.innerHTML = `
          <div class="inv-ornament-frame p-6 text-center space-y-4" style="background:color-mix(in srgb, var(--inv-surface) 80%, transparent);">
            <p class="text-[10px] uppercase tracking-[0.35em] font-bold" style="color:var(--inv-accent);">${esc(c.envelopeHeading || "ROYAL INVITATION")}</p>
            <div class="w-16 h-16 mx-auto rounded-full border-2 flex items-center justify-center inv-heading text-lg font-bold" style="border-color:var(--inv-accent); color:var(--inv-accent-bright);">${esc(c.monogram)}</div>
            <h1 class="inv-heading text-3xl font-bold inv-foil leading-tight">${esc(c.brideName)}<br><span class="text-base opacity-75">&amp;</span><br>${esc(c.groomName)}</h1>
            <p class="text-xs italic opacity-85">${esc(c.tagline)}</p>
            <div class="border-y py-3 space-y-1" style="border-color:var(--inv-border);">
              <p class="text-xs font-bold" style="color:var(--inv-accent-bright);">${esc(c.displayDate)}</p>
              <p class="text-[11px] opacity-85">${esc(c.muhuratTime)}</p>
              <p class="text-xs font-semibold">${esc(c.primaryVenue)}</p>
            </div>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "carousel-deck") {
        const events = c.events || [];
        scroller.innerHTML = `
          <div class="text-center space-y-1">
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-75">← Swipe cards horizontally →</p>
          </div>
          <div class="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 thin-scroll">
            ${events
              .map(
                (ev) => `
              <div class="min-w-[260px] snap-center inv-card p-4 space-y-2 flex-shrink-0">
                <div class="flex items-center justify-between">
                  <span class="text-2xl">${esc(ev.icon || "✨")}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold inv-glass-pill border">${esc(ev.day)}</span>
                </div>
                <h3 class="inv-heading text-base font-bold" style="color:var(--inv-accent-bright);">${esc(ev.title)}</h3>
                <p class="text-xs opacity-85">${esc(ev.dateTime)}</p>
                <p class="text-xs opacity-90">📍 ${esc(ev.venue)}</p>
                <p class="text-[10px] opacity-75">👗 ${esc(ev.dressCode || "")}</p>
              </div>`
              )
              .join("")}
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "newspaper-gazette") {
        scroller.innerHTML = `
          <div class="border-y-2 py-3 text-center space-y-1" style="border-color:var(--inv-accent);">
            <p class="text-[9px] uppercase tracking-[0.3em] font-bold opacity-75">SPECIAL WEDDING EDITION • ${esc(c.city || "").toUpperCase()}</p>
            <h1 class="inv-heading text-3xl font-extrabold tracking-tight">THE WEDDING GAZETTE</h1>
            <div class="flex justify-between text-[9px] uppercase tracking-wider border-t pt-1 opacity-75" style="border-color:var(--inv-border);">
              <span>VOL. 01</span><span>${esc(c.displayDate)}</span><span>PRICELESS</span>
            </div>
          </div>
          <div class="inv-card p-4 space-y-2 text-center">
            <h2 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} WEDS ${esc(c.groomName)}</h2>
            <p class="text-xs leading-relaxed opacity-85">${esc(c.tagline)}</p>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "passport-book") {
        scroller.innerHTML = `
          <div class="inv-card p-5 border-2 text-center space-y-3" style="border-color:var(--inv-accent);">
            <p class="text-[10px] uppercase tracking-[0.35em] font-bold" style="color:var(--inv-accent);">PASSPORT TO FOREVER</p>
            <div class="w-20 h-20 mx-auto rounded-full border-2 border-dashed flex items-center justify-center inv-heading text-xl font-bold" style="border-color:var(--inv-accent);">
              ${esc(c.monogram)}
            </div>
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-80">DESTINATION: ${esc((c.city || "").toUpperCase())}</p>
            <span class="inline-block px-3 py-1 rounded border text-[10px] font-bold uppercase tracking-widest -rotate-3" style="border-color:var(--inv-accent); color:var(--inv-accent);">✓ VISA APPROVED • ${esc(c.displayDate)}</span>
          </div>
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (layoutStyle === "filmstrip-cinema") {
        const gallery = c.gallery || [];
        scroller.innerHTML = `
          <div class="text-center space-y-1">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">🎬 NOW SHOWING</span>
            <h1 class="inv-heading text-2xl font-bold inv-foil">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h1>
            <p class="text-xs opacity-80">${esc(c.displayDate)} • ${esc(c.primaryVenue)}</p>
          </div>
          <div class="border-y-4 border-dashed py-3 space-y-2.5" style="border-color:var(--inv-accent);">
            ${gallery
              .map(
                (g) => `
              <div class="inv-card overflow-hidden">
                <img src="${esc(g.url)}" class="w-full h-36 object-cover">
                <div class="p-2 flex justify-between text-[11px]">
                  <strong>${esc(g.caption)}</strong><span class="opacity-70">${esc(g.location)}</span>
                </div>
              </div>`
              )
              .join("")}
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else if (isPatrika) {
        scroller.innerHTML = `
          <div class="inv-ornament-frame p-5 text-center space-y-3" style="background:color-mix(in srgb, var(--inv-surface) 75%, transparent);">
            <p class="text-sm font-semibold" style="color:var(--inv-accent-bright); font-family:'Noto Serif Devanagari', serif;">${esc(c.sanskritInvocation || "॥ श्री गणेशाय नमः ॥")}</p>
            <p class="text-[10px] uppercase tracking-[0.25em] opacity-75">${esc(c.envelopeHeading || "Shubh Vivah Patrika")}</p>
            <h1 class="inv-heading text-3xl font-bold inv-foil">${esc(c.brideName)}<br><span class="text-base opacity-80">&amp;</span><br>${esc(c.groomName)}</h1>
            <p class="text-xs opacity-85 leading-relaxed">${esc(c.tagline)}</p>
            <div class="border-y py-3 my-2 space-y-1" style="border-color:var(--inv-border);">
              <p class="text-xs font-bold" style="color:var(--inv-accent-bright);">${esc(c.displayDate)}</p>
              <p class="text-[11px] opacity-85">${esc(c.muhuratTime)}</p>
              <p class="text-xs font-semibold mt-1">${esc(c.primaryVenue)}</p>
              <p class="text-[11px] opacity-75">${esc(c.primaryAddress)}</p>
            </div>
          </div>
          ${s.couple !== false ? this.htmlCouple(c) : ""}
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      } else {
        // Editorial Magazine Scroll
        scroller.innerHTML = `
          <div class="py-4 border-b text-center space-y-3" style="border-color:var(--inv-border);">
            <p class="text-[10px] uppercase tracking-[0.35em] font-bold opacity-70">${esc(c.envelopeHeading || "THE WEDDING ISSUE")}</p>
            <h1 class="inv-heading text-4xl font-bold leading-none tracking-tight">${esc(c.brideName)}<br><span class="italic font-normal text-2xl opacity-75">&amp;</span><br>${esc(c.groomName)}</h1>
            <p class="text-xs uppercase tracking-[0.2em] font-semibold" style="color:var(--inv-accent);">${esc(c.displayDate)} • ${esc(c.city)}</p>
            <p class="text-xs opacity-75 max-w-xs mx-auto leading-relaxed">${esc(c.tagline)}</p>
          </div>
          ${
            s.couple !== false
              ? `<div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1.5">
                    <img src="${esc(c.bridePhoto)}" class="w-full h-44 object-cover border" style="border-color:var(--inv-border);">
                    <h3 class="inv-heading text-base font-bold">${esc(c.brideName)}</h3>
                    <p class="text-[10px] opacity-75 leading-snug">${esc(c.brideParents)}</p>
                  </div>
                  <div class="space-y-1.5">
                    <img src="${esc(c.groomPhoto)}" class="w-full h-44 object-cover border" style="border-color:var(--inv-border);">
                    <h3 class="inv-heading text-base font-bold">${esc(c.groomName)}</h3>
                    <p class="text-[10px] opacity-75 leading-snug">${esc(c.groomParents)}</p>
                  </div>
                </div>`
              : ""
          }
          ${s.countdownVenue !== false ? this.htmlVenueCountdown(c) : ""}
          ${s.events !== false ? this.htmlEvents(c) : ""}
          ${s.gallery !== false ? this.htmlGallery(c) : ""}
          ${s.rsvp !== false ? this.htmlRsvp(c) : ""}
        `;
      }
      shell.appendChild(scroller);
    }

    renderScreenHtml(screenId, c, t) {
      switch (screenId) {
        case "envelope":
          return this.htmlEnvelope(c, t);
        case "cinema":
          return this.htmlCinemaScratch(c);
        case "couple":
          return this.htmlCouple(c);
        case "venue":
          return this.htmlVenueCountdown(c);
        case "events":
          return this.htmlEvents(c);
        case "gallery":
          return this.htmlGallery(c);
        case "rsvp":
          return this.htmlRsvp(c);
        default:
          return "";
      }
    }

    htmlEnvelope(c, t) {
      const style = t.envelopeStyle || "wax-seal";
      let sealBadge = "";
      if (style === "ribbon") {
        sealBadge = `
          <div class="w-full py-2.5 my-3 border-y flex items-center justify-center gap-2" style="border-color:var(--inv-accent);">
            <span class="text-xs uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">✦ Open Invitation ✦</span>
          </div>`;
      } else if (style === "gatefold") {
        sealBadge = `
          <div class="w-24 h-24 mx-auto my-3 rounded-xl rotate-45 flex items-center justify-center wax-seal-pulse border-2"
               style="background:linear-gradient(135deg, var(--inv-accent), var(--inv-accent-bright)); border-color:var(--inv-text); color:var(--inv-btn-text);">
            <span class="-rotate-45 inv-heading text-lg font-extrabold">${esc(c.monogram || "W")}</span>
          </div>`;
      } else if (style === "floral-arch") {
        sealBadge = `
          <div class="w-28 h-28 mx-auto my-3 rounded-full flex flex-col items-center justify-center wax-seal-pulse border-2"
               style="background:color-mix(in srgb, var(--inv-accent) 18%, var(--inv-surface)); border-color:var(--inv-accent);">
            <span class="text-xl">🌸</span>
            <span class="inv-heading text-base font-bold mt-0.5" style="color:var(--inv-accent);">${esc(c.monogram || "W")}</span>
          </div>`;
      } else if (style === "monogram-crest") {
        sealBadge = `
          <div class="w-28 h-28 mx-auto my-2 rounded-full flex flex-col items-center justify-center border-2"
               style="border-color:var(--inv-accent); box-shadow:0 0 0 4px var(--inv-bg), 0 0 0 5px var(--inv-accent);">
            <span class="inv-heading text-2xl font-bold inv-foil">${esc(c.monogram || "W")}</span>
          </div>`;
      } else if (style === "minimal-line") {
        sealBadge = `
          <div class="px-6 py-2.5 my-3 border text-xs uppercase tracking-[0.28em] font-semibold" style="border-color:var(--inv-accent); color:var(--inv-accent);">
            Open Invite →
          </div>`;
      } else if (style === "ticket-stub") {
        sealBadge = `
          <div class="w-full py-2.5 my-2 border-y border-dashed flex items-center justify-between px-4 text-xs font-bold uppercase tracking-widest" style="border-color:var(--inv-accent); color:var(--inv-accent);">
            <span>✈ ADMIT ONE</span><span>OPEN →</span>
          </div>`;
      } else if (style === "none") {
        sealBadge = `
          <div class="inv-btn-primary px-6 py-2.5 my-2 text-xs uppercase tracking-widest">
            View Invitation →
          </div>`;
      } else {
        sealBadge = `
          <div class="w-28 h-28 mx-auto my-2 rounded-full flex flex-col items-center justify-center wax-seal-pulse border-4 shadow-xl relative"
               style="background:linear-gradient(135deg, #FFF0B3 0%, var(--inv-accent) 55%, #8C6414 100%); border-color:#FFF3C4; color:var(--inv-btn-text);">
            <div class="absolute inset-1.5 rounded-full border border-black/25 pointer-events-none"></div>
            <span class="inv-heading text-2xl font-extrabold tracking-tight leading-none">${esc(c.monogram || "I & S")}</span>
            <span class="text-[8px] uppercase tracking-[0.2em] font-bold mt-1 opacity-85">Royal Seal</span>
          </div>`;
      }

      return `
        <div class="my-auto flex flex-col items-center justify-center text-center py-1">
          ${
            c.sanskritInvocation
              ? `<div class="mb-2">
                  <p class="text-sm tracking-widest font-semibold" style="color:var(--inv-accent-bright); font-family:'Noto Serif Devanagari', serif;">${esc(c.sanskritInvocation)}</p>
                  <p class="text-[9px] uppercase tracking-[0.26em] opacity-70 mt-0.5">Royal Wedding Invitation</p>
                </div>`
              : ""
          }
          <div class="inv-ornament-frame relative w-full p-5 flex flex-col items-center justify-between gap-3" style="background:color-mix(in srgb, var(--inv-surface) 78%, transparent);">
            <div class="absolute inset-2 rounded-2xl border pointer-events-none" style="border-color:color-mix(in srgb, var(--inv-accent) 45%, transparent);"></div>
            <div class="absolute inset-3.5 rounded-xl border border-dashed pointer-events-none" style="border-color:color-mix(in srgb, var(--inv-accent) 25%, transparent);"></div>
            <div class="relative z-10 space-y-1">
              <p class="text-[10px] uppercase tracking-[0.28em] font-bold" style="color:var(--inv-accent);">${esc(c.envelopeHeading || "Shubh Vivaah")}</p>
              <p class="text-xs italic opacity-85">A Sacred Union in ${esc(c.city || "")}</p>
            </div>
            <button type="button" data-role="unseal-btn" class="relative z-10 cursor-pointer bg-transparent border-0 p-1 focus:outline-none">
              ${sealBadge}
            </button>
            <div class="relative z-10 space-y-1.5">
              <h1 class="inv-heading text-2xl font-bold inv-foil leading-tight">${esc(c.brideName)} <span class="text-lg opacity-80">&amp;</span> ${esc(c.groomName)}</h1>
              <p class="text-xs font-medium opacity-85">${esc(c.displayDate)}</p>
              <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] mt-1 inv-glass-pill border" style="border-color:var(--inv-accent-bright); color:var(--inv-accent-bright);">
                <span class="w-1.5 h-1.5 rounded-full animate-ping" style="background:var(--inv-accent-bright);"></span>
                <span>${esc(c.envelopeSub || "Tap Seal to Open & Play Music")}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    htmlCinemaScratch(c) {
      return `
        <div class="flex flex-col h-full gap-2.5">
          <div class="text-center">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">Save The Date</span>
            <h2 class="inv-heading text-lg font-bold inv-foil">Unveil Our Celebration</h2>
          </div>

          <div class="inv-card overflow-hidden relative h-36 flex-shrink-0">
            ${
              c.videoUrl
                ? `<video src="${esc(c.videoUrl)}" class="w-full h-full object-cover" autoplay loop muted playsinline></video>`
                : `<canvas data-role="cinema-canvas" class="w-full h-full block"></canvas>`
            }
          </div>

          <div class="inv-card p-3 flex-1 min-h-[210px] flex flex-col">
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[10px] uppercase tracking-wider font-bold" style="color:var(--inv-accent);">✦ Scratch Foil To Reveal</span>
              <button type="button" data-role="reveal-scratch-btn" class="text-[10px] underline font-semibold cursor-pointer" style="color:var(--inv-accent-bright);">Quick Reveal</button>
            </div>
            <div class="scratch-container flex-1 rounded-xl border flex flex-col items-center justify-center text-center p-4 relative" style="border-color:var(--inv-border); background:color-mix(in srgb, var(--inv-bg) 70%, transparent);">
              <p class="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-75">${esc(c.scratchSubtitle || "Auspicious Muhurat")}</p>
              <h3 class="inv-heading text-xl font-bold inv-foil mt-1">${esc(c.displayDate)}</h3>
              <p class="text-xs font-medium mt-1 opacity-90">${esc(c.muhuratTime)}</p>
              <p class="text-xs italic mt-2 opacity-80">${esc(c.scratchMantra || "")}</p>
              <p class="text-[11px] font-semibold mt-2" style="color:var(--inv-accent);">${esc(c.primaryVenue)}</p>
              <canvas data-role="scratch-canvas" class="absolute inset-0 w-full h-full cursor-crosshair"></canvas>
            </div>
          </div>
        </div>
      `;
    }

    htmlCouple(c) {
      return `
        <div class="flex flex-col gap-3 pb-2">
          <div class="text-center">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">The Happy Couple</span>
            <h2 class="inv-heading text-xl font-bold inv-foil">Bride &amp; Groom</h2>
            <p class="text-[11px] opacity-75">Tap either card to read family blessings</p>
          </div>
          ${
            c.couplePhoto
              ? `<div class="inv-card overflow-hidden relative h-36 flex-shrink-0">
                  <img src="${esc(c.couplePhoto)}" alt="${esc(c.brideName)} &amp; ${esc(c.groomName)}" class="w-full h-full object-cover">
                  <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-2.5">
                    <span class="text-[11px] font-bold text-white tracking-wide">${esc(c.brideName)} &amp; ${esc(c.groomName)} • Together Forever</span>
                  </div>
                </div>`
              : ""
          }
          <div class="grid grid-cols-1 gap-3">
            ${this.htmlPersonCard("Bride", c.brideName, c.brideParents, c.brideBio, c.brideBlessing, c.bridePhoto)}
            ${this.htmlPersonCard("Groom", c.groomName, c.groomParents, c.groomBio, c.groomBlessing, c.groomPhoto)}
          </div>
        </div>
      `;
    }

    htmlPersonCard(role, name, parents, bio, blessing, photo) {
      const isNormal = this.project.theme?.interactionMode === "normal";
      const isArch = ["royal-arch", "temple-gold"].includes(this.project.theme?.motif || "royal-arch");
      const frameCls = isArch
        ? "w-24 h-36 rounded-t-full rounded-b-xl p-1 flex-shrink-0 shadow-lg"
        : "w-24 h-32 rounded-2xl p-0.5 flex-shrink-0 shadow";
      const imgCls = isArch
        ? "w-full h-full object-cover rounded-t-full rounded-b-lg"
        : "w-full h-full object-cover rounded-xl";

      if (isNormal) {
        return `
          <div class="inv-card p-3.5 flex items-start gap-3">
            <div class="${frameCls}" style="background:linear-gradient(180deg, var(--inv-accent-bright), var(--inv-accent));">
              <img src="${esc(photo)}" alt="${esc(name)}" class="${imgCls}" onerror="this.src='https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=60'">
            </div>
            <div class="min-w-0 flex-1 space-y-1">
              <span class="text-[9px] uppercase tracking-[0.2em] font-bold px-2 py-0.5 rounded-full inv-glass-pill border">${esc(role)}</span>
              <h3 class="inv-heading text-lg font-bold inv-foil truncate">${esc(name)}</h3>
              <p class="text-[11px] font-medium opacity-85 leading-snug">${esc(parents)}</p>
              <p class="text-[11px] opacity-70 leading-snug">${esc(bio)}</p>
              <p class="text-[10px] italic pt-1 border-t opacity-85" style="border-color:var(--inv-border); color:var(--inv-accent-bright);">“${esc(blessing)}”</p>
            </div>
          </div>
        `;
      }

      return `
        <div class="flip-card h-44" data-role="flip-card">
          <div class="flip-card-inner">
            <div class="flip-face inv-card p-3 flex items-center gap-3">
              <div class="${frameCls}" style="background:linear-gradient(180deg, var(--inv-accent-bright), var(--inv-accent));">
                <img src="${esc(photo)}" alt="${esc(name)}" class="${imgCls}" onerror="this.src='https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=60'">
              </div>
              <div class="min-w-0 flex-1">
                <span class="text-[9px] uppercase tracking-[0.2em] font-bold px-2 py-0.5 rounded-full inv-glass-pill border">${esc(role)}</span>
                <h3 class="inv-heading text-lg font-bold inv-foil mt-1 truncate">${esc(name)}</h3>
                <p class="text-[11px] font-medium opacity-85 leading-snug mt-0.5">${esc(parents)}</p>
                <p class="text-[11px] opacity-70 leading-snug mt-1 line-clamp-2">${esc(bio)}</p>
                <span class="inline-block text-[10px] font-semibold mt-1.5" style="color:var(--inv-accent);">↻ Tap for blessings</span>
              </div>
            </div>
            <div class="flip-face flip-back inv-card p-4 flex flex-col items-center justify-center text-center">
              <span class="text-[10px] uppercase tracking-[0.2em] font-bold" style="color:var(--inv-accent);">Family Blessings</span>
              <p class="text-xs italic leading-relaxed mt-2 opacity-90">“${esc(blessing)}”</p>
              <span class="text-[10px] mt-3 opacity-65">↻ Tap to flip back</span>
            </div>
          </div>
        </div>
      `;
    }

    htmlVenueCountdown(c) {
      const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.primaryVenue || c.city || "")}`;
      return `
        <div class="flex flex-col gap-3 my-auto py-1">
          <div class="text-center">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">Counting Every Moment</span>
            <h2 class="inv-heading text-xl font-bold inv-foil">The Royal Countdown</h2>
          </div>

          <div class="grid grid-cols-4 gap-2" data-role="countdown-box">
            ${["Days", "Hours", "Mins", "Secs"]
              .map(
                (lbl) => `
              <div class="inv-card py-3 px-1 text-center">
                <div class="inv-heading text-xl font-bold inv-foil" data-cd="${lbl.toLowerCase()}">00</div>
                <div class="text-[9px] uppercase tracking-wider opacity-75 mt-0.5">${lbl}</div>
              </div>`
              )
              .join("")}
          </div>

          <div class="inv-ornament-frame p-5 text-center space-y-2.5" style="background:color-mix(in srgb, var(--inv-surface) 75%, transparent);">
            <span class="text-2xl">🏰</span>
            <p class="text-[10px] uppercase tracking-[0.2em] font-bold" style="color:var(--inv-accent);">Primary Wedding Venue</p>
            <h3 class="inv-heading text-lg font-bold">${esc(c.primaryVenue)}</h3>
            <p class="text-xs opacity-80 leading-relaxed">${esc(c.primaryAddress)}</p>
            <p class="text-xs font-semibold" style="color:var(--inv-accent-bright);">${esc(c.displayDate)} • ${esc(c.muhuratTime)}</p>
            <a href="${mapsLink}" target="_blank" rel="noopener" class="inv-btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs mt-1 no-underline">
              <span>📍 Open in Google Maps</span>
            </a>
          </div>
        </div>
      `;
    }

    htmlEvents(c) {
      const events = c.events || [];
      return `
        <div class="flex flex-col gap-2.5 pb-2">
          <div class="text-center">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">Celebration Itinerary</span>
            <h2 class="inv-heading text-xl font-bold inv-foil">Wedding Events</h2>
          </div>
          <div class="space-y-2.5">
            ${
              events.length
                ? events
                    .map(
                      (ev) => `
              <div class="inv-card p-3.5 space-y-1.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-xl">${esc(ev.icon || "✨")}</span>
                    <div>
                      <h3 class="inv-heading text-sm font-bold" style="color:var(--inv-accent-bright);">${esc(ev.title)}</h3>
                      <p class="text-[11px] opacity-80">${esc(ev.dateTime)}</p>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[9px] font-bold inv-glass-pill border whitespace-nowrap">${esc(ev.day)}</span>
                </div>
                <p class="text-xs font-medium opacity-90">📍 ${esc(ev.venue)}${ev.address ? ` — ${esc(ev.address)}` : ""}</p>
                <div class="flex items-center justify-between pt-1">
                  <span class="text-[10px] opacity-75">👗 ${esc(ev.dressCode || "Festive Attire")}</span>
                  ${
                    ev.mapsUrl
                      ? `<a href="${esc(ev.mapsUrl)}" target="_blank" rel="noopener" class="text-[10px] font-bold underline" style="color:var(--inv-accent);">Directions →</a>`
                      : ""
                  }
                </div>
              </div>`
                    )
                    .join("")
                : `<p class="text-xs text-center opacity-70 py-8">No events added yet.</p>`
            }
          </div>
        </div>
      `;
    }

    htmlGallery(c) {
      let gallery = c.gallery || [];
      if (c.couplePhoto && !gallery.some((g) => g.url === c.couplePhoto)) {
        gallery = [
          { id: "gal-couple-together", url: c.couplePhoto, caption: `${c.brideName || ""} & ${c.groomName || ""}`, location: c.city || "Together Forever", likes: 99 },
          ...gallery,
        ];
      }
      return `
        <div class="flex flex-col gap-2.5 pb-2">
          <div class="text-center">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">Captured Moments</span>
            <h2 class="inv-heading text-xl font-bold inv-foil">Our Gallery</h2>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            ${
              gallery.length
                ? gallery
                    .map(
                      (item, idx) => `
              <div class="inv-card overflow-hidden flex flex-col">
                <div class="relative h-32 overflow-hidden">
                  <img src="${esc(item.url)}" alt="${esc(item.caption)}" class="w-full h-full object-cover transition duration-300 hover:scale-105" onerror="this.src='https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=60'">
                </div>
                <div class="p-2 flex items-center justify-between gap-1">
                  <div class="min-w-0">
                    <p class="text-[11px] font-semibold truncate">${esc(item.caption)}</p>
                    <p class="text-[9px] opacity-65 truncate">${esc(item.location)}</p>
                  </div>
                  <button type="button" data-like-idx="${idx}" class="text-[10px] px-1.5 py-0.5 rounded-full inv-glass-pill border cursor-pointer flex-shrink-0">
                    ❤️ <span>${Number(item.likes || 0)}</span>
                  </button>
                </div>
              </div>`
                    )
                    .join("")
                : `<p class="col-span-2 text-xs text-center opacity-70 py-8">No gallery photos added yet.</p>`
            }
          </div>
        </div>
      `;
    }

    htmlRsvp(c) {
      const slug = this.project?.slug || "ishwar-and-suzi";
      const baseOrigin = window.location.protocol.startsWith("http") && !window.location.hostname.includes("localhost")
        ? window.location.origin + window.location.pathname
        : "https://rakeshbond009.github.io/codepilotx-Rakesh-Verma/";
      const inviteLink = `${baseOrigin}?invite=${encodeURIComponent(slug)}`;
      const baseMsg = c.whatsappTemplate || `You are invited to the wedding of ${c.brideName} & ${c.groomName}!`;
      const fullMsg = baseMsg.includes("http") ? baseMsg : `${baseMsg}\n\n💌 Open your interactive invitation:\n${inviteLink}`;
      const waText = encodeURIComponent(fullMsg);
      return `
        <div class="flex flex-col gap-3 pb-2">
          <div class="text-center">
            <span class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">Kindly Respond</span>
            <h2 class="inv-heading text-xl font-bold inv-foil">RSVP &amp; Blessings</h2>
          </div>

          <form data-role="rsvp-form" class="inv-card p-3.5 space-y-2.5">
            <input type="text" name="guestName" required placeholder="Your Full Name" class="w-full px-3 py-2 rounded-xl text-xs border bg-black/20 focus:outline-none" style="border-color:var(--inv-border); color:var(--inv-text);">
            <div class="grid grid-cols-2 gap-2">
              <select name="attending" class="px-3 py-2 rounded-xl text-xs border bg-black/20 focus:outline-none" style="border-color:var(--inv-border); color:var(--inv-text);">
                <option value="Joyfully Attending">Joyfully Attending</option>
                <option value="Regretfully Unable">Unable to Attend</option>
              </select>
              <input type="number" name="guests" min="1" max="15" value="2" placeholder="Guests" class="px-3 py-2 rounded-xl text-xs border bg-black/20 focus:outline-none" style="border-color:var(--inv-border); color:var(--inv-text);">
            </div>
            <textarea name="blessing" rows="2" placeholder="Leave a warm blessing for the couple..." class="w-full px-3 py-2 rounded-xl text-xs border bg-black/20 focus:outline-none" style="border-color:var(--inv-border); color:var(--inv-text);"></textarea>
            <button type="submit" class="inv-btn-primary w-full py-2.5 text-xs uppercase tracking-wider cursor-pointer">Send RSVP &amp; Blessing</button>
            <div data-role="rsvp-status" class="hidden text-center text-[11px] font-semibold pt-1" style="color:var(--inv-accent-bright);"></div>
          </form>

          <a href="https://wa.me/?text=${waText}" target="_blank" rel="noopener" class="inv-btn-outline w-full py-2.5 text-xs font-semibold text-center no-underline block">
            💬 Share Invitation on WhatsApp
          </a>
        </div>
      `;
    }

    bindEvents() {
      const shell = this.shell;
      shell.querySelectorAll("[data-goto]").forEach((btn) => {
        btn.addEventListener("click", () => this.goTo(Number(btn.dataset.goto)));
      });

      const prevBtn = shell.querySelector('[data-role="prev-btn"]');
      const nextBtn = shell.querySelector('[data-role="next-btn"]');
      if (prevBtn) prevBtn.addEventListener("click", () => this.goTo(this.currentStep - 1));
      if (nextBtn) nextBtn.addEventListener("click", () => this.goTo(this.currentStep + 1));

      const unsealBtn = shell.querySelector('[data-role="unseal-btn"]');
      if (unsealBtn) {
        unsealBtn.addEventListener("click", () => {
          this.tryPlayAudio();
          this.goTo(1);
        });
      }

      const audioBtn = shell.querySelector('[data-role="audio-btn"]');
      if (audioBtn) {
        audioBtn.addEventListener("click", () => this.toggleAudio());
      }

      shell.querySelectorAll('[data-role="flip-card"]').forEach((card) => {
        card.addEventListener("click", () => card.classList.toggle("flipped"));
      });

      shell.querySelectorAll("[data-like-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const span = btn.querySelector("span");
          if (span) span.textContent = String(Number(span.textContent || 0) + 1);
        });
      });

      const rsvpForm = shell.querySelector('[data-role="rsvp-form"]');
      if (rsvpForm) {
        rsvpForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(rsvpForm);
          const entry = {
            id: "rsvp-" + Date.now(),
            name: fd.get("guestName"),
            attending: fd.get("attending"),
            guests: Number(fd.get("guests") || 1),
            blessing: fd.get("blessing") || "",
            submittedAt: new Date().toISOString(),
          };
          const key = "vowcraft_rsvps_" + (this.project.id || "default");
          const existing = JSON.parse(localStorage.getItem(key) || "[]");
          existing.unshift(entry);
          localStorage.setItem(key, JSON.stringify(existing));
          if (global.CodepilotxCloud) {
            global.CodepilotxCloud.saveRsvp(this.project.id || "default", entry);
          }

          const status = shell.querySelector('[data-role="rsvp-status"]');
          if (status) {
            status.textContent = `✓ Thank you, ${entry.name}! Your RSVP has been recorded.`;
            status.classList.remove("hidden");
          }
          rsvpForm.reset();
        });
      }
    }

    tryPlayAudio() {
      const src = this.project.content?.audioSrc;
      if (!src || this._userPaused) return;
      if (!this.audio) {
        this.audio = new Audio(src);
        this.audio.loop = true;
        this.audio.preload = "auto";
      }
      this.audio.muted = false;
      this.audio.play().then(() => {
        this.isPlaying = true;
        this._removeUnlockListeners();
        const icon = this.shell?.querySelector('[data-role="audio-icon"]');
        if (icon) icon.textContent = "🔊";
      }).catch(() => {
        this.isPlaying = false;
      });
    }

    toggleAudio() {
      const src = this.project.content?.audioSrc;
      if (!src) return;
      if (!this.audio) {
        this._userPaused = false;
        this.tryPlayAudio();
        return;
      }
      const icon = this.shell?.querySelector('[data-role="audio-icon"]');
      if (this.isPlaying) {
        this._userPaused = true;
        this._removeUnlockListeners();
        this.audio.pause();
        this.isPlaying = false;
        if (icon) icon.textContent = "🔇";
      } else {
        this._userPaused = false;
        this.tryPlayAudio();
      }
    }

    goTo(idx) {
      if (idx < 0) idx = 0;
      if (idx >= this.screens.length) idx = this.screens.length - 1;
      this.currentStep = idx;
      this.shell.querySelectorAll(".inv-screen").forEach((s, i) => {
        s.classList.toggle("active", i === idx);
      });
      this.updateNavUI();
      if (typeof this.options.onStepChange === "function") {
        this.options.onStepChange(idx);
      }
    }

    updateNavUI() {
      const counter = this.shell.querySelector('[data-role="step-counter"]');
      if (counter) counter.textContent = `${this.currentStep + 1}/${this.screens.length}`;

      this.shell.querySelectorAll("[data-goto]").forEach((bar, i) => {
        bar.style.background =
          i === this.currentStep
            ? "var(--inv-accent)"
            : "color-mix(in srgb, var(--inv-text) 20%, transparent)";
      });

      const prev = this.shell.querySelector('[data-role="prev-btn"]');
      const next = this.shell.querySelector('[data-role="next-btn"]');
      if (prev) prev.style.visibility = this.currentStep === 0 ? "hidden" : "visible";
      if (next) next.style.visibility = this.currentStep === this.screens.length - 1 ? "hidden" : "visible";
    }

    initCountdown() {
      const box = this.shell.querySelector('[data-role="countdown-box"]');
      if (!box) return;
      const target = new Date(this.project.content?.weddingIso || "2027-12-16T10:30:00+05:30").getTime();

      const tick = () => {
        const now = Date.now();
        const diff = Math.max(0, target - now);
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        const set = (k, val) => {
          const el = box.querySelector(`[data-cd="${k}"]`);
          if (el) el.textContent = String(val).padStart(2, "0");
        };
        set("days", d);
        set("hours", h);
        set("mins", m);
        set("secs", s);
      };
      tick();
      this.timers.push(setInterval(tick, 1000));
    }

    initCinemaAndScratch() {
      // Animated Cinema Canvas
      const cinema = this.shell.querySelector('[data-role="cinema-canvas"]');
      if (cinema) {
        const ctx = cinema.getContext("2d");
        const t = this.project.theme || {};
        const c = this.project.content || {};
        let frame = 0;
        const drawCinema = () => {
          const w = (cinema.width = cinema.offsetWidth || 360);
          const h = (cinema.height = cinema.offsetHeight || 144);
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, t.bgOuter || "#090002");
          grad.addColorStop(0.5, t.bgSurface || t.bgSecondary || "#28040B");
          grad.addColorStop(1, t.bgPrimary || "#160206");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Subtle animated rings
          ctx.strokeStyle = t.accent || "#D4AF37";
          ctx.globalAlpha = 0.22;
          const r = 42 + Math.sin(frame * 0.03) * 8;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, r + 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;

          ctx.fillStyle = t.accentBright || "#F4D87E";
          ctx.font = `600 11px "${t.fontBody || "Plus Jakarta Sans"}", sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("THE UNION OF", w / 2, h / 2 - 14);

          ctx.fillStyle = t.textPrimary || "#FAF3E3";
          ctx.font = `700 20px "${t.fontHeading || "Cinzel"}", serif`;
          ctx.fillText(`${c.brideName || "Bride"} & ${c.groomName || "Groom"}`, w / 2, h / 2 + 12);

          ctx.fillStyle = t.accent || "#D4AF37";
          ctx.font = `500 10px "${t.fontBody || "Plus Jakarta Sans"}", sans-serif`;
          ctx.fillText(c.city || "", w / 2, h / 2 + 32);

          frame++;
          this.rafIds.push(requestAnimationFrame(drawCinema));
        };
        drawCinema();
      }

      // Scratch-off Foil Canvas
      const scratch = this.shell.querySelector('[data-role="scratch-canvas"]');
      const revealBtn = this.shell.querySelector('[data-role="reveal-scratch-btn"]');
      if (scratch) {
        const ctx = scratch.getContext("2d");
        const t = this.project.theme || {};
        const initFoil = () => {
          const w = (scratch.width = scratch.offsetWidth || 340);
          const h = (scratch.height = scratch.offsetHeight || 190);
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, t.accent || "#D4AF37");
          g.addColorStop(0.5, t.accentBright || "#F4D87E");
          g.addColorStop(1, t.accent || "#9A741C");
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = t.buttonText || "#160206";
          ctx.font = `700 13px "${t.fontHeading || "Cinzel"}", serif`;
          ctx.textAlign = "center";
          ctx.fillText("✦ RUB TO REVEAL DATE ✦", w / 2, h / 2);
        };
        setTimeout(initFoil, 60);

        let drawing = false;
        const rub = (clientX, clientY) => {
          const rect = scratch.getBoundingClientRect();
          const x = clientX - rect.left;
          const y = clientY - rect.top;
          ctx.globalCompositeOperation = "destination-out";
          ctx.beginPath();
          ctx.arc(x, y, 22, 0, Math.PI * 2);
          ctx.fill();
        };

        scratch.addEventListener("pointerdown", (e) => {
          drawing = true;
          rub(e.clientX, e.clientY);
        });
        scratch.addEventListener("pointermove", (e) => {
          if (drawing) rub(e.clientX, e.clientY);
        });
        window.addEventListener("pointerup", () => {
          drawing = false;
        });

        if (revealBtn) {
          revealBtn.addEventListener("click", () => {
            scratch.style.transition = "opacity 0.4s ease";
            scratch.style.opacity = "0";
            setTimeout(() => (scratch.style.pointerEvents = "none"), 400);
          });
        }
      }
    }

    initParticles(canvas, effect) {
      if (!canvas || effect === "none") return;
      const ctx = canvas.getContext("2d");
      const t = this.project.theme || {};
      const falling = ["petals", "marigold", "leafs", "flowers", "snow", "confetti"].includes(effect);
      const particles = Array.from({ length: 24 }, () => ({
        x: Math.random() * 430,
        y: Math.random() * 820,
        r: 3 + Math.random() * 4.5,
        vx: (Math.random() - 0.5) * (effect === "fireflies" ? 1.1 : 0.65),
        vy: falling ? 0.55 + Math.random() * 0.95 : -(0.35 + Math.random() * 0.8),
        alpha: 0.4 + Math.random() * 0.55,
        hue: Math.floor(Math.random() * 360),
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.04,
        phase: Math.random() * Math.PI * 2,
      }));

      const drawBlossom = (x, y, size, petalsCount, color, centerColor, rot) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        for (let i = 0; i < petalsCount; i++) {
          ctx.rotate((Math.PI * 2) / petalsCount);
          ctx.beginPath();
          ctx.ellipse(size * 0.65, 0, size * 0.55, size * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = centerColor;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const drawLeaf = (x, y, size, color, rot) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.quadraticCurveTo(size * 0.75, 0, 0, size);
        ctx.quadraticCurveTo(-size * 0.75, 0, 0, -size);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -size * 0.8);
        ctx.lineTo(0, size * 0.8);
        ctx.stroke();
        ctx.restore();
      };

      const drawDiamondSparkle = (x, y, size, color, rot) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.quadraticCurveTo(0, 0, size, 0);
        ctx.quadraticCurveTo(0, 0, 0, size);
        ctx.quadraticCurveTo(0, 0, -size, 0);
        ctx.quadraticCurveTo(0, 0, 0, -size);
        ctx.fill();
        ctx.restore();
      };

      const tick = () => {
        const w = (canvas.width = canvas.offsetWidth || 430);
        const h = (canvas.height = canvas.offsetHeight || 820);
        ctx.clearRect(0, 0, w, h);

        particles.forEach((p) => {
          p.phase += 0.035;
          p.rot += p.rotSpeed;
          p.x += p.vx + (falling ? Math.sin(p.phase) * 0.45 : 0);
          p.y += p.vy;
          if (p.y < -18) p.y = h + 18;
          if (p.y > h + 18) p.y = -18;
          if (p.x < -18) p.x = w + 18;
          if (p.x > w + 18) p.x = -18;

          ctx.globalAlpha = effect === "stars" || effect === "fireflies" ? 0.25 + Math.abs(Math.sin(p.phase)) * 0.75 : p.alpha;
          if (effect === "petals") {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = t.accentBright || "#F7B79D";
            ctx.beginPath();
            ctx.moveTo(0, -p.r);
            ctx.bezierCurveTo(p.r, -p.r * 0.4, p.r * 0.8, p.r, 0, p.r);
            ctx.bezierCurveTo(-p.r * 0.8, p.r, -p.r, -p.r * 0.4, 0, -p.r);
            ctx.fill();
            ctx.restore();
          } else if (effect === "marigold") {
            drawBlossom(p.x, p.y, p.r * 1.1, 6, "#FF9800", "#FFE082", p.rot);
          } else if (effect === "flowers") {
            drawBlossom(p.x, p.y, p.r * 1.15, 5, t.accentBright || "#FFB7C5", "#FFF59D", p.rot);
          } else if (effect === "leafs") {
            drawLeaf(p.x, p.y, p.r * 1.35, p.r > 5 ? "#66BB6A" : "#9CCC65", p.rot);
          } else if (effect === "sparkles") {
            drawDiamondSparkle(p.x, p.y, p.r * 1.25, t.accentBright || "#F4D87E", p.rot * 0.5);
          } else if (effect === "stars") {
            ctx.fillStyle = t.accentBright || "#FFF8DC";
            ctx.font = `${Math.round(p.r * 2.4)}px sans-serif`;
            ctx.fillText("★", p.x, p.y);
          } else if (effect === "snow") {
            ctx.fillStyle = "#FFFFFF";
            ctx.font = `${Math.round(p.r * 2.5)}px sans-serif`;
            ctx.fillText("❄", p.x, p.y);
          } else if (effect === "confetti") {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot * 2);
            ctx.fillStyle = `hsl(${p.hue}, 85%, 62%)`;
            ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
            ctx.restore();
          } else if (effect === "hearts") {
            ctx.fillStyle = t.accentBright || "#FF6B8B";
            ctx.font = `${Math.round(p.r * 2.5)}px sans-serif`;
            ctx.fillText("♥", p.x, p.y);
          } else if (effect === "fireflies") {
            ctx.fillStyle = "#D9FF70";
            ctx.shadowBlur = 10;
            ctx.shadowColor = "#D9FF70";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          } else {
            ctx.fillStyle = t.accent || "#D4AF37";
            ctx.shadowBlur = 6;
            ctx.shadowColor = t.accentBright || "#F4D87E";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        });
        ctx.globalAlpha = 1;
        this.rafIds.push(requestAnimationFrame(tick));
      };
      tick();
    }
  }

  const PRINT_SIZES = {
    "5x7": { label: '5" × 7" (A7 Classic)', w: 500, h: 700, cssSize: "5in 7in" },
    "4x6": { label: '4" × 6" (Postcard)', w: 400, h: 600, cssSize: "4in 6in" },
    "6x9": { label: '6" × 9" (Royal Large)', w: 540, h: 810, cssSize: "6in 9in" },
    "6x6": { label: '6" × 6" (Square)', w: 600, h: 600, cssSize: "6in 6in" },
    "a5":  { label: 'A5 (5.8" × 8.3")', w: 520, h: 740, cssSize: "A5" },
    "dl":  { label: 'DL (3.9" × 8.3")', w: 390, h: 830, cssSize: "99mm 210mm" },
  };

  function renderPrintCard(container, project, sizeKey = "5x7") {
    const spec = PRINT_SIZES[sizeKey] || PRINT_SIZES["5x7"];
    const t = project.theme || {};
    const c = project.content || {};
    const s = project.sections || {};

    container.innerHTML = "";
    const wrapper = document.createElement("div");
    wrapper.className = "flex flex-wrap items-start justify-center gap-6 p-4 w-full";

    // Build a temporary InvitationInstance to reuse the exact digital screens in flat print mode
    const tmpDiv = document.createElement("div");
    const dummy = new InvitationInstance(tmpDiv, { ...project, theme: { ...t, outputFormat: "digital", interactionMode: "normal" } }, { autoplay: false });

    const pagesToPrint = [];
    if (s.envelope !== false) {
      pagesToPrint.push({
        title: "Page 1 • Cover",
        center: true,
        html: `
          <div class="inv-ornament-frame p-6 text-center space-y-4" style="background:color-mix(in srgb, var(--inv-surface) 80%, transparent);">
            ${c.sanskritInvocation ? `<p class="text-sm font-semibold" style="color:var(--inv-accent-bright); font-family:'Noto Serif Devanagari',serif;">${esc(c.sanskritInvocation)}</p>` : ""}
            <p class="text-[10px] uppercase tracking-[0.3em] font-bold" style="color:var(--inv-accent);">${esc(c.envelopeHeading || "Shubh Vivaah")}</p>
            <div class="w-16 h-16 mx-auto rounded-full border-2 flex items-center justify-center inv-heading text-lg font-bold" style="border-color:var(--inv-accent); color:var(--inv-accent-bright);">${esc(c.monogram || "")}</div>
            <h1 class="inv-heading text-3xl font-bold inv-foil leading-tight">${esc(c.brideName)}<br><span class="text-base opacity-75">&amp;</span><br>${esc(c.groomName)}</h1>
            <p class="text-xs italic opacity-85">${esc(c.tagline || "")}</p>
            <p class="text-xs font-bold" style="color:var(--inv-accent-bright);">${esc(c.displayDate)} • ${esc(c.city)}</p>
          </div>
        `,
      });
    }
    if (s.couple !== false) pagesToPrint.push({ title: "Page 2 • Bride & Groom", center: false, html: dummy.htmlCouple(c) });
    if (s.countdownVenue !== false) {
      pagesToPrint.push({
        title: "Page 3 • Muhurat & Venue",
        center: true,
        html: `
          <div class="inv-ornament-frame p-6 text-center space-y-3" style="background:color-mix(in srgb, var(--inv-surface) 80%, transparent);">
            <p class="text-[10px] uppercase tracking-[0.28em] font-bold" style="color:var(--inv-accent);">Auspicious Ceremony</p>
            <h2 class="inv-heading text-2xl font-bold inv-foil">Shubh Muhurat &amp; Venue</h2>
            <div class="border-y py-3 space-y-1.5" style="border-color:var(--inv-border);">
              <p class="text-sm font-bold" style="color:var(--inv-accent-bright);">${esc(c.displayDate)}</p>
              <p class="text-xs opacity-90">${esc(c.muhuratTime)}</p>
            </div>
            <div class="space-y-1 pt-1">
              <p class="text-[10px] uppercase tracking-widest opacity-70">Wedding Venue</p>
              <h3 class="inv-heading text-lg font-bold">${esc(c.primaryVenue)}</h3>
              <p class="text-xs opacity-80 leading-relaxed">${esc(c.primaryAddress || c.city || "")}</p>
            </div>
            ${c.scratchMantra ? `<p class="text-xs italic pt-2 opacity-85" style="color:var(--inv-accent-bright);">${esc(c.scratchMantra)}</p>` : ""}
          </div>
        `,
      });
    }
    if (s.events !== false) pagesToPrint.push({ title: "Page 4 • Events", center: false, html: dummy.htmlEvents(c) });
    if (s.gallery !== false) pagesToPrint.push({ title: "Page 5 • Gallery", center: false, html: dummy.htmlGallery(c) });
    if (s.rsvp !== false) {
      pagesToPrint.push({
        title: "Page 6 • Compliments & R.S.V.P.",
        center: true,
        html: `
          <div class="inv-ornament-frame p-6 text-center space-y-4" style="background:color-mix(in srgb, var(--inv-surface) 80%, transparent);">
            <p class="text-[10px] uppercase tracking-[0.28em] font-bold" style="color:var(--inv-accent);">With Best Compliments From</p>
            <h2 class="inv-heading text-xl font-bold inv-foil">The Families</h2>
            <div class="space-y-2 text-xs leading-relaxed opacity-90">
              <p>${esc(c.brideParents || "")}</p>
              <p class="opacity-60">&amp;</p>
              <p>${esc(c.groomParents || "")}</p>
            </div>
            <div class="border-t pt-3 space-y-1" style="border-color:var(--inv-border);">
              <p class="text-[10px] uppercase tracking-[0.25em] font-bold" style="color:var(--inv-accent);">R.S.V.P. &amp; Warm Regards</p>
              <p class="text-xs font-semibold">${esc(project.clientInfo?.clientName || "Host Families")}${project.clientInfo?.phone ? " • " + esc(project.clientInfo.phone) : ""}</p>
              <p class="text-[11px] italic opacity-75 pt-1">“Your presence and blessings are the greatest gift.”</p>
            </div>
          </div>
        `,
      });
    }
    dummy.destroy();

    pagesToPrint.forEach((pg) => {
      const sheet = document.createElement("div");
      sheet.className = "inv-shell print-sheet relative overflow-hidden flex flex-col justify-between shadow-2xl flex-shrink-0";
      dummy.applyThemeVars(sheet);
      sheet.style.width = spec.w + "px";
      sheet.style.height = spec.h + "px";
      sheet.style.maxHeight = "none";
      sheet.style.borderRadius = t.cardRadius || "16px";
      sheet.style.padding = "16px";
      sheet.style.pageBreakAfter = "always";
      sheet.innerHTML = `
        <div class="flex items-center justify-between text-[9px] uppercase tracking-widest opacity-60 pb-1.5 border-b flex-shrink-0" style="border-color:var(--inv-border);">
          <span>${esc(pg.title)}</span>
          <span>${esc(spec.label)}</span>
        </div>
        <div class="flex-1 min-h-0 overflow-hidden flex flex-col ${pg.center ? "justify-center" : "justify-start pt-2"}">${pg.html}</div>
      `;
      wrapper.appendChild(sheet);
    });

    container.appendChild(wrapper);
  }

  global.VowCraftRenderer = {
    PRINT_SIZES,
    mount(container, project, options) {
      if (project?.theme?.outputFormat === "print") {
        renderPrintCard(container, project, project.theme.printSize || "5x7");
        return { destroy() {}, currentStep: 0 };
      }
      return new InvitationInstance(container, project, options);
    },
    mountPrint(container, project, sizeKey) {
      renderPrintCard(container, project, sizeKey);
    },
  };
})(window);
