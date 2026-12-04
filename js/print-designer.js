/**
 * CODEPILOTX STUDIO — Dedicated Print Card Designer
 * Purpose-built for balanced 1-sided, 2-sided (Front/Back), and 3-Card Suite
 * physical wedding cards in standard print sizes.
 */

(function (global) {
  const PRINT_SIZES = {
    "5x7": { label: '5" × 7" (A7 Classic)', w: 420, h: 588, cssSize: "5in 7in" },
    "4x6": { label: '4" × 6" (Postcard)', w: 360, h: 540, cssSize: "4in 6in" },
    "6x9": { label: '6" × 9" (Royal Large)', w: 450, h: 675, cssSize: "6in 9in" },
    "6x6": { label: '6" × 6" (Square)', w: 480, h: 480, cssSize: "6in 6in" },
    "a5":  { label: 'A5 (5.8" × 8.3")', w: 435, h: 622, cssSize: "A5" },
    "dl":  { label: 'DL (3.9" × 8.3")', w: 330, h: 700, cssSize: "99mm 210mm" },
  };

  const PRINT_PALETTES = [
    { id: "maroon-gold", name: "Royal Maroon & Gold", bg: "#1E0308", bg2: "#3A0610", accent: "#D4AF37", accentBright: "#FFDF9E", text: "#FAF3E3" },
    { id: "ivory-sage", name: "Ivory & Sage", bg: "#F8F5EE", bg2: "#EFEAE0", accent: "#4A6B53", accentBright: "#2F4F38", text: "#1F2922" },
    { id: "blush-rose", name: "Blush & Rose Gold", bg: "#FFF5F7", bg2: "#FCE7EC", accent: "#B76E79", accentBright: "#8E4450", text: "#3D1E26" },
    { id: "navy-champagne", name: "Navy & Champagne", bg: "#0A1128", bg2: "#142042", accent: "#E2C799", accentBright: "#FFF0D4", text: "#F7F4EC" },
    { id: "temple-gold", name: "Temple Vermilion", bg: "#2B0905", bg2: "#451009", accent: "#F5B82E", accentBright: "#FFE07D", text: "#FFF8EA" },
    { id: "emerald-brass", name: "Emerald & Brass", bg: "#06231C", bg2: "#0B382D", accent: "#D9B45B", accentBright: "#F5DC93", text: "#F4F8F4" },
    { id: "bw-editorial", name: "Classic Black & White", bg: "#FFFFFF", bg2: "#F4F4F4", accent: "#111111", accentBright: "#111111", text: "#111111" },
  ];

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const pState = {
    size: "5x7",
    suiteMode: "two-sided", // "single" | "two-sided" | "three-card"
    borderStyle: "double-filigree", // "double-filigree" | "arch" | "hairline" | "art-deco" | "botanical"
    fontHeading: "Bodoni Moda",
    bg: "#1E0308",
    bg2: "#3A0610",
    accent: "#D4AF37",
    accentBright: "#FFDF9E",
    text: "#FAF3E3",
    invocation: "॥ श्री गणेशाय नमः ॥",
    heading: "Shubh Vivaah",
    monogram: "I & S",
    brideName: "Ishwar",
    groomName: "Suzi (Sakshi)",
    brideParents: "D/o Mr. Rajesh & Mrs. Sunita Sharma",
    groomParents: "S/o Mr. Madan Lal & Mrs. Pinky Devi",
    tagline: "Together with their families, request the honour of your presence at the wedding of",
    displayDate: "Thursday, 16 December 2027",
    muhuratTime: "10:30 AM IST • Shubh Pheras",
    venue: "The Oberoi Sukhvilas Spa Resort",
    address: "New Chandigarh, Punjab 140110",
    eventsSummary: "Haldi: 14 Dec, 11 AM • Sangeet: 15 Dec, 7:30 PM • Wedding: 16 Dec, 10:30 AM • Reception: 16 Dec, 8 PM",
    rsvpContact: "R.S.V.P.: Sharma & Verma Families • +91 98765 43210",
    blessingNote: "Your presence and blessings are our greatest gift.",
  };

  function getBorderHtml() {
    if (pState.borderStyle === "double-filigree") {
      return `<div style="position:absolute;inset:10px;border:1.5px solid ${pState.accent}88;pointer-events:none;"></div>
              <div style="position:absolute;inset:16px;border:1px dashed ${pState.accent}55;pointer-events:none;"></div>`;
    }
    if (pState.borderStyle === "arch") {
      return `<div style="position:absolute;inset:12px;border:1.5px solid ${pState.accent}99;border-radius:160px 160px 12px 12px;pointer-events:none;"></div>`;
    }
    if (pState.borderStyle === "art-deco") {
      return `<div style="position:absolute;inset:10px;border:2px solid ${pState.accent};pointer-events:none;"></div>
              <div style="position:absolute;inset:16px;border:1px solid ${pState.accent}88;pointer-events:none;"></div>`;
    }
    if (pState.borderStyle === "botanical") {
      return `<div style="position:absolute;inset:12px;border:1.5px dashed ${pState.accent}88;border-radius:24px;pointer-events:none;"></div>`;
    }
    return `<div style="position:absolute;inset:12px;border:1px solid ${pState.accent}66;pointer-events:none;"></div>`;
  }

  function makeCardShell(spec, label, innerHtml) {
    return `
      <div class="print-sheet relative overflow-hidden flex flex-col justify-between text-center shadow-2xl flex-shrink-0"
           style="width:${spec.w}px;height:${spec.h}px;background:radial-gradient(circle at 50% 25%, ${pState.bg2} 0%, ${pState.bg} 78%);color:${pState.text};font-family:'Plus Jakarta Sans',sans-serif;border:1px solid ${pState.accent}66;padding:30px 26px;page-break-after:always;">
        ${getBorderHtml()}
        <span class="print-label" style="position:absolute;top:4px;right:10px;font-size:8px;opacity:0.45;letter-spacing:0.12em;text-transform:uppercase;">${esc(label)}</span>
        ${innerHtml}
      </div>`;
  }

  function buildCardsHtml() {
    const spec = PRINT_SIZES[pState.size] || PRINT_SIZES["5x7"];
    const hStyle = `font-family:'${pState.fontHeading}',serif;color:${pState.accentBright};`;
    const small = spec.w < 380;

    if (pState.suiteMode === "single") {
      return makeCardShell(spec, spec.label, `
        <div style="position:relative;z-index:2;">
          <p style="font-family:'Noto Serif Devanagari',serif;color:${pState.accentBright};font-size:12px;">${esc(pState.invocation)}</p>
          <p style="color:${pState.accent};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;font-weight:700;margin-top:4px;">${esc(pState.heading)}</p>
          <p style="font-size:10.5px;opacity:0.85;margin-top:6px;line-height:1.45;">${esc(pState.tagline)}</p>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;">
          <h1 style="${hStyle}font-size:${small ? 26 : 32}px;font-weight:700;line-height:1.15;">${esc(pState.brideName)}<br><span style="font-size:16px;opacity:0.75;">&amp;</span><br>${esc(pState.groomName)}</h1>
          <p style="font-size:10.5px;opacity:0.85;margin-top:6px;">${esc(pState.brideParents)}</p>
          <p style="font-size:10.5px;opacity:0.85;margin-top:2px;">${esc(pState.groomParents)}</p>
        </div>
        <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:12px;">
          <p style="font-size:12.5px;font-weight:700;color:${pState.accentBright};">${esc(pState.displayDate)}</p>
          <p style="font-size:11px;opacity:0.9;margin-top:2px;">${esc(pState.muhuratTime)}</p>
          <p style="font-size:11.5px;font-weight:600;margin-top:6px;">${esc(pState.venue)}</p>
          <p style="font-size:10px;opacity:0.75;">${esc(pState.address)}</p>
          <p style="font-size:9.5px;opacity:0.75;margin-top:8px;">${esc(pState.rsvpContact)}</p>
        </div>
      `);
    }

    if (pState.suiteMode === "three-card") {
      const c1 = makeCardShell(spec, "Card 1 • Main Invite", `
        <div style="position:relative;z-index:2;">
          <p style="font-family:'Noto Serif Devanagari',serif;color:${pState.accentBright};font-size:13px;">${esc(pState.invocation)}</p>
          <p style="color:${pState.accent};font-size:10px;letter-spacing:0.3em;text-transform:uppercase;font-weight:700;margin-top:6px;">${esc(pState.heading)}</p>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;">
          <div style="display:inline-block;padding:6px 16px;border:1px solid ${pState.accent};border-radius:999px;font-size:12px;font-weight:700;color:${pState.accentBright};margin-bottom:12px;">${esc(pState.monogram)}</div>
          <p style="font-size:11px;opacity:0.85;margin-bottom:8px;">${esc(pState.tagline)}</p>
          <h1 style="${hStyle}font-size:${small ? 28 : 36}px;font-weight:700;line-height:1.15;">${esc(pState.brideName)}<br><span style="font-size:18px;opacity:0.75;">&amp;</span><br>${esc(pState.groomName)}</h1>
        </div>
        <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:12px;">
          <p style="font-size:13px;font-weight:700;color:${pState.accentBright};">${esc(pState.displayDate)}</p>
          <p style="font-size:11px;opacity:0.85;margin-top:2px;">${esc(pState.venue)} • ${esc(pState.address)}</p>
        </div>
      `);
      const c2 = makeCardShell(spec, "Card 2 • Programme", `
        <div style="position:relative;z-index:2;">
          <p style="color:${pState.accent};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;font-weight:700;">Wedding Programme</p>
          <h2 style="${hStyle}font-size:24px;font-weight:700;margin-top:4px;">Celebrations</h2>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;display:flex;flex-direction:column;gap:10px;">
          ${pState.eventsSummary.split("•").map((item) => `
            <div style="padding:10px 12px;border:1px solid ${pState.accent}44;border-radius:8px;font-size:11.5px;line-height:1.4;">
              ${esc(item.trim())}
            </div>
          `).join("")}
        </div>
        <div style="position:relative;z-index:2;">
          <p style="font-size:11px;font-weight:600;color:${pState.accentBright};">${esc(pState.muhuratTime)}</p>
          <p style="font-size:10px;opacity:0.75;margin-top:2px;">${esc(pState.venue)}</p>
        </div>
      `);
      const c3 = makeCardShell(spec, "Card 3 • Compliments & RSVP", `
        <div style="position:relative;z-index:2;">
          <p style="color:${pState.accent};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;font-weight:700;">With Best Compliments</p>
          <h2 style="${hStyle}font-size:22px;font-weight:700;margin-top:6px;">Our Families</h2>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;space-y:10px;font-size:12px;line-height:1.6;">
          <p>${esc(pState.brideParents)}</p>
          <p style="opacity:0.6;margin:8px 0;">&amp;</p>
          <p>${esc(pState.groomParents)}</p>
          <p style="font-style:italic;opacity:0.85;margin-top:18px;color:${pState.accentBright};">“${esc(pState.blessingNote)}”</p>
        </div>
        <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:12px;">
          <p style="font-size:11px;font-weight:600;">${esc(pState.rsvpContact)}</p>
        </div>
      `);
      return c1 + c2 + c3;
    }

    // Default: Two-Sided Classic (Front + Back)
    const front = makeCardShell(spec, "Front Side", `
      <div style="position:relative;z-index:2;">
        <p style="font-family:'Noto Serif Devanagari',serif;color:${pState.accentBright};font-size:13px;">${esc(pState.invocation)}</p>
        <p style="color:${pState.accent};font-size:10px;letter-spacing:0.3em;text-transform:uppercase;font-weight:700;margin-top:6px;">${esc(pState.heading)}</p>
      </div>
      <div style="position:relative;z-index:2;margin:auto 0;">
        <div style="display:inline-block;padding:6px 16px;border:1px solid ${pState.accent};border-radius:999px;font-size:12px;font-weight:700;color:${pState.accentBright};margin-bottom:14px;">${esc(pState.monogram)}</div>
        <p style="font-size:11px;opacity:0.85;max-width:90%;margin:0 auto 10px;">${esc(pState.tagline)}</p>
        <h1 style="${hStyle}font-size:${small ? 28 : 36}px;font-weight:700;line-height:1.15;">${esc(pState.brideName)}<br><span style="font-size:18px;opacity:0.75;">&amp;</span><br>${esc(pState.groomName)}</h1>
      </div>
      <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:12px;">
        <p style="font-size:13px;font-weight:700;color:${pState.accentBright};">${esc(pState.displayDate)}</p>
        <p style="font-size:11px;opacity:0.9;margin-top:2px;">${esc(pState.muhuratTime)}</p>
        <p style="font-size:11.5px;font-weight:600;margin-top:6px;">${esc(pState.venue)}</p>
      </div>
    `);

    const back = makeCardShell(spec, "Back Side", `
      <div style="position:relative;z-index:2;">
        <p style="color:${pState.accent};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;font-weight:700;">With Blessings Of</p>
        <p style="font-size:11.5px;margin-top:6px;line-height:1.5;">${esc(pState.brideParents)}<br>${esc(pState.groomParents)}</p>
      </div>
      <div style="position:relative;z-index:2;margin:auto 0;display:flex;flex-direction:column;gap:8px;">
        <p style="color:${pState.accentBright};font-size:10px;letter-spacing:0.25em;text-transform:uppercase;font-weight:700;margin-bottom:2px;">Programme</p>
        ${pState.eventsSummary.split("•").map((item) => `
          <div style="padding:7px 10px;border:1px solid ${pState.accent}44;border-radius:6px;font-size:11px;">
            ${esc(item.trim())}
          </div>
        `).join("")}
      </div>
      <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:10px;">
        <p style="font-size:10.5px;italic;opacity:0.85;margin-bottom:4px;">“${esc(pState.blessingNote)}”</p>
        <p style="font-size:11px;font-weight:600;color:${pState.accentBright};">${esc(pState.rsvpContact)}</p>
        <p style="font-size:9.5px;opacity:0.7;margin-top:2px;">Venue: ${esc(pState.venue)}, ${esc(pState.address)}</p>
      </div>
    `);

    return front + back;
  }

  function renderPreview() {
    const mount = document.getElementById("print-designer-preview");
    if (!mount) return;
    mount.innerHTML = `<div class="flex flex-wrap items-start justify-center gap-6">${buildCardsHtml()}</div>`;
  }

  function printNow() {
    const spec = PRINT_SIZES[pState.size] || PRINT_SIZES["5x7"];
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html><head><title>${esc(pState.brideName)} & ${esc(pState.groomName)} — Print Card</title>
<link href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Bodoni+Moda:wght@500;700&family=Cinzel:wght@600;700&family=Cormorant+Garamond:wght@500;700&family=DM+Serif+Display&family=Great+Vibes&family=Italiana&family=Marcellus&family=Noto+Serif+Devanagari:wght@500;700&family=Playfair+Display:wght@500;700&family=Plus+Jakarta+Sans:wght@400;600;700&family=Prata&display=swap" rel="stylesheet">
<style>
  @page { size: ${spec.cssSize}; margin: 0; }
  html, body { margin:0; padding:16px; background:#111; display:flex; flex-direction:column; align-items:center; gap:20px; }
  @media print {
    html, body { padding:0; background:none; display:block; }
    .print-sheet { box-shadow:none !important; margin:0 !important; }
    .print-label { display:none !important; }
  }
</style></head><body>${buildCardsHtml()}<script>setTimeout(()=>window.print(), 700);<\/script></body></html>`);
    win.document.close();
  }

  global.CodepilotxPrintDesigner = {
    mount(clients = []) {
      const root = document.getElementById("print-designer-controls");
      if (!root) return;

      root.innerHTML = `
        <div class="space-y-3">
          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Import Details From Client</label>
            <select id="pd-client-import" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
              <option value="">-- Load existing client details --</option>
              ${clients.map((c) => `<option value="${esc(c.id)}">${esc(c.content?.brideName)} &amp; ${esc(c.content?.groomName)}</option>`).join("")}
            </select>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Card Size</label>
              <select id="pd-size" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${Object.entries(PRINT_SIZES).map(([k, s]) => `<option value="${k}" ${pState.size === k ? "selected" : ""}>${esc(s.label)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Card Format</label>
              <select id="pd-suite" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                <option value="two-sided" ${pState.suiteMode === "two-sided" ? "selected" : ""}>2-Sided (Front + Back)</option>
                <option value="single" ${pState.suiteMode === "single" ? "selected" : ""}>Single-Sheet Invite</option>
                <option value="three-card" ${pState.suiteMode === "three-card" ? "selected" : ""}>3-Card Luxury Suite</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Border Style</label>
              <select id="pd-border" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                <option value="double-filigree" ${pState.borderStyle === "double-filigree" ? "selected" : ""}>Double Filigree</option>
                <option value="arch" ${pState.borderStyle === "arch" ? "selected" : ""}>Royal Arch</option>
                <option value="art-deco" ${pState.borderStyle === "art-deco" ? "selected" : ""}>Art Deco</option>
                <option value="botanical" ${pState.borderStyle === "botanical" ? "selected" : ""}>Botanical Dashed</option>
                <option value="hairline" ${pState.borderStyle === "hairline" ? "selected" : ""}>Minimal Hairline</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Heading Font</label>
              <select id="pd-font" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${["Bodoni Moda", "Cinzel", "Cormorant Garamond", "Playfair Display", "Great Vibes", "Alex Brush", "Italiana", "Marcellus", "Prata", "DM Serif Display"]
                  .map((f) => `<option value="${f}" ${pState.fontHeading === f ? "selected" : ""}>${f}</option>`).join("")}
              </select>
            </div>
          </div>

          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Color Palette</label>
            <select id="pd-palette" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
              <option value="">-- Choose Color Palette --</option>
              ${PRINT_PALETTES.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}
            </select>
          </div>

          <div class="grid grid-cols-2 gap-2">
            ${pInput("Bride Name", "brideName", pState.brideName)}
            ${pInput("Groom Name", "groomName", pState.groomName)}
            ${pInput("Bride Parents", "brideParents", pState.brideParents)}
            ${pInput("Groom Parents", "groomParents", pState.groomParents)}
            ${pInput("Display Date", "displayDate", pState.displayDate)}
            ${pInput("Muhurat Time", "muhuratTime", pState.muhuratTime)}
            ${pInput("Venue Name", "venue", pState.venue)}
            ${pInput("Address / City", "address", pState.address)}
            ${pInput("Heading", "heading", pState.heading)}
            ${pInput("R.S.V.P. Contact", "rsvpContact", pState.rsvpContact)}
          </div>

          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Events (separate with •)</label>
            <textarea data-pd="eventsSummary" rows="2" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(pState.eventsSummary)}</textarea>
          </div>

          <button type="button" id="pd-btn-print" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs cursor-pointer">
            🖨️ Print / Save Print-Ready PDF
          </button>
        </div>
      `;

      document.getElementById("pd-client-import")?.addEventListener("change", (e) => {
        const cl = clients.find((x) => x.id === e.target.value);
        if (!cl) return;
        const c = cl.content || {};
        pState.brideName = c.brideName || pState.brideName;
        pState.groomName = c.groomName || pState.groomName;
        pState.brideParents = c.brideParents || pState.brideParents;
        pState.groomParents = c.groomParents || pState.groomParents;
        pState.displayDate = c.displayDate || pState.displayDate;
        pState.muhuratTime = c.muhuratTime || pState.muhuratTime;
        pState.venue = c.primaryVenue || pState.venue;
        pState.address = c.primaryAddress || c.city || pState.address;
        pState.monogram = c.monogram || pState.monogram;
        if (Array.isArray(c.events) && c.events.length) {
          pState.eventsSummary = c.events.map((ev) => `${ev.title}: ${ev.dateTime}`).join(" • ");
        }
        if (cl.theme) {
          pState.bg = cl.theme.bgPrimary || pState.bg;
          pState.bg2 = cl.theme.bgSecondary || pState.bg2;
          pState.accent = cl.theme.accent || pState.accent;
          pState.accentBright = cl.theme.accentBright || pState.accentBright;
          pState.text = cl.theme.textPrimary || pState.text;
          pState.fontHeading = cl.theme.fontHeading || pState.fontHeading;
        }
        this.mount(clients);
      });

      document.getElementById("pd-size")?.addEventListener("change", (e) => { pState.size = e.target.value; renderPreview(); });
      document.getElementById("pd-suite")?.addEventListener("change", (e) => { pState.suiteMode = e.target.value; renderPreview(); });
      document.getElementById("pd-border")?.addEventListener("change", (e) => { pState.borderStyle = e.target.value; renderPreview(); });
      document.getElementById("pd-font")?.addEventListener("change", (e) => { pState.fontHeading = e.target.value; renderPreview(); });
      document.getElementById("pd-palette")?.addEventListener("change", (e) => {
        const pal = PRINT_PALETTES.find((x) => x.id === e.target.value);
        if (!pal) return;
        pState.bg = pal.bg; pState.bg2 = pal.bg2; pState.accent = pal.accent; pState.accentBright = pal.accentBright; pState.text = pal.text;
        renderPreview();
      });
      root.querySelectorAll("[data-pd]").forEach((inp) => {
        inp.addEventListener("input", () => {
          pState[inp.dataset.pd] = inp.value;
          renderPreview();
        });
      });
      document.getElementById("pd-btn-print")?.addEventListener("click", printNow);

      renderPreview();
    },
  };

  function pInput(label, key, val) {
    return `
      <div>
        <label class="block text-[11px] text-stone-400 mb-1">${esc(label)}</label>
        <input type="text" data-pd="${esc(key)}" value="${esc(val)}" class="w-full px-3 py-1.5 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
      </div>`;
  }
})(window);
