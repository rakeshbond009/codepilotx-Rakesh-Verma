/**
 * VOWCRAFT STUDIO — Multi-Client Wedding Invitation Studio, CRM & Template Showcase
 */

(function () {
  const STORAGE_KEY_CLIENTS = "vowcraft_clients_v1";
  const STORAGE_KEY_CUSTOM_TPLS = "vowcraft_custom_templates_v1";
  const STORAGE_KEY_SETTINGS = "vowcraft_studio_settings_v1";
  const STORAGE_KEY_PIN = "vowcraft_studio_pin_v1";
  const SESSION_UNLOCK_KEY = "vowcraft_studio_unlocked";
  const IDB_NAME = "codepilotx_studio_db";
  const IDB_STORE = "kv";

  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("No IndexedDB"));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await idbOpen();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function idbSet(key, val) {
    try {
      const db = await idbOpen();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {}
  }

  const state = {
    mode: "studio", // "studio" | "showcase" | "guest"
    studioView: "dashboard", // "dashboard" | "editor"
    clients: [],
    activeClientId: null,
    draftClient: null,
    hasUnsavedChanges: false,
    activeEditorTab: "tab-client",
    showcaseCategory: "All",
    showcaseDimension: "All",
    showcaseColor: "All",
    showcasePrice: "All",
    showcaseSort: "featured",
    showcaseSearch: "",
    previewRenderer: null,
    modalRenderer: null,
    guestRenderer: null,
    settings: {
      businessName: "Codepilotx",
      whatsappNumber: "",
      currency: "₹",
    },
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function slugify(str) {
    return String(str || "client")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "invite";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function compressImageFile(file, maxWidth = 600, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function readAudioFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function buildDummyTemplateFromClient(cl) {
    const baseDummy = deepClone(window.VOWCRAFT_TEMPLATES[1] || window.VOWCRAFT_TEMPLATES[0]);
    const layoutName = (cl.theme?.layoutStyle || "custom").replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
    const tplId = "custom-" + slugify(cl.slug || cl.id);
    const dummyPairs = [
      { bride: "Aanya", groom: "Vivaan", mono: "A & V", city: "Udaipur" },
      { bride: "Kavya", groom: "Siddharth", mono: "K & S", city: "Jaipur" },
      { bride: "Nisha", groom: "Arjun", mono: "N & A", city: "Goa" },
      { bride: "Ira", groom: "Rohan", mono: "I & R", city: "Mumbai" },
    ];
    const pick = dummyPairs[Math.floor(Math.random() * dummyPairs.length)];
    const targetGalCount = Math.max(4, Math.min(5, (cl.content?.gallery || []).length || 4));
    const dummyGalleryPool = (window.VOWCRAFT_TEMPLATES[0]?.content?.gallery || baseDummy.content?.gallery || []);
    const dummyGallery = dummyGalleryPool.slice(0, targetGalCount).map((g, idx) => ({
      ...g,
      id: "gal-d-" + (idx + 1),
      location: pick.city,
    }));
    const targetEvCount = Math.max(3, Math.min(4, (cl.content?.events || []).length || 3));
    const dummyEvents = (baseDummy.content?.events || []).slice(0, targetEvCount).map((ev, idx) => ({
      ...ev,
      id: "ev-d-" + (idx + 1),
      address: `${pick.city}, India`,
    }));

    return {
      id: tplId,
      name: `${layoutName} • ${cl.theme?.fontHeading || "Custom"}`,
      category: cl.theme?.isLight ? "Modern & Minimalist" : "Royal & Traditional",
      dimension: cl.theme?.interactionMode === "normal" || cl.theme?.interactionMode === "minimal-flat" ? "normal" : "3d",
      colorFamily: cl.theme?.isLight ? "Light & Ivory" : "Maroon & Gold",
      tier: cl.clientInfo?.packageTier || "Signature",
      suggestedPrice: Number(cl.clientInfo?.price || 4499),
      badge: "Studio Custom",
      description: `Custom ${layoutName} design featuring ${cl.theme?.fontHeading || "serif"} typography and ${cl.theme?.particleEffect || "ambient"} effects.`,
      tags: [layoutName, cl.theme?.fontHeading || "Custom", cl.theme?.motif || "Bespoke"],
      theme: deepClone(cl.theme),
      sections: deepClone(cl.sections),
      content: {
        ...baseDummy.content,
        brideName: pick.bride,
        groomName: pick.groom,
        monogram: pick.mono,
        city: pick.city,
        bridePhoto: "https://images.unsplash.com/photo-1610173827043-9db50e0d8ef9?auto=format&fit=crop&w=700&q=80",
        groomPhoto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80",
        couplePhoto: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80",
        brideParents: "Daughter of Mr. Arvind & Mrs. Meera Kapoor",
        groomParents: "Son of Mr. Sanjay & Mrs. Sunita Verma",
        primaryVenue: `The Grand Palace, ${pick.city}`,
        primaryAddress: `${pick.city}, India`,
        events: dummyEvents,
        gallery: dummyGallery,
        audioSrc: "mondamusic-indian-wedding-499177.mp3",
        audioLabel: "Royal Shehnai & Strings",
      },
    };
  }

  function mergeCustomTemplateIntoCatalog(tpl) {
    if (!tpl || !tpl.id) return;
    const idx = window.VOWCRAFT_TEMPLATES.findIndex((t) => t.id === tpl.id);
    if (idx !== -1) window.VOWCRAFT_TEMPLATES[idx] = tpl;
    else window.VOWCRAFT_TEMPLATES.push(tpl);
  }

  async function loadCustomTemplates() {
    let list = [];
    try {
      const localRaw = localStorage.getItem(STORAGE_KEY_CUSTOM_TPLS);
      if (localRaw) list = JSON.parse(localRaw);
    } catch (_) {}
    if (window.CodepilotxCloud && window.CodepilotxCloud.isReady()) {
      const cloudTpls = await window.CodepilotxCloud.loadCustomTemplates();
      if (Array.isArray(cloudTpls) && cloudTpls.length > 0) {
        list = cloudTpls;
        try { localStorage.setItem(STORAGE_KEY_CUSTOM_TPLS, JSON.stringify(list)); } catch (_) {}
      }
    }
    if (Array.isArray(list)) list.forEach(mergeCustomTemplateIntoCatalog);
  }

  async function loadData() {
    await loadCustomTemplates();
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (savedSettings) state.settings = { ...state.settings, ...JSON.parse(savedSettings) };
    } catch {}

    let parsed = null;
    if (window.CodepilotxCloud && window.CodepilotxCloud.isReady()) {
      const cloudList = await window.CodepilotxCloud.loadAllClients();
      if (Array.isArray(cloudList) && cloudList.length > 0) {
        parsed = cloudList;
      }
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
      parsed = await idbGet(STORAGE_KEY_CLIENTS);
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_CLIENTS);
        if (raw) parsed = JSON.parse(raw);
      } catch {}
    }

    if (Array.isArray(parsed) && parsed.length > 0) {
      parsed.forEach((cl) => {
        if (cl.id === "client-ishwar-suzi" || cl.slug === "ishwar-and-suzi") {
          cl.templateId = "default";
          cl.theme = cl.theme || {};
          cl.theme.layoutStyle = "original-default";
          if (cl.content && (!cl.content.audioSrc || cl.content.audioSrc.includes("_4.mp3"))) {
            cl.content.audioSrc = "mondamusic-indian-wedding-499177.mp3";
          }
        }
      });
      state.clients = parsed;
      return;
    }

    // Seed with the original Royal Maharani client (Ishwar & Suzi) + 1 sample client
    const t1 = deepClone(window.VOWCRAFT_TEMPLATES[0]);
    const t2 = deepClone(window.VOWCRAFT_TEMPLATES[1]);
    state.clients = [
      {
        id: "client-ishwar-suzi",
        slug: "ishwar-and-suzi",
        templateId: t1.id,
        clientInfo: {
          clientName: "Rajesh Sharma",
          phone: "+91 98765 43210",
          packageTier: "Royal Bespoke",
          price: 5999,
          advancePaid: 5999,
          currency: "₹",
          status: "Delivered",
          notes: "Original Royal Maroon & Gold invitation with floating embers.",
          createdAt: "2026-12-01",
        },
        theme: t1.theme,
        sections: t1.sections,
        content: t1.content,
      },
      {
        id: "client-ananya-kabir",
        slug: "ananya-and-kabir",
        templateId: t2.id,
        clientInfo: {
          clientName: "Vikram Verma",
          phone: "+91 98111 22334",
          packageTier: "Signature",
          price: 3999,
          advancePaid: 2000,
          currency: "₹",
          status: "Client Review",
          notes: "Minimalist Ivory & Sage theme for Dehradun garden wedding.",
          createdAt: "2026-12-03",
        },
        theme: t2.theme,
        sections: t2.sections,
        content: t2.content,
      },
    ];
    saveClients();
  }

  let cloudSaveTimer = null;
  function saveClients(targetClient) {
    idbSet(STORAGE_KEY_CLIENTS, state.clients);
    try {
      localStorage.setItem(STORAGE_KEY_CLIENTS, JSON.stringify(state.clients));
    } catch (_) {}

    if (window.CodepilotxCloud && window.CodepilotxCloud.isReady()) {
      const toSync = targetClient || getActiveClient();
      if (toSync) {
        clearTimeout(cloudSaveTimer);
        const badge = document.getElementById("cloud-sync-badge");
        if (badge) badge.textContent = "☁️ Syncing...";
        cloudSaveTimer = setTimeout(async () => {
          const ok = await window.CodepilotxCloud.saveClient(toSync);
          if (badge) badge.textContent = ok ? "☁️ Cloud Synced" : "☁️ Local Only";
        }, 450);
      }
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(state.settings));
  }

  function getActiveClient() {
    if (state.studioView === "editor" && state.draftClient && state.draftClient.id === state.activeClientId) {
      return state.draftClient;
    }
    return state.clients.find((c) => c.id === state.activeClientId) || null;
  }

  function createClientFromTemplate(template, overrides = {}) {
    const t = deepClone(template);
    const bride = overrides.brideName || t.content.brideName;
    const groom = overrides.groomName || t.content.groomName;
    const baseSlug = slugify(`${bride.split(" ")[0]}-and-${groom.split(" ")[0]}`);
    const uniqueSlug = state.clients.some((c) => c.slug === baseSlug)
      ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`
      : baseSlug;

    const newClient = {
      id: "client-" + Date.now(),
      slug: uniqueSlug,
      templateId: t.id,
      clientInfo: {
        clientName: overrides.clientName || `${bride.split(" ")[0]} & ${groom.split(" ")[0]}`,
        phone: overrides.phone || "",
        packageTier: t.tier || "Signature",
        price: t.suggestedPrice || 3999,
        advancePaid: 0,
        currency: state.settings.currency || "₹",
        status: overrides.status || "Drafting",
        notes: overrides.notes || `Created from ${t.name} template.`,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      theme: {
        ...t.theme,
        interactionMode: t.dimension === "normal" ? "normal" : "3d",
      },
      sections: t.sections,
      content: {
        ...t.content,
        brideName: bride,
        groomName: groom,
        city: overrides.city || t.content.city,
        displayDate: overrides.displayDate || t.content.displayDate,
      },
    };
    state.clients.unshift(newClient);
    saveClients(newClient);
    return newClient;
  }

  function showToast(msg) {
    const el = document.getElementById("app-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden", "opacity-0");
    setTimeout(() => el.classList.add("opacity-0"), 2400);
    setTimeout(() => el.classList.add("hidden"), 2750);
  }

  // =========================================================================
  // ROUTING & INITIALIZATION
  // =========================================================================
  async function init() {
    await loadData();
    const params = new URLSearchParams(window.location.search);
    const inviteSlug = params.get("invite");
    const isShowcaseOnly = params.get("showcase") === "1";

    if (inviteSlug) {
      let client = null;
      if (window.CodepilotxCloud && window.CodepilotxCloud.isReady()) {
        client = await window.CodepilotxCloud.loadClient(inviteSlug);
      }
      if (!client) {
        try {
          const res = await fetch(`clients/${encodeURIComponent(inviteSlug)}/data.json?v=${Date.now()}`, { cache: "no-store" });
          if (res.ok) client = await res.json();
        } catch (_) {}
      }
      client = client || state.clients.find((c) => c.slug === inviteSlug) || state.clients[0];
      if (client) {
        enterGuestMode(client);
        return;
      }
    }

    if (isShowcaseOnly) {
      state.mode = "showcase";
      document.getElementById("top-nav-studio-controls")?.classList.add("hidden");
      document.getElementById("btn-showcase-back")?.classList.add("hidden");
      bindGlobalEvents();
      renderApp();
      return;
    }

    bindGlobalEvents();
    if (sessionStorage.getItem(SESSION_UNLOCK_KEY) !== "1") {
      showLoginGate();
    } else {
      document.documentElement.classList.remove("mode-studio-boot");
      renderApp();
    }
  }

  function getStudioPin() {
    return localStorage.getItem(STORAGE_KEY_PIN) || "1234";
  }

  function showLoginGate() {
    document.getElementById("studio-login-gate")?.classList.remove("hidden");
    document.getElementById("app-header")?.classList.add("hidden");
    document.getElementById("view-studio")?.classList.add("hidden");
    document.getElementById("view-showcase")?.classList.add("hidden");
    const form = document.getElementById("studio-login-form");
    const input = document.getElementById("studio-pin-input");
    const err = document.getElementById("studio-pin-error");
    if (input) input.value = "";
    if (err) err.classList.add("hidden");
    if (form && !form.dataset.bound) {
      form.dataset.bound = "1";
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (input.value.trim() === getStudioPin()) {
          sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
          document.documentElement.classList.remove("mode-studio-boot");
          document.getElementById("studio-login-gate")?.classList.add("hidden");
          document.getElementById("app-header")?.classList.remove("hidden");
          renderApp();
        } else {
          err?.classList.remove("hidden");
          input.value = "";
          input.focus();
        }
      });
    }
  }

  function enterGuestMode(client) {
    state.mode = "guest";
    document.getElementById("app-header")?.classList.add("hidden");
    document.getElementById("view-studio")?.classList.add("hidden");
    document.getElementById("view-showcase")?.classList.add("hidden");
    const guestView = document.getElementById("view-guest");
    guestView.classList.remove("hidden");
    guestView.style.background = client.theme?.bgOuter || "#090002";
    document.title = `${client.content?.brideName} & ${client.content?.groomName} — Wedding Invitation`;

    const mountEl = document.getElementById("guest-mount");
    state.guestRenderer = window.VowCraftRenderer.mount(mountEl, client, {});
  }

  function bindGlobalEvents() {
    document.getElementById("nav-btn-studio")?.addEventListener("click", () => {
      state.mode = "studio";
      state.studioView = "dashboard";
      renderApp();
    });

    document.getElementById("nav-btn-showcase")?.addEventListener("click", () => {
      state.mode = "showcase";
      renderApp();
    });

    document.getElementById("nav-btn-print")?.addEventListener("click", () => {
      state.mode = "print";
      renderApp();
    });

    document.getElementById("btn-showcase-back")?.addEventListener("click", () => {
      state.mode = "studio";
      state.studioView = "dashboard";
      document.getElementById("top-nav-studio-controls")?.classList.remove("hidden");
      if (window.location.search.includes("showcase=1")) {
        window.history.replaceState({}, "", window.location.pathname);
      }
      renderApp();
    });

    document.getElementById("btn-copy-showcase-link")?.addEventListener("click", () => {
      const url = `${window.location.origin}${window.location.pathname}?showcase=1`;
      navigator.clipboard?.writeText(url);
      showToast("Client Showcase link copied!");
    });

    document.getElementById("btn-new-client-blank")?.addEventListener("click", () => {
      const client = createClientFromTemplate(window.VOWCRAFT_TEMPLATES[0], { status: "Drafting" });
      state.activeClientId = client.id;
      state.studioView = "editor";
      state.mode = "studio";
      renderApp();
      showToast("New client project created!");
    });

    document.getElementById("btn-lock-studio")?.addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
      showLoginGate();
    });

    document.getElementById("btn-change-pin")?.addEventListener("click", () => {
      const nextPin = prompt("Enter a new Studio PIN (4-8 digits):", getStudioPin());
      if (nextPin && nextPin.trim().length >= 4) {
        localStorage.setItem(STORAGE_KEY_PIN, nextPin.trim());
        showToast("Studio PIN updated!");
      }
    });

    document.getElementById("btn-close-preview-modal")?.addEventListener("click", closeTemplatePreviewModal);
  }

  function renderApp() {
    const isStudio = state.mode === "studio";
    const isShowcase = state.mode === "showcase";
    const isPrint = state.mode === "print";
    document.getElementById("view-studio").classList.toggle("hidden", !isStudio);
    document.getElementById("view-showcase").classList.toggle("hidden", !isShowcase);
    document.getElementById("view-print-designer")?.classList.toggle("hidden", !isPrint);

    const activeCls = "px-4 py-1.5 rounded-full bg-amber-400 text-stone-950 font-bold text-xs transition cursor-pointer";
    const idleCls = "px-4 py-1.5 rounded-full bg-white/10 text-stone-200 hover:bg-white/15 font-semibold text-xs transition cursor-pointer";
    const btnStudio = document.getElementById("nav-btn-studio");
    const btnShowcase = document.getElementById("nav-btn-showcase");
    const btnPrint = document.getElementById("nav-btn-print");
    if (btnStudio) btnStudio.className = isStudio ? activeCls : idleCls;
    if (btnShowcase) btnShowcase.className = isShowcase ? activeCls : idleCls;
    if (btnPrint) btnPrint.className = isPrint ? activeCls : idleCls;

    if (isStudio) {
      if (state.studioView === "editor" && getActiveClient()) {
        document.getElementById("studio-dashboard").classList.add("hidden");
        document.getElementById("studio-editor").classList.remove("hidden");
        renderEditor();
      } else {
        state.studioView = "dashboard";
        document.getElementById("studio-dashboard").classList.remove("hidden");
        document.getElementById("studio-editor").classList.add("hidden");
        renderDashboard();
      }
    } else if (isPrint) {
      window.CodepilotxPrintDesigner?.mount(state.clients);
    } else {
      renderShowcase();
    }
  }

  // =========================================================================
  // STUDIO DASHBOARD (CLIENT CRM & BILLING)
  // =========================================================================
  function renderDashboard() {
    const totalClients = state.clients.length;
    const totalRevenue = state.clients.reduce((s, c) => s + Number(c.clientInfo?.price || 0), 0);
    const totalPaid = state.clients.reduce((s, c) => s + Number(c.clientInfo?.advancePaid || 0), 0);
    const pendingBal = Math.max(0, totalRevenue - totalPaid);
    const inquiries = state.clients.filter((c) => c.clientInfo?.status === "Inquiry").length;
    const cur = state.settings.currency || "₹";

    document.getElementById("dash-stats").innerHTML = `
      <div class="bg-stone-900/90 border border-stone-800 rounded-2xl p-4">
        <p class="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">Client Projects</p>
        <p class="text-2xl font-bold text-white mt-1">${totalClients}</p>
        <p class="text-xs text-amber-400 mt-1">${inquiries} new inquiries</p>
      </div>
      <div class="bg-stone-900/90 border border-stone-800 rounded-2xl p-4">
        <p class="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">Total Billed</p>
        <p class="text-2xl font-bold text-white mt-1">${cur}${totalRevenue.toLocaleString()}</p>
        <p class="text-xs text-emerald-400 mt-1">Across all packages</p>
      </div>
      <div class="bg-stone-900/90 border border-stone-800 rounded-2xl p-4">
        <p class="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">Collected</p>
        <p class="text-2xl font-bold text-emerald-400 mt-1">${cur}${totalPaid.toLocaleString()}</p>
        <p class="text-xs text-stone-400 mt-1">Advance &amp; final payments</p>
      </div>
      <div class="bg-stone-900/90 border border-stone-800 rounded-2xl p-4">
        <p class="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">Balance Due</p>
        <p class="text-2xl font-bold text-amber-400 mt-1">${cur}${pendingBal.toLocaleString()}</p>
        <p class="text-xs text-stone-400 mt-1">Pending collection</p>
      </div>
    `;

    const grid = document.getElementById("dash-clients-grid");
    if (!state.clients.length) {
      grid.innerHTML = `<div class="col-span-full text-center py-14 bg-stone-900/60 border border-stone-800 rounded-2xl">
        <p class="text-stone-300 font-semibold">No client projects yet.</p>
        <p class="text-xs text-stone-400 mt-1">Pick a template from the Showcase or click "+ New Client" to begin.</p>
      </div>`;
      return;
    }

    const statusBadge = {
      Inquiry: "bg-sky-500/15 text-sky-300 border-sky-500/30",
      Drafting: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      "Client Review": "bg-purple-500/15 text-purple-300 border-purple-500/30",
      Delivered: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };

    grid.innerHTML = state.clients
      .map((c) => {
        const info = c.clientInfo || {};
        const bal = Math.max(0, Number(info.price || 0) - Number(info.advancePaid || 0));
        const badgeCls = statusBadge[info.status] || statusBadge.Drafting;
        return `
        <div class="bg-stone-900/90 border border-stone-800 hover:border-amber-500/40 rounded-2xl p-4 flex flex-col justify-between gap-3 transition min-w-0 w-full overflow-hidden">
          <div class="min-w-0">
            <div class="flex items-start justify-between gap-2 min-w-0">
              <div class="flex items-center gap-2.5 min-w-0 flex-1">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs border flex-shrink-0"
                     style="background:${esc(c.theme?.bgPrimary)}; color:${esc(c.theme?.accent)}; border-color:${esc(c.theme?.accent)};">
                  ${esc(c.content?.monogram || "W")}
                </div>
                <div class="min-w-0 flex-1">
                  <h3 class="font-bold text-white text-sm truncate">${esc(c.content?.brideName)} &amp; ${esc(c.content?.groomName)}</h3>
                  <p class="text-xs text-stone-400 truncate">Client: ${esc(info.clientName)} ${info.phone ? "• " + esc(info.phone) : ""}</p>
                </div>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeCls} whitespace-nowrap flex-shrink-0">${esc(info.status)}</span>
            </div>

            <div class="mt-3 pt-3 border-t border-stone-800/80 grid grid-cols-3 gap-2 text-xs">
              <div class="min-w-0">
                <p class="text-[10px] text-stone-500">Package</p>
                <p class="font-semibold text-stone-200 truncate">${esc(info.packageTier)}</p>
              </div>
              <div class="min-w-0">
                <p class="text-[10px] text-stone-500">Price</p>
                <p class="font-semibold text-stone-200 truncate">${esc(info.currency || "₹")}${Number(info.price || 0).toLocaleString()}</p>
              </div>
              <div class="min-w-0">
                <p class="text-[10px] text-stone-500">Balance</p>
                <p class="font-semibold truncate ${bal > 0 ? "text-amber-400" : "text-emerald-400"}">${bal > 0 ? (info.currency || "₹") + bal.toLocaleString() : "Paid ✓"}</p>
              </div>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:flex-wrap gap-1.5 pt-2">
            <button type="button" data-edit-client="${c.id}" class="w-full sm:w-auto sm:flex-1 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs cursor-pointer">
              ✏️ Customize Style &amp; Content
            </button>
            <div class="grid grid-cols-5 sm:flex gap-1.5">
              <button type="button" data-preview-client="${c.id}" title="Preview" class="px-2.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer flex items-center justify-center">
                👁️
              </button>
              <button type="button" data-link-client="${c.id}" title="Copy Guest Invite Link" class="px-2.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer flex items-center justify-center">
                🔗
              </button>
              <button type="button" data-export-client="${c.id}" title="Export Standalone HTML" class="px-2.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer flex items-center justify-center">
                ⬇️
              </button>
              <button type="button" data-dup-client="${c.id}" title="Duplicate" class="px-2.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer flex items-center justify-center">
                📄
              </button>
              <button type="button" data-del-client="${c.id}" title="Delete" class="px-2.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/70 text-red-300 text-xs font-semibold cursor-pointer flex items-center justify-center">
                🗑️
              </button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    grid.querySelectorAll("[data-edit-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.activeClientId = btn.dataset.editClient;
        state.studioView = "editor";
        renderApp();
      })
    );
    grid.querySelectorAll("[data-preview-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const c = state.clients.find((x) => x.id === btn.dataset.previewClient);
        if (c) openTemplatePreviewModal(c, false);
      })
    );
    grid.querySelectorAll("[data-link-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const c = state.clients.find((x) => x.id === btn.dataset.linkClient);
        if (!c) return;
        const url = `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(c.slug)}`;
        navigator.clipboard?.writeText(url);
        showToast(`Guest link copied for ${c.content?.brideName} & ${c.content?.groomName}!`);
      })
    );
    grid.querySelectorAll("[data-export-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const c = state.clients.find((x) => x.id === btn.dataset.exportClient);
        if (c) window.VowCraftExporter.exportStandaloneHtml(c);
      })
    );
    grid.querySelectorAll("[data-dup-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const orig = state.clients.find((x) => x.id === btn.dataset.dupClient);
        if (!orig) return;
        const copy = deepClone(orig);
        copy.id = "client-" + Date.now();
        copy.slug = orig.slug + "-copy";
        copy.clientInfo.status = "Drafting";
        state.clients.unshift(copy);
        saveClients();
        renderDashboard();
        showToast("Client project duplicated.");
      })
    );
    grid.querySelectorAll("[data-del-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        if (!confirm("Delete this client project?")) return;
        const target = state.clients.find((x) => x.id === btn.dataset.delClient);
        state.clients = state.clients.filter((x) => x.id !== btn.dataset.delClient);
        saveClients();
        if (target && window.CodepilotxCloud) {
          window.CodepilotxCloud.deleteClient(target.slug);
        }
        renderDashboard();
        showToast("Client project deleted.");
      })
    );
  }

  // =========================================================================
  // CLIENT-FACING TEMPLATE SHOWCASE
  // =========================================================================
  function renderShowcase() {
    const categories = ["All", "Royal & Traditional", "Modern & Minimalist", "Floral & Pastel", "Destination & Evening"];
    const catContainer = document.getElementById("showcase-categories");
    catContainer.innerHTML = categories
      .map(
        (cat) => `
      <button type="button" data-cat="${cat}" class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
          state.showcaseCategory === cat
            ? "bg-amber-400 text-stone-950 font-bold"
            : "bg-stone-900 border border-stone-700 text-stone-300 hover:bg-stone-800"
        }">${cat}</button>`
      )
      .join("");

    catContainer.querySelectorAll("[data-cat]").forEach((b) =>
      b.addEventListener("click", () => {
        state.showcaseCategory = b.dataset.cat;
        renderShowcase();
      })
    );

    const dims = [
      { id: "All", label: "All Modes" },
      { id: "3d", label: "3D Interactive" },
      { id: "normal", label: "Normal Classic" },
    ];
    const dimContainer = document.getElementById("showcase-dimensions");
    if (dimContainer) {
      dimContainer.innerHTML = dims
        .map(
          (d) => `<button type="button" data-dim="${d.id}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
            state.showcaseDimension === d.id
              ? "bg-amber-400 text-stone-950 font-bold"
              : "bg-stone-950 border border-stone-700 text-stone-300 hover:bg-stone-800"
          }">${d.label}</button>`
        )
        .join("");
      dimContainer.querySelectorAll("[data-dim]").forEach((b) =>
        b.addEventListener("click", () => {
          state.showcaseDimension = b.dataset.dim;
          renderShowcase();
        })
      );
    }

    const colors = ["All", "Maroon & Gold", "Light & Ivory", "Pastel & Floral", "Jewel Tones", "Dark & Noir"];
    const colorContainer = document.getElementById("showcase-colors");
    if (colorContainer) {
      colorContainer.innerHTML = colors
        .map(
          (col) => `<button type="button" data-col="${col}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
            state.showcaseColor === col
              ? "bg-amber-400 text-stone-950 font-bold"
              : "bg-stone-950 border border-stone-700 text-stone-300 hover:bg-stone-800"
          }">${col === "All" ? "All Colors" : col}</button>`
        )
        .join("");
      colorContainer.querySelectorAll("[data-col]").forEach((b) =>
        b.addEventListener("click", () => {
          state.showcaseColor = b.dataset.col;
          renderShowcase();
        })
      );
    }

    const prices = [
      { id: "All", label: "All Prices" },
      { id: "under-3500", label: "Under ₹3,500" },
      { id: "3500-5000", label: "₹3,500 – ₹5,000" },
      { id: "above-5000", label: "₹5,000+" },
    ];
    const priceContainer = document.getElementById("showcase-prices");
    if (priceContainer) {
      priceContainer.innerHTML = prices
        .map(
          (p) => `<button type="button" data-price="${p.id}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
            state.showcasePrice === p.id
              ? "bg-amber-400 text-stone-950 font-bold"
              : "bg-stone-950 border border-stone-700 text-stone-300 hover:bg-stone-800"
          }">${p.label}</button>`
        )
        .join("");
      priceContainer.querySelectorAll("[data-price]").forEach((b) =>
        b.addEventListener("click", () => {
          state.showcasePrice = b.dataset.price;
          renderShowcase();
        })
      );
    }

    const sortSel = document.getElementById("showcase-sort");
    if (sortSel && !sortSel.dataset.bound) {
      sortSel.dataset.bound = "1";
      sortSel.addEventListener("change", (e) => {
        state.showcaseSort = e.target.value;
        renderShowcaseGrid();
      });
    }

    const searchInput = document.getElementById("showcase-search");
    if (searchInput && !searchInput.dataset.bound) {
      searchInput.dataset.bound = "1";
      searchInput.addEventListener("input", (e) => {
        state.showcaseSearch = e.target.value.toLowerCase();
        renderShowcaseGrid();
      });
    }
    renderShowcaseGrid();
  }

  function renderShowcaseGrid() {
    const grid = document.getElementById("showcase-grid");
    let filtered = window.VOWCRAFT_TEMPLATES.filter((t) => {
      const matchCat = state.showcaseCategory === "All" || t.category === state.showcaseCategory;
      const matchDim = state.showcaseDimension === "All" || (t.dimension || "3d") === state.showcaseDimension;
      const matchCol = state.showcaseColor === "All" || t.colorFamily === state.showcaseColor;
      const p = Number(t.suggestedPrice || 0);
      const matchPrice =
        state.showcasePrice === "All" ||
        (state.showcasePrice === "under-3500" && p < 3500) ||
        (state.showcasePrice === "3500-5000" && p >= 3500 && p <= 5000) ||
        (state.showcasePrice === "above-5000" && p > 5000);
      const q = state.showcaseSearch;
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tg) => tg.toLowerCase().includes(q));
      return matchCat && matchDim && matchCol && matchPrice && matchQ;
    });
    if (state.showcaseSort === "price-asc") {
      filtered = [...filtered].sort((a, b) => Number(a.suggestedPrice || 0) - Number(b.suggestedPrice || 0));
    } else if (state.showcaseSort === "price-desc") {
      filtered = [...filtered].sort((a, b) => Number(b.suggestedPrice || 0) - Number(a.suggestedPrice || 0));
    }

    grid.innerHTML = filtered
      .map((t) => {
        const th = t.theme || {};
        const c = t.content || {};
        const layoutLabel = (th.layoutStyle || "royal-booklet").replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
        const isArch = ["royal-arch", "temple-gold", "split-arch"].includes(th.motif || th.layoutStyle);
        const isHero = th.layoutStyle === "split-magazine" || th.layoutStyle === "filmstrip-cinema";
        const isPass = th.layoutStyle === "boarding-pass" || th.layoutStyle === "passport-book";
        const isBento = th.layoutStyle === "minimal-grid" || th.layoutStyle === "polaroid-scrapbook";

        let visualBody = `
          <div class="p-3 rounded-xl border text-center space-y-1.5" style="border-color:${th.accent}66; background:color-mix(in srgb, ${th.bgSecondary} 75%, transparent);">
            <div class="w-12 h-14 mx-auto ${isArch ? "rounded-t-full rounded-b-lg" : "rounded-xl"} p-0.5 overflow-hidden" style="background:${th.accent};">
              <img src="${esc(c.couplePhoto || c.bridePhoto)}" class="w-full h-full object-cover ${isArch ? "rounded-t-full rounded-b-md" : "rounded-lg"}" loading="lazy">
            </div>
            <h3 class="text-lg font-bold leading-tight truncate" style="font-family:'${th.fontHeading}', serif; color:${th.accentBright};">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h3>
            <p class="text-[10px] opacity-80 truncate">${esc(c.displayDate)} • ${esc(c.city)}</p>
          </div>`;

        if (isHero) {
          visualBody = `
            <div class="relative h-32 rounded-xl overflow-hidden border" style="border-color:${th.accent}66;">
              <img src="${esc(c.couplePhoto || c.bridePhoto)}" class="w-full h-full object-cover" loading="lazy">
              <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-2.5 text-left">
                <span class="text-[8px] uppercase tracking-widest font-bold" style="color:${th.accentBright};">${esc(layoutLabel)}</span>
                <h3 class="text-base font-bold text-white leading-tight truncate" style="font-family:'${th.fontHeading}', serif;">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h3>
                <p class="text-[9px] text-white/80 truncate">${esc(c.displayDate)} • ${esc(c.city)}</p>
              </div>
            </div>`;
        } else if (isPass) {
          visualBody = `
            <div class="rounded-xl border-2 overflow-hidden text-left" style="border-color:${th.accent}; background:${th.bgSecondary};">
              <div class="px-2.5 py-1 text-[8px] font-bold uppercase tracking-widest flex justify-between" style="background:${th.accent}; color:${th.buttonText};">
                <span>${th.layoutStyle === "boarding-pass" ? "✈ BOARDING PASS" : "🛂 PASSPORT"}</span>
                <span>${esc(c.monogram)}</span>
              </div>
              <div class="p-2.5 space-y-1">
                <h3 class="text-base font-bold truncate" style="font-family:'${th.fontHeading}', serif; color:${th.accentBright};">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h3>
                <p class="text-[9px] opacity-80 truncate">DEST: ${esc(c.city)} • ${esc(c.displayDate)}</p>
              </div>
            </div>`;
        } else if (isBento) {
          visualBody = `
            <div class="grid grid-cols-2 gap-1.5 text-left">
              <div class="col-span-2 p-2 rounded-lg border text-center" style="border-color:${th.accent}55; background:${th.bgSecondary};">
                <h3 class="text-base font-bold truncate" style="font-family:'${th.fontHeading}', serif; color:${th.accentBright};">${esc(c.brideName)} &amp; ${esc(c.groomName)}</h3>
              </div>
              <div class="h-14 rounded-lg overflow-hidden border" style="border-color:${th.accent}44;">
                <img src="${esc(c.bridePhoto)}" class="w-full h-full object-cover" loading="lazy">
              </div>
              <div class="h-14 rounded-lg overflow-hidden border" style="border-color:${th.accent}44;">
                <img src="${esc(c.groomPhoto)}" class="w-full h-full object-cover" loading="lazy">
              </div>
            </div>`;
        }

        return `
      <div class="bg-stone-900/90 border border-stone-800 hover:border-amber-400/50 rounded-2xl overflow-hidden flex flex-col justify-between transition shadow-lg">
        <!-- Visual Template Card Preview -->
        <div class="p-4 relative overflow-hidden border-b border-stone-800"
             style="background:radial-gradient(circle at 50% 20%, ${th.bgSecondary}, ${th.bgPrimary}); color:${th.textPrimary};">
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <span class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider truncate"
                  style="background:${th.accent}; color:${th.buttonText};">${esc(t.badge || t.tier)}</span>
            <span class="text-xs font-bold whitespace-nowrap" style="color:${th.accentBright};">${state.settings.currency}${Number(t.suggestedPrice).toLocaleString()}</span>
          </div>
          ${visualBody}
          <div class="flex items-center gap-1.5 mt-2.5 text-[10px]">
            <span class="w-3.5 h-3.5 rounded-full border border-white/30" style="background:${th.bgPrimary};"></span>
            <span class="w-3.5 h-3.5 rounded-full border border-white/30" style="background:${th.accent};"></span>
            <span class="w-3.5 h-3.5 rounded-full border border-white/30" style="background:${th.textPrimary};"></span>
            <span class="ml-auto opacity-85 truncate font-medium">${esc(layoutLabel)} • ${t.dimension === "normal" ? "Normal" : "3D"}</span>
          </div>
        </div>

        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1">
              <h4 class="font-bold text-sm text-white truncate">${esc(t.name)}</h4>
              <span class="text-[10px] text-amber-400/90 whitespace-nowrap">${esc(th.fontHeading)}</span>
            </div>
            <p class="text-xs text-stone-300 leading-relaxed line-clamp-2">${esc(t.description)}</p>
            <div class="flex flex-wrap gap-1 mt-2">
              ${t.tags.map((tg) => `<span class="px-2 py-0.5 rounded-md bg-stone-800 text-[10px] text-stone-300">${esc(tg)}</span>`).join("")}
            </div>
          </div>

          <div class="flex gap-2 pt-1">
            <button type="button" data-tpl-preview="${t.id}" class="flex-1 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold cursor-pointer">
              👁️ Full Preview
            </button>
            <button type="button" data-tpl-select="${t.id}" class="flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold cursor-pointer">
              ✨ Select Style
            </button>
          </div>
        </div>
      </div>`;
      })
      .join("");

    grid.querySelectorAll("[data-tpl-preview]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const t = window.VOWCRAFT_TEMPLATES.find((x) => x.id === btn.dataset.tplPreview);
        if (t) openTemplatePreviewModal(t, true);
      })
    );

    grid.querySelectorAll("[data-tpl-select]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const t = window.VOWCRAFT_TEMPLATES.find((x) => x.id === btn.dataset.tplSelect);
        if (!t) return;
        const isShowcaseOnly = new URLSearchParams(window.location.search).get("showcase") === "1";
        if (isShowcaseOnly) {
          openClientRequestModal(t);
        } else {
          // Create Client Project directly and reset editor state cleanly
          const client = createClientFromTemplate(t);
          state.draftClient = null;
          state.hasUnsavedChanges = false;
          state.activeEditorTab = "tab-theme";
          state.activeClientId = client.id;
          state.mode = "studio";
          state.studioView = "editor";
          renderApp();
          showToast(`Created client project using "${t.name}"!`);
        }
      })
    );
  }

  function openTemplatePreviewModal(projectOrTemplate, isTemplate) {
    const modal = document.getElementById("modal-template-preview");
    modal.classList.remove("hidden");

    const list = isTemplate ? window.VOWCRAFT_TEMPLATES : state.clients;
    let currentIdx = Math.max(0, list.findIndex((x) => x.id === projectOrTemplate.id));

    const btnPrevTpl = document.getElementById("btn-preview-prev-tpl");
    const btnNextTpl = document.getElementById("btn-preview-next-tpl");
    const selectBtn = document.getElementById("modal-preview-select-btn");
    const title = document.getElementById("modal-preview-title");
    const mount = document.getElementById("modal-preview-mount");

    const renderCurrent = () => {
      const item = list[currentIdx] || projectOrTemplate;
      title.textContent = isTemplate
        ? `${item.name} (${currentIdx + 1}/${list.length})`
        : `${item.content?.brideName} & ${item.content?.groomName}`;

      if (state.modalRenderer) {
        state.modalRenderer.destroy();
        state.modalRenderer = null;
      }
      state.modalRenderer = window.VowCraftRenderer.mount(mount, item, {});

      if (isTemplate) {
        selectBtn.classList.remove("hidden");
        selectBtn.onclick = () => {
          closeTemplatePreviewModal();
          const isShowcaseOnly = new URLSearchParams(window.location.search).get("showcase") === "1";
          if (isShowcaseOnly) {
            openClientRequestModal(item);
          } else {
            const client = createClientFromTemplate(item);
            saveClients(client);
            state.draftClient = null;
            state.hasUnsavedChanges = false;
            state.activeEditorTab = "tab-theme";
            state.activeClientId = client.id;
            state.mode = "studio";
            state.studioView = "editor";
            renderApp();
            showToast(`Created client project using "${item.name}"!`);
          }
        };
      } else {
        selectBtn.classList.add("hidden");
      }
    };

    btnPrevTpl.onclick = () => {
      currentIdx = (currentIdx - 1 + list.length) % list.length;
      renderCurrent();
    };
    btnNextTpl.onclick = () => {
      currentIdx = (currentIdx + 1) % list.length;
      renderCurrent();
    };

    renderCurrent();
  }

  function closeTemplatePreviewModal() {
    document.getElementById("modal-template-preview").classList.add("hidden");
    if (state.modalRenderer) {
      state.modalRenderer.destroy();
      state.modalRenderer = null;
    }
  }

  function openClientRequestModal(template) {
    const modal = document.getElementById("modal-client-request");
    modal.classList.remove("hidden");
    document.getElementById("req-template-name").textContent = template.name;
    const form = document.getElementById("client-request-form");
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const client = createClientFromTemplate(template, {
        clientName: fd.get("clientName"),
        phone: fd.get("phone"),
        brideName: fd.get("brideName"),
        groomName: fd.get("groomName"),
        displayDate: fd.get("weddingDate"),
        city: fd.get("city"),
        notes: fd.get("notes"),
        status: "Inquiry",
      });
      modal.classList.add("hidden");
      form.reset();
      showToast(`Thank you! Your "${template.name}" request has been saved.`);
      const waMsg = encodeURIComponent(
        `Hi! I selected the *${template.name}* wedding invitation template.\nCouple: ${client.content.brideName} & ${client.content.groomName}\nDate: ${client.content.displayDate}\nCity: ${client.content.city}\nNotes: ${client.clientInfo.notes}`
      );
      if (confirm("Your style selection is saved! Would you like to send the details on WhatsApp as well?")) {
        window.open(`https://wa.me/?text=${waMsg}`, "_blank");
      }
    };
    document.getElementById("btn-cancel-request").onclick = () => modal.classList.add("hidden");
  }

  // =========================================================================
  // SPLIT-SCREEN STUDIO EDITOR (COMPLETE CONTROL PER CLIENT)
  // =========================================================================
  function renderEditor() {
    const saved = state.clients.find((c) => c.id === state.activeClientId);
    if (!saved) return;
    if (!state.draftClient || state.draftClient.id !== saved.id) {
      state.draftClient = deepClone(saved);
      state.hasUnsavedChanges = false;
    }
    const client = state.draftClient;

    document.getElementById("editor-client-title").textContent =
      `${client.content?.brideName || "Bride"} & ${client.content?.groomName || "Groom"}`;
    document.getElementById("editor-client-sub").textContent =
      `Slug: ?invite=${client.slug} • ${client.clientInfo?.status || "Drafting"}`;

    const saveBtn = document.getElementById("btn-editor-save");
    if (saveBtn) {
      saveBtn.textContent = state.hasUnsavedChanges ? "💾 Save & Publish *" : "💾 Save & Publish";
      saveBtn.onclick = async () => {
        saveBtn.textContent = "☁️ Saving...";
        saveBtn.disabled = true;
        const idx = state.clients.findIndex((c) => c.id === state.draftClient.id);
        if (idx !== -1) state.clients[idx] = deepClone(state.draftClient);
        idbSet(STORAGE_KEY_CLIENTS, state.clients);
        try { localStorage.setItem(STORAGE_KEY_CLIENTS, JSON.stringify(state.clients)); } catch (_) {}
        let ok = false;
        if (window.CodepilotxCloud && window.CodepilotxCloud.isReady()) {
          ok = await window.CodepilotxCloud.saveClient(state.draftClient);
        }
        // Also publish a sanitized dummy-data template into Showcase & Presets
        if (state.draftClient.templateId !== "default") {
          const dummyTpl = buildDummyTemplateFromClient(state.draftClient);
          mergeCustomTemplateIntoCatalog(dummyTpl);
          try {
            const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_CUSTOM_TPLS) || "[]");
            const idx = existing.findIndex((t) => t.id === dummyTpl.id);
            if (idx !== -1) existing[idx] = dummyTpl;
            else existing.push(dummyTpl);
            localStorage.setItem(STORAGE_KEY_CUSTOM_TPLS, JSON.stringify(existing));
          } catch (_) {}
          if (window.CodepilotxCloud && window.CodepilotxCloud.isReady()) {
            window.CodepilotxCloud.saveCustomTemplate(dummyTpl);
          }
        }
        state.hasUnsavedChanges = false;
        saveBtn.disabled = false;
        saveBtn.textContent = "💾 Save & Publish";
        const badge = document.getElementById("cloud-sync-badge");
        if (badge) badge.textContent = ok ? "☁️ Cloud Synced" : "☁️ Saved Locally";
        showToast(ok ? "✓ Saved, Published & Added as Dummy Template!" : "✓ Saved locally & Added as Template!");
      };
    }

    const toggleTopBtn = document.getElementById("btn-toggle-top-sections");
    if (toggleTopBtn && !toggleTopBtn.dataset.bound) {
      toggleTopBtn.dataset.bound = "1";
      toggleTopBtn.addEventListener("click", () => {
        const hdr = document.getElementById("app-header");
        const topbar = document.getElementById("studio-editor-topbar");
        const mainStudio = document.getElementById("view-studio");
        const isHidden = hdr?.classList.contains("hidden");
        if (isHidden) {
          hdr?.classList.remove("hidden");
          topbar?.classList.remove("hidden");
          mainStudio?.classList.remove("py-2");
          toggleTopBtn.textContent = "▲ Hide Top Bars";
        } else {
          hdr?.classList.add("hidden");
          topbar?.classList.add("hidden");
          mainStudio?.classList.add("py-2");
          toggleTopBtn.textContent = "▼ Show Top Bars";
        }
      });
    }

    const mobEdit = document.getElementById("btn-mobile-tab-edit");
    const mobPrev = document.getElementById("btn-mobile-tab-preview");
    const edLeft = document.getElementById("studio-editor-left");
    const edRight = document.getElementById("studio-editor-right");
    if (mobEdit && mobPrev && !mobEdit.dataset.bound) {
      mobEdit.dataset.bound = "1";
      mobEdit.addEventListener("click", () => {
        edLeft?.classList.remove("hidden");
        edRight?.classList.add("hidden");
        edRight?.classList.remove("flex");
        mobEdit.className = "flex-1 py-1.5 rounded-full bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer";
        mobPrev.className = "flex-1 py-1.5 rounded-full text-stone-300 font-semibold text-xs cursor-pointer";
      });
      mobPrev.addEventListener("click", () => {
        edLeft?.classList.add("hidden");
        edRight?.classList.remove("hidden");
        edRight?.classList.add("flex");
        mobPrev.className = "flex-1 py-1.5 rounded-full bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer";
        mobEdit.className = "flex-1 py-1.5 rounded-full text-stone-300 font-semibold text-xs cursor-pointer";
        mountLivePreview(getActiveClient());
      });
      window.addEventListener("resize", () => {
        if (window.innerWidth >= 1024) {
          edLeft?.classList.remove("hidden");
        }
      });
    }

    document.getElementById("btn-editor-back").onclick = () => {
      document.getElementById("app-header")?.classList.remove("hidden");
      document.getElementById("studio-editor-topbar")?.classList.remove("hidden");
      document.getElementById("view-studio")?.classList.remove("py-2");
      if (toggleTopBtn) toggleTopBtn.textContent = "▲ Hide Top Bars";
      if (state.hasUnsavedChanges && !confirm("You have unsaved changes. Discard them and go back?")) return;
      if (state.previewRenderer) {
        state.previewRenderer.destroy();
        state.previewRenderer = null;
      }
      state.draftClient = null;
      state.hasUnsavedChanges = false;
      state.studioView = "dashboard";
      renderApp();
    };

    document.getElementById("btn-editor-export").onclick = () => {
      window.VowCraftExporter.exportStandaloneHtml(getActiveClient());
    };

    document.getElementById("btn-editor-copy-link").onclick = () => {
      const c = getActiveClient();
      const url = `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(c.slug)}`;
      navigator.clipboard?.writeText(url);
      showToast("Client Guest Link copied!");
    };

    // Tabs
    const tabs = [
      { id: "tab-client", label: "1. Client & Billing" },
      { id: "tab-theme", label: "2. Style & Theme" },
      { id: "tab-couple", label: "3. Couple & Story" },
      { id: "tab-date", label: "4. Date, Scratch & Music" },
      { id: "tab-events", label: "5. Events & Gallery" },
      { id: "tab-rsvp", label: "6. RSVPs & Export" },
    ];
    const tabBar = document.getElementById("editor-tabs");
    tabBar.innerHTML = tabs
      .map(
        (t) => `
      <button type="button" data-ed-tab="${t.id}" class="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
          state.activeEditorTab === t.id
            ? "bg-amber-400 text-stone-950 font-bold"
            : "bg-stone-800 text-stone-300 hover:bg-stone-700"
        }">${t.label}</button>`
      )
      .join("");

    tabBar.querySelectorAll("[data-ed-tab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.activeEditorTab = btn.dataset.edTab;
        const tabToScreen = {
          "tab-client": "envelope",
          "tab-theme": "envelope",
          "tab-couple": "couple",
          "tab-date": "venue",
          "tab-events": "events",
          "tab-rsvp": "rsvp",
        };
        const targetId = tabToScreen[state.activeEditorTab];
        if (targetId && state.previewRenderer && Array.isArray(state.previewRenderer.screens)) {
          const idx = state.previewRenderer.screens.findIndex((s) => s.id === targetId);
          if (idx !== -1) state.previewRenderer.currentStep = idx;
        }
        renderEditor();
      })
    );

    renderEditorPanel(client);
    mountLivePreview(client);
  }

  function renderPreviewQuickNav() {
    const nav = document.getElementById("editor-preview-quick-nav");
    if (!nav) return;
    const screens = state.previewRenderer?.screens;
    const isOrigDefault = state.previewRenderer?.project?.theme?.layoutStyle === "original-default";
    const curtainBtn = `<button type="button" id="btn-preview-curtain" class="px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition bg-amber-400/20 border border-amber-400/50 text-amber-300 hover:bg-amber-400/35">🎭 Preview Curtain</button>`;
    if (!Array.isArray(screens) || !screens.length || isOrigDefault) {
      nav.innerHTML = curtainBtn;
    } else {
      const cur = state.previewRenderer.currentStep || 0;
      nav.innerHTML =
        curtainBtn +
        screens
          .map(
            (sc, idx) => `
      <button type="button" data-pnav="${idx}" class="px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition ${
              idx === cur ? "bg-amber-400 text-stone-950 font-bold" : "bg-stone-800 text-stone-300 hover:bg-stone-700"
            }">${idx + 1}. ${esc(sc.label)}</button>`
          )
          .join("");
      nav.querySelectorAll("[data-pnav]").forEach((b) =>
        b.addEventListener("click", () => {
          const idx = Number(b.dataset.pnav);
          state.previewRenderer?.goTo(idx);
          renderPreviewQuickNav();
        })
      );
    }
    document.getElementById("btn-preview-curtain")?.addEventListener("click", () => {
      const cl = getActiveClient();
      if (cl) mountLivePreview(cl, true);
    });
  }

  function mountLivePreview(client, forceAutoplay = false) {
    const mount = document.getElementById("editor-live-preview");
    const currentStep = state.previewRenderer ? state.previewRenderer.currentStep : 0;
    if (state.previewRenderer) state.previewRenderer.destroy();
    state.previewRenderer = window.VowCraftRenderer.mount(mount, client, {
      initialStep: currentStep,
      autoplay: forceAutoplay,
      onStepChange: () => renderPreviewQuickNav(),
    });
    renderPreviewQuickNav();
  }

  function updateClientAndPreview(mutator, forceAutoplay = false) {
    const client = getActiveClient();
    if (!client) return;
    mutator(client);
    state.hasUnsavedChanges = true;
    const saveBtn = document.getElementById("btn-editor-save");
    if (saveBtn) saveBtn.textContent = "💾 Save & Publish *";
    mountLivePreview(client, forceAutoplay);
    document.getElementById("editor-client-title").textContent =
      `${client.content?.brideName || "Bride"} & ${client.content?.groomName || "Groom"}`;
  }

  function renderEditorPanel(client) {
    const panel = document.getElementById("editor-panel-body");
    const info = client.clientInfo;
    const th = client.theme;
    const sec = client.sections;
    const c = client.content;

    if (state.activeEditorTab === "tab-client") {
      panel.innerHTML = `
        <div class="space-y-3">
          <div class="grid sm:grid-cols-2 gap-3">
            ${field("Client Name", "clientName", info.clientName)}
            ${field("Client Phone / WhatsApp", "phone", info.phone)}
            ${field("Unique URL Slug (?invite=...)", "slug", client.slug)}
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Project Status</label>
              <select data-bind="info.status" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${["Inquiry", "Drafting", "Client Review", "Delivered"]
                  .map((s) => `<option value="${s}" ${info.status === s ? "selected" : ""}>${s}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Package Tier</label>
              <select data-bind="packageTier" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${["Classic", "Signature", "Royal Bespoke", "VIP Custom"]
                  .concat(
                    info.packageTier && !["Classic", "Signature", "Royal Bespoke", "VIP Custom"].includes(info.packageTier)
                      ? [info.packageTier]
                      : []
                  )
                  .map((tier) => `<option value="${esc(tier)}" ${info.packageTier === tier ? "selected" : ""}>${esc(tier)}</option>`)
                  .join("")}
              </select>
            </div>
            ${field("Total Price", "price", info.price, "number")}
            ${field("Advance Paid", "advancePaid", info.advancePaid, "number")}
            ${field("Currency Symbol", "currency", info.currency || "₹")}
          </div>
          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Client Notes</label>
            <textarea data-bind="info.notes" rows="3" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(info.notes)}</textarea>
          </div>
        </div>`;
      bindInputs(panel, {
        clientName: (v) => (info.clientName = v),
        phone: (v) => (info.phone = v),
        slug: (v) => (client.slug = slugify(v)),
        "info.status": (v) => (info.status = v),
        packageTier: (v) => (info.packageTier = v),
        price: (v) => (info.price = Number(v || 0)),
        advancePaid: (v) => (info.advancePaid = Number(v || 0)),
        currency: (v) => (info.currency = v),
        "info.notes": (v) => (info.notes = v),
      });
    } else if (state.activeEditorTab === "tab-theme") {
      panel.innerHTML = `
        <div class="space-y-4">
          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Switch Base Template Preset (keeps your couple text)</label>
            <select id="ed-preset-select" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
              <option value="">-- Choose a template style preset --</option>
              ${window.VOWCRAFT_TEMPLATES.map((t) => `<option value="${t.id}" ${client.templateId === t.id ? "selected" : ""}>${esc(t.name)} (${esc(t.category)})</option>`).join("")}
            </select>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            ${colorField("Primary BG", "bgPrimary", th.bgPrimary)}
            ${colorField("Card / Surface BG", "bgSecondary", th.bgSecondary)}
            ${colorField("Outer Backdrop", "bgOuter", th.bgOuter)}
            ${colorField("Accent / Foil", "accent", th.accent)}
            ${colorField("Bright Accent", "accentBright", th.accentBright)}
            ${colorField("Text Color", "textPrimary", th.textPrimary)}
          </div>

          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Heading Font (10 Fonts)</label>
              <select data-bind="th.fontHeading" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  "Bodoni Moda",
                  "Cinzel",
                  "Cormorant Garamond",
                  "Playfair Display",
                  "Great Vibes",
                  "Alex Brush",
                  "Italiana",
                  "Marcellus",
                  "Prata",
                  "DM Serif Display",
                ]
                  .map((f) => `<option value="${f}" ${th.fontHeading === f ? "selected" : ""}>${f}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Architectural Motif (16 Styles)</label>
              <select data-bind="th.motif" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  ["royal-arch", "Royal Mughal Arch"],
                  ["minimal-hairline", "Minimalist Hairline"],
                  ["botanical", "Botanical Dashed"],
                  ["art-deco", "Art Deco Double Frame"],
                  ["temple-gold", "Temple Gold"],
                  ["editorial", "Editorial Magazine"],
                  ["glass", "Modern Glassmorphism"],
                  ["double-bevel", "Double Bevel Luxury"],
                  ["scalloped", "Scalloped Heritage"],
                  ["neon-glow", "Neon Glow Border"],
                  ["gold-corner", "Asymmetric Gold Corners"],
                  ["shadow-float", "Elevated Soft Shadow (No Border)"],
                  ["gradient-border", "Gradient Foil Rim"],
                  ["stitch-craft", "Handcrafted Dashed Stitch"],
                  ["pill-capsule", "Ultra-Rounded Pill Capsule"],
                  ["minimal-underline", "Clean Bottom Accent Rule"],
                ]
                  .map(([v, l]) => `<option value="${v}" ${th.motif === v ? "selected" : ""}>${l}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Particle Effect (11 Effects)</label>
              <select data-bind="th.particleEffect" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  ["embers", "Floating Gold Embers"],
                  ["petals", "Swaying Rose Petals"],
                  ["flowers", "5-Petal Blossoms (Flowers)"],
                  ["marigold", "Marigold Flowers"],
                  ["leafs", "Falling Botanical Leaves"],
                  ["sparkles", "4-Point Diamond Sparkles"],
                  ["stars", "5-Point Twinkling Stars"],
                  ["snow", "6-Branch Snowflakes"],
                  ["hearts", "Floating Romantic Hearts"],
                  ["confetti", "Festive Ribbon Confetti"],
                  ["fireflies", "Glowing Garden Fireflies"],
                  ["none", "Clean (None)"],
                ]
                  .map(([v, l]) => `<option value="${v}" ${th.particleEffect === v ? "selected" : ""}>${l}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Layout Architecture (22 Structures)</label>
              <select data-bind="th.layoutStyle" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  ["original-default", "Original Default (Exact Ishwar & Suzi Card)"],
                  ["royal-booklet", "Royal 7-Screen Booklet (Step-by-Step)"],
                  ["editorial-scroll", "Editorial Magazine (Continuous Scroll)"],
                  ["floral-story", "Floral Story Pills (Top Pill Tabs)"],
                  ["vip-tabbed", "VIP Luxury Pass (Bottom Icon Dock)"],
                  ["patrika-scroll", "Traditional Patrika Scroll (Formal Print)"],
                  ["boarding-pass", "First-Class Boarding Pass (Travel Ticket)"],
                  ["polaroid-scrapbook", "Retro Polaroid Scrapbook"],
                  ["split-magazine", "Full-Bleed Hero Magazine"],
                  ["neon-nightlife", "Midnight Sangeet & Cocktail Neon"],
                  ["countdown-hero", "Countdown-First Hero"],
                  ["timeline-vertical", "Vertical Milestone Timeline"],
                  ["split-arch", "Side-by-Side Arch Cards"],
                  ["minimal-grid", "Modern Bento Grid Suite"],
                  ["gatefold-reveal", "Royal Two-Panel Gatefold"],
                  ["sidebar-nav", "Left Vertical Icon Rail"],
                  ["accordion-cards", "Collapsible Accordion Sections"],
                  ["envelope-poster", "Full-Page Royal Poster"],
                  ["carousel-deck", "Horizontal Swipe Card Deck"],
                  ["newspaper-gazette", "The Wedding Gazette Newspaper"],
                  ["passport-book", "Destination Wedding Passport"],
                  ["filmstrip-cinema", "Cinema Filmstrip Frames"],
                ]
                  .map(([v, l]) => `<option value="${v}" ${(th.layoutStyle || "royal-booklet") === v ? "selected" : ""}>${l}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Card / Layout Mode (3D vs Normal)</label>
              <select data-bind="th.interactionMode" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                <option value="3d" ${(th.interactionMode || "3d") === "3d" ? "selected" : ""}>3D Interactive (Flip Cards, Shadows &amp; Depth)</option>
                <option value="3d-glass" ${th.interactionMode === "3d-glass" ? "selected" : ""}>3D Frosted Glass (Blur &amp; Elevation)</option>
                <option value="normal" ${th.interactionMode === "normal" ? "selected" : ""}>Normal Classic (Flat Cards &amp; Static Seal)</option>
                <option value="minimal-flat" ${th.interactionMode === "minimal-flat" ? "selected" : ""}>Ultra-Flat Minimal (Zero Shadows)</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Envelope / Intro Style (8 Styles)</label>
              <select data-bind="th.envelopeStyle" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  ["wax-seal", "Royal Wax Seal"],
                  ["ribbon", "Minimalist Silk Ribbon"],
                  ["gatefold", "Diamond Gatefold"],
                  ["floral-arch", "Floral Crest"],
                  ["monogram-crest", "Circular Monogram Crest"],
                  ["minimal-line", "Clean Hairline Button"],
                  ["ticket-stub", "Boarding Pass Ticket Stub"],
                  ["none", "Direct Hero Button (No Envelope)"],
                ]
                  .map(([v, l]) => `<option value="${v}" ${th.envelopeStyle === v ? "selected" : ""}>${l}</option>`)
                  .join("")}
              </select>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <label class="flex items-center gap-2 text-xs text-stone-200 cursor-pointer">
              <input type="checkbox" id="ed-is-light" ${th.isLight ? "checked" : ""}> Light Theme Mode (dark text/pills)
            </label>
          </div>

          <div class="pt-2 border-t border-stone-800">
            <p class="text-[11px] uppercase tracking-wider text-amber-400 font-bold mb-2">Toggle Invitation Screens</p>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              ${[
                ["envelope", "1. Envelope Intro"],
                ["cinemaScratch", "2. Cinema & Scratch"],
                ["couple", "3. Bride & Groom"],
                ["countdownVenue", "4. Countdown & Venue"],
                ["events", "5. Events Itinerary"],
                ["gallery", "6. Photo Gallery"],
                ["rsvp", "7. RSVP & Share"],
              ]
                .map(
                  ([k, lbl]) => `
                <label class="flex items-center gap-2 bg-stone-950 px-2.5 py-2 rounded-xl border border-stone-800 cursor-pointer">
                  <input type="checkbox" data-sec-toggle="${k}" ${sec[k] !== false ? "checked" : ""}> <span>${lbl}</span>
                </label>`
                )
                .join("")}
            </div>
          </div>
        </div>`;

      document.getElementById("ed-preset-select")?.addEventListener("change", (e) => {
        const tpl = window.VOWCRAFT_TEMPLATES.find((x) => x.id === e.target.value);
        if (!tpl) return;
        updateClientAndPreview((cl) => {
          cl.templateId = tpl.id;
          cl.theme = deepClone(tpl.theme);
        });
        renderEditorPanel(getActiveClient());
        showToast(`Applied "${tpl.name}" visual theme!`);
      });

      document.getElementById("ed-is-light")?.addEventListener("change", (e) => {
        const isLight = e.target.checked;
        updateClientAndPreview((cl) => {
          cl.theme.isLight = isLight;
          if (cl.theme.layoutStyle === "original-default") {
            cl.theme.layoutStyle = "royal-booklet";
          }
          if (isLight) {
            cl.theme.bgPrimary = "#FAF7F2";
            cl.theme.bgSecondary = "#F0EAE1";
            cl.theme.bgOuter = "#E2DACD";
            cl.theme.textPrimary = "#1F1B18";
            cl.theme.textMuted = "#5E564E";
            cl.theme.buttonText = "#FFFFFF";
          } else {
            cl.theme.bgPrimary = "#160206";
            cl.theme.bgSecondary = "#28040B";
            cl.theme.bgOuter = "#090002";
            cl.theme.textPrimary = "#FAF3E3";
            cl.theme.textMuted = "#E5D3B3";
            cl.theme.buttonText = "#160206";
          }
        });
        renderEditorPanel(getActiveClient());
        showToast(isLight ? "Switched to Light Theme!" : "Switched to Dark Theme!");
      });

      panel.querySelectorAll("[data-sec-toggle]").forEach((cb) =>
        cb.addEventListener("change", () => {
          updateClientAndPreview((cl) => {
            cl.sections[cb.dataset.secToggle] = cb.checked;
          });
        })
      );

      bindInputs(panel, {
        bgPrimary: (v) => (th.bgPrimary = v),
        bgSecondary: (v) => (th.bgSecondary = v),
        bgOuter: (v) => (th.bgOuter = v),
        accent: (v) => (th.accent = v),
        accentBright: (v) => (th.accentBright = v),
        textPrimary: (v) => (th.textPrimary = v),
        "th.fontHeading": (v) => (th.fontHeading = v),
        "th.motif": (v) => {
          th.motif = v;
          if (th.layoutStyle === "original-default") th.layoutStyle = "royal-booklet";
        },
        "th.particleEffect": (v) => {
          th.particleEffect = v;
        },
        "th.layoutStyle": (v) => (th.layoutStyle = v),
        "th.interactionMode": (v) => {
          th.interactionMode = v;
          if (th.layoutStyle === "original-default") th.layoutStyle = "royal-booklet";
        },
        "th.envelopeStyle": (v) => {
          th.envelopeStyle = v;
          if (th.layoutStyle === "original-default") th.layoutStyle = "royal-booklet";
          if (state.previewRenderer) state.previewRenderer.currentStep = 0;
        },
      });
    } else if (state.activeEditorTab === "tab-couple") {
      panel.innerHTML = `
        <div class="space-y-3">
          <div class="grid sm:grid-cols-2 gap-3">
            ${field("Bride Name", "brideName", c.brideName)}
            ${field("Groom Name", "groomName", c.groomName)}
            ${field("Bride Parents", "brideParents", c.brideParents)}
            ${field("Groom Parents", "groomParents", c.groomParents)}
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center gap-3">
              <img src="${esc(c.bridePhoto)}" class="w-12 h-14 rounded-t-full rounded-b-lg object-cover border border-amber-400/50 flex-shrink-0">
              <div class="flex-1 min-w-0">
                <p class="text-[11px] text-stone-400 mb-1">Bride Photo (Upload)</p>
                <label class="inline-block px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold cursor-pointer hover:bg-amber-400/25">
                  📷 Upload Bride Photo
                  <input type="file" id="upload-bride-photo" accept="image/*" class="hidden">
                </label>
              </div>
            </div>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center gap-3">
              <img src="${esc(c.groomPhoto)}" class="w-12 h-14 rounded-t-full rounded-b-lg object-cover border border-amber-400/50 flex-shrink-0">
              <div class="flex-1 min-w-0">
                <p class="text-[11px] text-stone-400 mb-1">Groom Photo (Upload)</p>
                <label class="inline-block px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold cursor-pointer hover:bg-amber-400/25">
                  📷 Upload Groom Photo
                  <input type="file" id="upload-groom-photo" accept="image/*" class="hidden">
                </label>
              </div>
            </div>
            <div class="sm:col-span-2 bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center gap-3">
              <img src="${esc(c.couplePhoto || (c.gallery && c.gallery[0] && c.gallery[0].url) || c.bridePhoto)}" class="w-16 h-12 rounded-xl object-cover border border-amber-400/50 flex-shrink-0">
              <div class="flex-1 min-w-0">
                <p class="text-[11px] text-stone-400 mb-1">Couple Photo Together (Used in Digital Cover &amp; Print Card)</p>
                <label class="inline-block px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold cursor-pointer hover:bg-amber-400/25">
                  📷 Upload Couple Photo (Together)
                  <input type="file" id="upload-couple-photo" accept="image/*" class="hidden">
                </label>
              </div>
            </div>
            ${field("Monogram (e.g. I & S)", "monogram", c.monogram)}
            ${field("Envelope Heading", "envelopeHeading", c.envelopeHeading)}
          </div>
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Bride Bio</label>
              <textarea data-bind="brideBio" rows="2" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(c.brideBio)}</textarea>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Groom Bio</label>
              <textarea data-bind="groomBio" rows="2" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(c.groomBio)}</textarea>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Bride Family Blessing (Flip Back)</label>
              <textarea data-bind="brideBlessing" rows="2" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(c.brideBlessing)}</textarea>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Groom Family Blessing (Flip Back)</label>
              <textarea data-bind="groomBlessing" rows="2" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(c.groomBlessing)}</textarea>
            </div>
          </div>
          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Invitation Tagline</label>
            <input type="text" data-bind="tagline" value="${esc(c.tagline)}" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
          </div>
        </div>`;

      document.getElementById("upload-couple-photo")?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const dataUrl = await compressImageFile(file);
        updateClientAndPreview((cl) => {
          cl.content.couplePhoto = dataUrl;
          cl.content.gallery = cl.content.gallery || [];
          const existingIdx = cl.content.gallery.findIndex((g) => g.id === "gal-couple-together");
          const entry = {
            id: "gal-couple-together",
            url: dataUrl,
            caption: `${cl.content.brideName || "Bride"} & ${cl.content.groomName || "Groom"}`,
            location: cl.content.city || "Together Forever",
            likes: 99,
          };
          if (existingIdx !== -1) cl.content.gallery[existingIdx] = entry;
          else cl.content.gallery.unshift(entry);
        });
        renderEditorPanel(getActiveClient());
        showToast("Couple photo uploaded & added to Gallery!");
      });

      document.getElementById("upload-bride-photo")?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const dataUrl = await compressImageFile(file);
        updateClientAndPreview((cl) => (cl.content.bridePhoto = dataUrl));
        renderEditorPanel(getActiveClient());
        showToast("Bride photo uploaded!");
      });

      document.getElementById("upload-groom-photo")?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const dataUrl = await compressImageFile(file);
        updateClientAndPreview((cl) => (cl.content.groomPhoto = dataUrl));
        renderEditorPanel(getActiveClient());
        showToast("Groom photo uploaded!");
      });

      bindInputs(panel, {
        brideName: (v) => (c.brideName = v),
        groomName: (v) => (c.groomName = v),
        brideParents: (v) => (c.brideParents = v),
        groomParents: (v) => (c.groomParents = v),
        monogram: (v) => (c.monogram = v),
        envelopeHeading: (v) => (c.envelopeHeading = v),
        brideBio: (v) => (c.brideBio = v),
        groomBio: (v) => (c.groomBio = v),
        brideBlessing: (v) => (c.brideBlessing = v),
        groomBlessing: (v) => (c.groomBlessing = v),
        tagline: (v) => (c.tagline = v),
      });
    } else if (state.activeEditorTab === "tab-date") {
      const isoDatePart = (c.weddingIso || "2027-12-16").slice(0, 10);
      panel.innerHTML = `
        <div class="space-y-3">
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Pick Wedding Date (Calendar)</label>
              <input type="date" id="ed-calendar-date" value="${esc(isoDatePart)}" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white focus:outline-none focus:border-amber-400">
            </div>
            ${field("Display Wedding Date", "displayDate", c.displayDate)}
            ${field("Countdown ISO (YYYY-MM-DDTHH:MM:SS+05:30)", "weddingIso", c.weddingIso)}
            ${field("Muhurat / Ceremony Time", "muhuratTime", c.muhuratTime)}
            ${field("City", "city", c.city)}
            ${field("Primary Venue Name", "primaryVenue", c.primaryVenue)}
            ${field("Primary Venue Address", "primaryAddress", c.primaryAddress)}
            ${field("Scratch Card Subtitle", "scratchSubtitle", c.scratchSubtitle)}
            ${field("Scratch Card Mantra / Quote", "scratchMantra", c.scratchMantra)}
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[11px] text-stone-400">Background Music (Auto-plays on open)</p>
                <p class="text-[11px] font-semibold text-stone-200 truncate">${esc(c.audioLabel || c.audioSrc || "Default Music")}</p>
              </div>
              <label class="px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold cursor-pointer whitespace-nowrap">
                🎵 Upload MP3
                <input type="file" id="upload-audio-file" accept="audio/*" class="hidden">
              </label>
            </div>
            ${field("Custom Intro Video URL (optional MP4)", "videoUrl", c.videoUrl)}
          </div>
          <div>
            <label class="block text-[11px] text-stone-400 mb-1">WhatsApp Share Message Template</label>
            <textarea data-bind="whatsappTemplate" rows="3" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(c.whatsappTemplate)}</textarea>
          </div>
        </div>`;

      document.getElementById("ed-calendar-date")?.addEventListener("change", (e) => {
        const val = e.target.value;
        if (!val) return;
        const d = new Date(val + "T10:30:00");
        const formatted = d.toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        updateClientAndPreview((cl) => {
          const timePart = (cl.content.weddingIso || "2027-12-16T10:30:00+05:30").slice(10) || "T10:30:00+05:30";
          cl.content.weddingIso = val + timePart;
          cl.content.displayDate = formatted;
        });
        renderEditorPanel(getActiveClient());
      });

      document.getElementById("upload-audio-file")?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await readAudioFile(file);
          updateClientAndPreview((cl) => {
            cl.content.audioSrc = dataUrl;
            cl.content.audioLabel = file.name;
          }, true);
          renderEditorPanel(getActiveClient());
          showToast("Music updated & saved!");
        } catch (_) {
          showToast("Could not load audio file.");
        }
      });

      bindInputs(panel, {
        displayDate: (v) => (c.displayDate = v),
        weddingIso: (v) => (c.weddingIso = v),
        muhuratTime: (v) => (c.muhuratTime = v),
        city: (v) => (c.city = v),
        primaryVenue: (v) => (c.primaryVenue = v),
        primaryAddress: (v) => (c.primaryAddress = v),
        scratchSubtitle: (v) => (c.scratchSubtitle = v),
        scratchMantra: (v) => (c.scratchMantra = v),
        videoUrl: (v) => (c.videoUrl = v),
        whatsappTemplate: (v) => (c.whatsappTemplate = v),
      });
    } else if (state.activeEditorTab === "tab-events") {
      panel.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">Events (${c.events.length})</h4>
            <button type="button" id="btn-add-event" class="px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-bold cursor-pointer">+ Add Event</button>
          </div>
          <div class="space-y-2 max-h-60 overflow-y-auto thin-scroll pr-1">
            ${c.events
              .map(
                (ev, i) => `
              <div class="bg-stone-950 border border-stone-800 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-white">${esc(ev.icon)} ${esc(ev.title)}</span>
                  <button type="button" data-del-ev="${i}" class="text-[11px] text-red-400 hover:underline cursor-pointer">Remove</button>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <input type="text" data-ev-idx="${i}" data-ev-key="title" value="${esc(ev.title)}" placeholder="Event Title" class="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                  <input type="text" data-ev-idx="${i}" data-ev-key="day" value="${esc(ev.day)}" placeholder="Day (e.g. 14 Dec)" class="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                  <input type="text" data-ev-idx="${i}" data-ev-key="dateTime" value="${esc(ev.dateTime)}" placeholder="Date & Time" class="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                  <input type="text" data-ev-idx="${i}" data-ev-key="venue" value="${esc(ev.venue)}" placeholder="Venue" class="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                  <input type="text" data-ev-idx="${i}" data-ev-key="dressCode" value="${esc(ev.dressCode)}" placeholder="Dress Code" class="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                  <input type="text" data-ev-idx="${i}" data-ev-key="icon" value="${esc(ev.icon)}" placeholder="Emoji Icon" class="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                </div>
              </div>`
              )
              .join("")}
          </div>

          <div class="flex items-center justify-between pt-2 border-t border-stone-800">
            <h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">Photo Gallery (${c.gallery.length})</h4>
            <label class="px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-bold cursor-pointer">
              📷 + Upload Photo
              <input type="file" id="btn-upload-gallery-photo" accept="image/*" multiple class="hidden">
            </label>
          </div>
          <div class="space-y-2 max-h-52 overflow-y-auto thin-scroll pr-1">
            ${c.gallery
              .map(
                (g, i) => `
              <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center gap-2">
                <img src="${esc(g.url)}" class="w-11 h-11 rounded-lg object-cover flex-shrink-0 border border-stone-700">
                <div class="grid grid-cols-2 gap-1.5 flex-1">
                  <input type="text" data-gal-idx="${i}" data-gal-key="caption" value="${esc(g.caption)}" placeholder="Caption" class="px-2 py-1.5 rounded bg-stone-900 border border-stone-700 text-[11px] text-white">
                  <input type="text" data-gal-idx="${i}" data-gal-key="location" value="${esc(g.location)}" placeholder="Location" class="px-2 py-1.5 rounded bg-stone-900 border border-stone-700 text-[11px] text-white">
                </div>
                <label class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[10px] text-amber-300 font-semibold cursor-pointer whitespace-nowrap">
                  Replace
                  <input type="file" data-gal-upload="${i}" accept="image/*" class="hidden">
                </label>
                <button type="button" data-del-gal="${i}" class="text-xs text-red-400 px-1.5 cursor-pointer">✕</button>
              </div>`
              )
              .join("")}
          </div>
        </div>`;

      document.getElementById("btn-add-event")?.addEventListener("click", () => {
        updateClientAndPreview((cl) => {
          cl.content.events.push({
            id: "ev-" + Date.now(),
            day: "Day 1",
            dateTime: "6:00 PM",
            title: "New Celebration",
            venue: cl.content.primaryVenue,
            address: cl.content.city,
            mapsUrl: "",
            dressCode: "Festive Attire",
            icon: "✨",
          });
        });
        renderEditorPanel(getActiveClient());
      });

      document.getElementById("btn-upload-gallery-photo")?.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        for (const file of files) {
          const dataUrl = await compressImageFile(file);
          updateClientAndPreview((cl) => {
            cl.content.gallery.push({
              id: "gal-" + Date.now() + Math.random().toString(36).slice(2, 5),
              url: dataUrl,
              caption: file.name.replace(/\.[^.]+$/, ""),
              location: cl.content.city || "",
              likes: 12,
            });
          });
        }
        renderEditorPanel(getActiveClient());
        showToast(`${files.length} photo(s) uploaded!`);
      });

      panel.querySelectorAll("[data-gal-upload]").forEach((inp) =>
        inp.addEventListener("change", async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const dataUrl = await compressImageFile(file);
          const idx = Number(inp.dataset.galUpload);
          updateClientAndPreview((cl) => {
            cl.content.gallery[idx].url = dataUrl;
          });
          renderEditorPanel(getActiveClient());
          showToast("Gallery photo replaced!");
        })
      );

      panel.querySelectorAll("[data-del-ev]").forEach((b) =>
        b.addEventListener("click", () => {
          updateClientAndPreview((cl) => cl.content.events.splice(Number(b.dataset.delEv), 1));
          renderEditorPanel(getActiveClient());
        })
      );
      panel.querySelectorAll("[data-del-gal]").forEach((b) =>
        b.addEventListener("click", () => {
          updateClientAndPreview((cl) => cl.content.gallery.splice(Number(b.dataset.delGal), 1));
          renderEditorPanel(getActiveClient());
        })
      );
      panel.querySelectorAll("[data-ev-idx]").forEach((inp) =>
        inp.addEventListener("input", () => {
          updateClientAndPreview((cl) => {
            cl.content.events[Number(inp.dataset.evIdx)][inp.dataset.evKey] = inp.value;
          });
        })
      );
      panel.querySelectorAll("[data-gal-idx]").forEach((inp) =>
        inp.addEventListener("input", () => {
          updateClientAndPreview((cl) => {
            cl.content.gallery[Number(inp.dataset.galIdx)][inp.dataset.galKey] = inp.value;
          });
        })
      );
    } else if (state.activeEditorTab === "tab-rsvp") {
      const rsvpKey = "vowcraft_rsvps_" + client.id;
      const rsvps = JSON.parse(localStorage.getItem(rsvpKey) || "[]");
      const guestUrl = `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(client.slug)}`;

      panel.innerHTML = `
        <div class="space-y-4">
          <div class="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-2.5">
            <h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">Client Delivery &amp; Folder Export</h4>
            <p class="text-xs text-stone-300">Save to <code class="text-amber-300">clients/${esc(client.slug)}/</code> in your GitHub repo for a clean dedicated URL (<code class="text-stone-400">.../clients/${esc(client.slug)}/</code>).</p>
            <div class="flex gap-2">
              <input type="text" readonly value="${esc(guestUrl)}" class="flex-1 px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs text-stone-300">
              <button type="button" id="tab-copy-url" class="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-white cursor-pointer">Copy</button>
            </div>
            <div class="grid sm:grid-cols-2 gap-2">
              <button type="button" id="tab-export-html" class="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs cursor-pointer">
                ⬇️ Download index.html
              </button>
              <button type="button" id="tab-export-json" class="py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-bold text-xs cursor-pointer">
                ⬇️ Download data.json
              </button>
            </div>
          </div>

          <div class="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-2">
            <h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">Guest RSVPs (${rsvps.length})</h4>
            ${
              rsvps.length
                ? rsvps
                    .map(
                      (r) => `
              <div class="p-2.5 rounded-lg bg-stone-900 border border-stone-800 text-xs">
                <div class="flex justify-between font-bold text-white">
                  <span>${esc(r.name)} (${r.guests} guests)</span>
                  <span class="text-amber-400">${esc(r.attending)}</span>
                </div>
                ${r.blessing ? `<p class="text-stone-300 italic mt-1">“${esc(r.blessing)}”</p>` : ""}
              </div>`
                    )
                    .join("")
                : `<p class="text-xs text-stone-400">No RSVPs submitted yet for this client.</p>`
            }
          </div>
        </div>`;

      document.getElementById("tab-copy-url")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(guestUrl);
        showToast("Guest URL copied!");
      });
      document.getElementById("tab-export-html")?.addEventListener("click", () => {
        window.VowCraftExporter.exportStandaloneHtml(getActiveClient());
      });
      document.getElementById("tab-export-json")?.addEventListener("click", () => {
        const c = getActiveClient();
        const blob = new Blob([JSON.stringify(c, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "data.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }
  }

  function field(label, bind, value, type = "text") {
    return `
      <div>
        <label class="block text-[11px] text-stone-400 mb-1">${esc(label)}</label>
        <input type="${type}" data-bind="${esc(bind)}" value="${esc(value)}" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white focus:outline-none focus:border-amber-400">
      </div>`;
  }

  function colorField(label, bind, value) {
    return `
      <div class="bg-stone-950 border border-stone-800 rounded-xl p-2 flex items-center gap-2 min-w-0">
        <input type="color" data-bind="${esc(bind)}" value="${esc(value || "#000000")}" class="w-8 h-8 rounded cursor-pointer bg-transparent border-0 flex-shrink-0">
        <div class="min-w-0 flex-1">
          <p class="text-[10px] text-stone-400 truncate">${esc(label)}</p>
          <p class="text-[11px] font-mono text-stone-200 truncate">${esc(value)}</p>
        </div>
      </div>`;
  }

  function bindInputs(root, handlers) {
    Object.entries(handlers).forEach(([key, fn]) => {
      const el = root.querySelector(`[data-bind="${key}"]`);
      if (!el) return;
      const evt = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evt, () => {
        updateClientAndPreview(() => fn(el.value));
        if (el.type === "color") {
          const hexLabel = el.parentElement?.querySelector(".font-mono");
          if (hexLabel) hexLabel.textContent = el.value;
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
