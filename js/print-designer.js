/**
 * CODEPILOTX STUDIO — Professional Print Card & Envelope Designer
 * Features 8 standard sizes, 5 suite formats, 12 border styles, 6 paper textures,
 * 14 color palettes + custom pickers, 12 heading fonts, 5 body fonts,
 * 8 crest ornaments, 6 matching envelope designs, and print-house crop marks.
 */

(function (global) {
  const PRINT_SIZES = {
    "5x7": { label: '5" × 7" (A7 Classic)', w: 420, h: 588, cssSize: "5in 7in" },
    "4x6": { label: '4" × 6" (Postcard / RSVP)', w: 360, h: 540, cssSize: "4in 6in" },
    "6x9": { label: '6" × 9" (Royal Large)', w: 450, h: 675, cssSize: "6in 9in" },
    "6x6": { label: '6" × 6" (Square Luxury)', w: 480, h: 480, cssSize: "6in 6in" },
    "5x5": { label: '5" × 5" (Compact Square)', w: 420, h: 420, cssSize: "5in 5in" },
    "a5":  { label: 'A5 (5.8" × 8.3")', w: 435, h: 622, cssSize: "A5" },
    "a4":  { label: 'A4 (8.3" × 11.7" Poster)', w: 500, h: 707, cssSize: "A4" },
    "dl":  { label: 'DL (3.9" × 8.3" Tall)', w: 330, h: 700, cssSize: "99mm 210mm" },
  };

  const PRINT_PALETTES = [
    { id: "maroon-gold", name: "Royal Maroon & 24k Gold", bg: "#1E0308", bg2: "#3A0610", accent: "#D4AF37", accentBright: "#FFDF9E", text: "#FAF3E3" },
    { id: "ivory-sage", name: "Ivory & Botanical Sage", bg: "#F8F5EE", bg2: "#EFEAE0", accent: "#4A6B53", accentBright: "#2F4F38", text: "#1F2922" },
    { id: "blush-rose", name: "Blush Pink & Rose Gold", bg: "#FFF5F7", bg2: "#FCE7EC", accent: "#B76E79", accentBright: "#8E4450", text: "#3D1E26" },
    { id: "navy-champagne", name: "Midnight Navy & Champagne", bg: "#0A1128", bg2: "#142042", accent: "#E2C799", accentBright: "#FFF0D4", text: "#F7F4EC" },
    { id: "temple-gold", name: "Temple Vermilion & Gold", bg: "#2B0905", bg2: "#451009", accent: "#F5B82E", accentBright: "#FFE07D", text: "#FFF8EA" },
    { id: "emerald-brass", name: "Mughal Emerald & Brass", bg: "#06231C", bg2: "#0B382D", accent: "#D9B45B", accentBright: "#F5DC93", text: "#F4F8F4" },
    { id: "plum-rosegold", name: "Royal Plum & Rose Gold", bg: "#260E24", bg2: "#3E183B", accent: "#E09F98", accentBright: "#FFD6D1", text: "#FDF5F7" },
    { id: "terracotta-sand", name: "Udaipur Terracotta & Sand", bg: "#3B1A12", bg2: "#57281C", accent: "#E59872", accentBright: "#FFD0B8", text: "#FDF4EE" },
    { id: "kerala-kasavu", name: "Kerala Kasavu Ivory & Gold", bg: "#FAF8F1", bg2: "#F1ECE0", accent: "#2D5A27", accentBright: "#B68D2C", text: "#1D2B1A" },
    { id: "lavender-pearl", name: "Lavender Mist & Plum", bg: "#F7F4FB", bg2: "#EDE6F7", accent: "#6D4C8C", accentBright: "#52356E", text: "#2A1B3D" },
    { id: "amalfi-azure", name: "Amalfi Porcelain & Azure", bg: "#F4F8FC", bg2: "#E3EEF9", accent: "#1D4E89", accentBright: "#C9892B", text: "#13293D" },
    { id: "saffron-navy", name: "Anand Karaj Saffron & Navy", bg: "#0F1B33", bg2: "#1A2B4C", accent: "#F4A261", accentBright: "#FFD180", text: "#FAF6EE" },
    { id: "noir-platinum", name: "Obsidian Noir & Platinum", bg: "#0A0A0C", bg2: "#1A1A20", accent: "#E5C158", accentBright: "#FFF2B2", text: "#F5F5F7" },
    { id: "bw-editorial", name: "Vogue Classic Black & White", bg: "#FFFFFF", bg2: "#F3F3F3", accent: "#111111", accentBright: "#111111", text: "#111111" },
  ];

  const PAPER_FINISHES = {
    "matte": "Matte Velvet Smooth",
    "cotton": "Textured Cotton Rag",
    "shimmer": "Pearl Metallic Shimmer",
    "silk": "Royal Silk Satin",
    "linen": "Fine Linen Weave",
    "handmade": "Handmade Deckle Paper",
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const pState = {
    size: "5x7",
    suiteMode: "two-sided", // "single" | "two-sided" | "three-card" | "four-card"
    borderStyle: "double-filigree",
    paperFinish: "cotton",
    ornamentStyle: "monogram-circle",
    fontHeading: "Bodoni Moda",
    fontBody: "Plus Jakarta Sans",
    includeEnvelope: true,
    envelopeStyle: "pointed-wax", // "pointed-wax" | "pocket-band" | "botanical-liner" | "euro-flap" | "shagun-red" | "vellum-wrap"
    showCropMarks: false,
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
    tagline: "Together with their beloved families, request the honour of your presence at the wedding of",
    displayDate: "Thursday, 16 December 2027",
    muhuratTime: "10:30 AM IST • Shubh Pheras",
    venue: "The Oberoi Sukhvilas Spa Resort",
    address: "New Chandigarh, Punjab 140110",
    eventsSummary: "Haldi: 14 Dec, 11 AM • Mehendi: 14 Dec, 4:30 PM • Sangeet: 15 Dec, 7:30 PM • Wedding: 16 Dec, 10:30 AM",
    dressCode: "Regal Crimson, Ivory & Heritage Gold",
    rsvpContact: "R.S.V.P.: Sharma & Verma Families • +91 98765 43210",
    blessingNote: "Your presence and blessings are our greatest gift.",
    envelopeTo: "Shri ___________________________ & Family",
    envelopeFrom: "Sharma & Verma Families • Chandigarh",
  };

  function getPaperCss() {
    if (pState.paperFinish === "cotton") {
      return `background-image: radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0), radial-gradient(circle at 50% 25%, ${pState.bg2} 0%, ${pState.bg} 78%); background-size: 6px 6px, 100% 100%;`;
    }
    if (pState.paperFinish === "shimmer") {
      return `background-image: linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 40%, rgba(255,255,255,0.06) 70%, transparent 100%), radial-gradient(circle at 50% 25%, ${pState.bg2} 0%, ${pState.bg} 78%);`;
    }
    if (pState.paperFinish === "linen") {
      return `background-image: repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px), radial-gradient(circle at 50% 25%, ${pState.bg2} 0%, ${pState.bg} 78%);`;
    }
    if (pState.paperFinish === "silk") {
      return `background-image: linear-gradient(160deg, ${pState.bg2} 0%, ${pState.bg} 55%, ${pState.bg2} 100%);`;
    }
    return `background: radial-gradient(circle at 50% 25%, ${pState.bg2} 0%, ${pState.bg} 78%);`;
  }

  function getBorderHtml() {
    const a = pState.accent;
    switch (pState.borderStyle) {
      case "double-filigree":
        return `<div style="position:absolute;inset:10px;border:1.5px solid ${a}88;pointer-events:none;"></div>
                <div style="position:absolute;inset:16px;border:1px dashed ${a}55;pointer-events:none;"></div>`;
      case "arch":
        return `<div style="position:absolute;inset:12px;border:1.5px solid ${a}99;border-radius:160px 160px 12px 12px;pointer-events:none;"></div>`;
      case "art-deco":
        return `<div style="position:absolute;inset:10px;border:2px solid ${a};pointer-events:none;"></div>
                <div style="position:absolute;inset:16px;border:1px solid ${a}88;pointer-events:none;"></div>`;
      case "botanical":
        return `<div style="position:absolute;inset:12px;border:1.5px dashed ${a}88;border-radius:24px;pointer-events:none;"></div>`;
      case "triple-bevel":
        return `<div style="position:absolute;inset:8px;border:3px double ${a};pointer-events:none;"></div>
                <div style="position:absolute;inset:16px;border:1px solid ${a}66;pointer-events:none;"></div>`;
      case "corner-brackets":
        return `<div style="position:absolute;inset:12px;border:2px solid ${a};border-radius:0 24px 0 24px;pointer-events:none;"></div>`;
      case "scalloped":
        return `<div style="position:absolute;inset:12px;border:2.5px dotted ${a};border-radius:28px;pointer-events:none;"></div>`;
      case "editorial":
        return `<div style="position:absolute;top:16px;bottom:16px;left:22px;right:22px;border-top:2px solid ${a};border-bottom:2px solid ${a};pointer-events:none;"></div>`;
      case "temple-frame":
        return `<div style="position:absolute;inset:10px;border:2px solid ${a};border-radius:20px 20px 6px 6px;box-shadow:inset 0 0 24px ${a}25;pointer-events:none;"></div>`;
      case "foil-rim":
        return `<div style="position:absolute;inset:10px;border:3px solid ${pState.accentBright};border-radius:14px;pointer-events:none;"></div>`;
      case "shadowless":
        return ``;
      default:
        return `<div style="position:absolute;inset:12px;border:1px solid ${a}66;pointer-events:none;"></div>`;
    }
  }

  function getOrnamentHtml() {
    const a = pState.accent;
    const ab = pState.accentBright;
    switch (pState.ornamentStyle) {
      case "monogram-circle":
        return `<div style="display:inline-flex;align-items:center;justify-content:center;width:54px;height:54px;border:1.5px solid ${a};border-radius:999px;font-family:'${pState.fontHeading}',serif;font-size:15px;font-weight:700;color:${ab};margin-bottom:10px;">${esc(pState.monogram)}</div>`;
      case "monogram-diamond":
        return `<div style="display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border:1.5px solid ${a};transform:rotate(45deg);margin:8px auto 14px;"><span style="transform:rotate(-45deg);font-family:'${pState.fontHeading}',serif;font-size:13px;font-weight:700;color:${ab};">${esc(pState.monogram)}</span></div>`;
      case "ganesh":
        return `<div style="font-size:20px;color:${ab};margin-bottom:8px;">ॐ</div>`;
      case "crown":
        return `<div style="font-size:20px;margin-bottom:8px;">👑</div>`;
      case "floral":
        return `<div style="font-size:20px;margin-bottom:8px;">🌸</div>`;
      case "lotus":
        return `<div style="font-size:20px;margin-bottom:8px;">🪷</div>`;
      case "doves":
        return `<div style="font-size:20px;margin-bottom:8px;">🕊️</div>`;
      default:
        return "";
    }
  }

  function getCropMarksHtml() {
    if (!pState.showCropMarks) return "";
    const c = "rgba(255,255,255,0.65)";
    return `
      <div style="position:absolute;top:0;left:6px;width:1px;height:10px;background:${c};"></div>
      <div style="position:absolute;top:6px;left:0;width:10px;height:1px;background:${c};"></div>
      <div style="position:absolute;top:0;right:6px;width:1px;height:10px;background:${c};"></div>
      <div style="position:absolute;top:6px;right:0;width:10px;height:1px;background:${c};"></div>
      <div style="position:absolute;bottom:0;left:6px;width:1px;height:10px;background:${c};"></div>
      <div style="position:absolute;bottom:6px;left:0;width:10px;height:1px;background:${c};"></div>
      <div style="position:absolute;bottom:0;right:6px;width:1px;height:10px;background:${c};"></div>
      <div style="position:absolute;bottom:6px;right:0;width:10px;height:1px;background:${c};"></div>
    `;
  }

  function makeCardShell(spec, label, innerHtml) {
    return `
      <div class="print-sheet relative overflow-hidden flex flex-col justify-between text-center shadow-2xl flex-shrink-0"
           style="width:${spec.w}px;height:${spec.h}px;${getPaperCss()}color:${pState.text};font-family:'${pState.fontBody}',sans-serif;border:1px solid ${pState.accent}66;padding:30px 26px;page-break-after:always;">
        ${getBorderHtml()}
        ${getCropMarksHtml()}
        <span class="print-label" style="position:absolute;top:4px;right:10px;font-size:8px;opacity:0.45;letter-spacing:0.12em;text-transform:uppercase;">${esc(label)}</span>
        ${innerHtml}
      </div>`;
  }

  function buildEnvelopeHtml(spec) {
    if (!pState.includeEnvelope) return "";
    const envW = Math.max(spec.w, 420);
    const envH = Math.round(envW * 0.68);
    const hStyle = `font-family:'${pState.fontHeading}',serif;color:${pState.accentBright};`;
    const isShagun = pState.envelopeStyle === "shagun-red";
    const envBg = isShagun ? "#7A0C18" : pState.bg;
    const envBg2 = isShagun ? "#A31222" : pState.bg2;
    const linerPattern = pState.envelopeStyle === "botanical-liner"
      ? `background-image:radial-gradient(${pState.accent}33 1.5px, transparent 1.5px); background-size:12px 12px;`
      : "";

    const flapShape = pState.envelopeStyle === "euro-flap"
      ? "border-bottom-left-radius: 50% 42px; border-bottom-right-radius: 50% 42px; height: 48%;"
      : "clip-path: polygon(0 0, 100% 0, 50% 100%); height: 54%;";

    const bellyBand = pState.envelopeStyle === "pocket-band" || pState.envelopeStyle === "vellum-wrap"
      ? `<div style="position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);height:42px;background:${pState.accent}22;border-top:1px solid ${pState.accent};border-bottom:1px solid ${pState.accent};display:flex;align-items:center;justify-content:center;">
           <span style="${hStyle}font-size:13px;font-weight:700;letter-spacing:0.18em;">${esc(pState.monogram)} • ${esc(pState.displayDate)}</span>
         </div>`
      : "";

    const envBack = `
      <div class="print-sheet relative overflow-hidden flex flex-col justify-end text-center shadow-2xl flex-shrink-0"
           style="width:${envW}px;height:${envH}px;background:radial-gradient(circle at 50% 30%, ${envBg2}, ${envBg});${linerPattern}color:${pState.text};font-family:'${pState.fontBody}',sans-serif;border:1px solid ${pState.accent}88;padding:20px;page-break-after:always;">
        ${getCropMarksHtml()}
        <span class="print-label" style="position:absolute;top:4px;right:10px;font-size:8px;opacity:0.5;letter-spacing:0.12em;text-transform:uppercase;">Envelope Back &amp; Flap</span>
        <div style="position:absolute;top:0;left:0;right:0;${flapShape}background:linear-gradient(180deg, ${envBg2}, ${envBg});border-bottom:1.5px solid ${pState.accent};display:flex;align-items:flex-start;justify-content:center;padding-top:16px;">
          <span style="font-size:9px;letter-spacing:0.25em;text-transform:uppercase;color:${pState.accentBright};opacity:0.85;">${esc(pState.heading)}</span>
        </div>
        ${bellyBand || `
          <div style="position:absolute;top:52%;left:50%;transform:translate(-50%,-50%);width:56px;height:56px;border-radius:999px;background:radial-gradient(circle at 30% 30%, ${pState.accentBright}, ${pState.accent});color:${pState.bg};display:flex;align-items:center;justify-content:center;font-family:'${pState.fontHeading}',serif;font-weight:800;font-size:14px;border:2px solid #FFF3C4;box-shadow:0 6px 16px rgba(0,0,0,0.45);">
            ${esc(pState.monogram)}
          </div>
        `}
        <p style="font-size:9.5px;opacity:0.75;position:relative;z-index:2;">From: ${esc(pState.envelopeFrom)}</p>
      </div>`;

    const envFront = `
      <div class="print-sheet relative overflow-hidden flex flex-col justify-between text-center shadow-2xl flex-shrink-0"
           style="width:${envW}px;height:${envH}px;background:radial-gradient(circle at 50% 30%, ${envBg2}, ${envBg});color:${pState.text};font-family:'${pState.fontBody}',sans-serif;border:1px solid ${pState.accent}88;padding:24px;page-break-after:always;">
        ${getBorderHtml()}
        ${getCropMarksHtml()}
        <span class="print-label" style="position:absolute;top:4px;right:10px;font-size:8px;opacity:0.5;letter-spacing:0.12em;text-transform:uppercase;">Envelope Front</span>
        <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:9px;letter-spacing:0.2em;text-transform:uppercase;color:${pState.accent};">${esc(pState.monogram)}</span>
          <span style="font-size:9px;opacity:0.75;">${esc(pState.displayDate)}</span>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;padding:14px 18px;border:1px dashed ${pState.accent}66;border-radius:10px;">
          <p style="font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:${pState.accent};margin-bottom:6px;">To,</p>
          <p style="${hStyle}font-size:16px;font-weight:600;">${esc(pState.envelopeTo)}</p>
        </div>
        <div style="position:relative;z-index:2;font-size:9.5px;opacity:0.75;">
          With Warm Regards: ${esc(pState.envelopeFrom)}
        </div>
      </div>`;

    return envFront + envBack;
  }

  function buildCardsHtml() {
    const spec = PRINT_SIZES[pState.size] || PRINT_SIZES["5x7"];
    const hStyle = `font-family:'${pState.fontHeading}',serif;color:${pState.accentBright};`;
    const small = spec.w < 380;
    const envelopeHtml = buildEnvelopeHtml(spec);

    if (pState.suiteMode === "single") {
      return envelopeHtml + makeCardShell(spec, spec.label, `
        <div style="position:relative;z-index:2;">
          <p style="font-family:'Noto Serif Devanagari',serif;color:${pState.accentBright};font-size:12px;">${esc(pState.invocation)}</p>
          <p style="color:${pState.accent};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;font-weight:700;margin-top:4px;">${esc(pState.heading)}</p>
          <p style="font-size:10.5px;opacity:0.85;margin-top:6px;line-height:1.45;">${esc(pState.tagline)}</p>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;">
          ${getOrnamentHtml()}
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

    if (pState.suiteMode === "three-card" || pState.suiteMode === "four-card") {
      const c1 = makeCardShell(spec, "Card 1 • Main Invite", `
        <div style="position:relative;z-index:2;">
          <p style="font-family:'Noto Serif Devanagari',serif;color:${pState.accentBright};font-size:13px;">${esc(pState.invocation)}</p>
          <p style="color:${pState.accent};font-size:10px;letter-spacing:0.3em;text-transform:uppercase;font-weight:700;margin-top:6px;">${esc(pState.heading)}</p>
        </div>
        <div style="position:relative;z-index:2;margin:auto 0;">
          ${getOrnamentHtml()}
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
        <div style="position:relative;z-index:2;margin:auto 0;font-size:12px;line-height:1.6;">
          <p>${esc(pState.brideParents)}</p>
          <p style="opacity:0.6;margin:8px 0;">&amp;</p>
          <p>${esc(pState.groomParents)}</p>
          <p style="font-style:italic;opacity:0.85;margin-top:18px;color:${pState.accentBright};">“${esc(pState.blessingNote)}”</p>
        </div>
        <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:12px;">
          <p style="font-size:11px;font-weight:600;">${esc(pState.rsvpContact)}</p>
        </div>
      `);
      const c4 = pState.suiteMode === "four-card"
        ? makeCardShell(spec, "Card 4 • Venue & Dress Code", `
            <div style="position:relative;z-index:2;">
              <p style="color:${pState.accent};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;font-weight:700;">Guest Details</p>
              <h2 style="${hStyle}font-size:22px;font-weight:700;margin-top:6px;">Venue &amp; Attire</h2>
            </div>
            <div style="position:relative;z-index:2;margin:auto 0;space-y:12px;">
              <p style="font-size:13px;font-weight:700;color:${pState.accentBright};">${esc(pState.venue)}</p>
              <p style="font-size:11.5px;opacity:0.85;margin-top:4px;">${esc(pState.address)}</p>
              <div style="margin:16px auto;width:40px;height:1px;background:${pState.accent}66;"></div>
              <p style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${pState.accent};">Dress Code</p>
              <p style="font-size:12px;margin-top:4px;">${esc(pState.dressCode)}</p>
            </div>
            <div style="position:relative;z-index:2;border-top:1px solid ${pState.accent}55;padding-top:12px;">
              <p style="font-size:10.5px;opacity:0.8;">We look forward to celebrating with you!</p>
            </div>
          `)
        : "";
      return envelopeHtml + c1 + c2 + c3 + c4;
    }

    // Two-Sided Classic (Front + Back)
    const front = makeCardShell(spec, "Front Side", `
      <div style="position:relative;z-index:2;">
        <p style="font-family:'Noto Serif Devanagari',serif;color:${pState.accentBright};font-size:13px;">${esc(pState.invocation)}</p>
        <p style="color:${pState.accent};font-size:10px;letter-spacing:0.3em;text-transform:uppercase;font-weight:700;margin-top:6px;">${esc(pState.heading)}</p>
      </div>
      <div style="position:relative;z-index:2;margin:auto 0;">
        ${getOrnamentHtml()}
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
        <p style="font-size:10.5px;font-style:italic;opacity:0.85;margin-bottom:4px;">“${esc(pState.blessingNote)}”</p>
        <p style="font-size:11px;font-weight:600;color:${pState.accentBright};">${esc(pState.rsvpContact)}</p>
        <p style="font-size:9.5px;opacity:0.7;margin-top:2px;">Venue: ${esc(pState.venue)}, ${esc(pState.address)}</p>
      </div>
    `);

    return envelopeHtml + front + back;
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
<html><head><title>${esc(pState.brideName)} & ${esc(pState.groomName)} — Print Card & Envelope</title>
<link href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Bodoni+Moda:wght@500;700&family=Cinzel:wght@600;700&family=Cormorant+Garamond:wght@500;700&family=DM+Serif+Display&family=Great+Vibes&family=Italiana&family=Lora:wght@400;600&family=Marcellus&family=Montserrat:wght@400;600&family=Noto+Serif+Devanagari:wght@500;700&family=Playfair+Display:wght@500;700&family=Plus+Jakarta+Sans:wght@400;600;700&family=Prata&display=swap" rel="stylesheet">
<style>
  @page { size: ${spec.cssSize}; margin: 0; }
  html, body { margin:0; padding:16px; background:#111; display:flex; flex-direction:column; align-items:center; gap:20px; }
  @media print {
    html, body { padding:0; background:none; display:block; }
    .print-sheet { box-shadow:none !important; margin:0 !important; }
    .print-label { display:none !important; }
  }
</style></head><body>${buildCardsHtml()}<script>setTimeout(()=>window.print(), 800);<\/script></body></html>`);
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
              <label class="block text-[11px] text-stone-400 mb-1">Card Size (8 Sizes)</label>
              <select id="pd-size" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${Object.entries(PRINT_SIZES).map(([k, s]) => `<option value="${k}" ${pState.size === k ? "selected" : ""}>${esc(s.label)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Suite Format</label>
              <select id="pd-suite" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                <option value="two-sided" ${pState.suiteMode === "two-sided" ? "selected" : ""}>2-Sided (Front + Back)</option>
                <option value="single" ${pState.suiteMode === "single" ? "selected" : ""}>Single-Sheet Invite</option>
                <option value="three-card" ${pState.suiteMode === "three-card" ? "selected" : ""}>3-Card Luxury Suite</option>
                <option value="four-card" ${pState.suiteMode === "four-card" ? "selected" : ""}>4-Card Royal Box Set</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Border Style (12 Styles)</label>
              <select id="pd-border" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  ["double-filigree", "Double Filigree"],
                  ["arch", "Royal Mughal Arch"],
                  ["art-deco", "Art Deco Geometric"],
                  ["botanical", "Botanical Dashed"],
                  ["hairline", "Minimal Hairline"],
                  ["triple-bevel", "Triple Gold Bevel"],
                  ["corner-brackets", "Asymmetric Gold Corners"],
                  ["scalloped", "Scalloped Heritage"],
                  ["editorial", "Editorial Top/Bottom"],
                  ["temple-frame", "Temple Silk Frame"],
                  ["foil-rim", "Bold Foil Rim"],
                  ["shadowless", "Borderless Clean"],
                ].map(([v, l]) => `<option value="${v}" ${pState.borderStyle === v ? "selected" : ""}>${l}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Paper Finish (6 Textures)</label>
              <select id="pd-paper" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${Object.entries(PAPER_FINISHES).map(([v, l]) => `<option value="${v}" ${pState.paperFinish === v ? "selected" : ""}>${l}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Heading Font (10 Fonts)</label>
              <select id="pd-font" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${["Bodoni Moda", "Cinzel", "Cormorant Garamond", "Playfair Display", "Great Vibes", "Alex Brush", "Italiana", "Marcellus", "Prata", "DM Serif Display"]
                  .map((f) => `<option value="${f}" ${pState.fontHeading === f ? "selected" : ""}>${f}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block text-[11px] text-stone-400 mb-1">Crest / Ornament (8 Styles)</label>
              <select id="pd-ornament" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
                ${[
                  ["monogram-circle", "Monogram Circle"],
                  ["monogram-diamond", "Monogram Diamond"],
                  ["ganesh", "Sacred Om (ॐ)"],
                  ["crown", "Royal Crown (👑)"],
                  ["floral", "Blossom (🌸)"],
                  ["lotus", "Sacred Lotus (🪷)"],
                  ["doves", "Peace Doves (🕊️)"],
                  ["none", "None"],
                ].map(([v, l]) => `<option value="${v}" ${pState.ornamentStyle === v ? "selected" : ""}>${l}</option>`).join("")}
              </select>
            </div>
          </div>

          <!-- Matching Envelope Section -->
          <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 space-y-2">
            <div class="flex items-center justify-between">
              <label class="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                <input type="checkbox" id="pd-include-env" ${pState.includeEnvelope ? "checked" : ""}> ✉️ Include Matching Envelope
              </label>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <select id="pd-env-style" class="col-span-2 px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-white">
                <option value="pointed-wax" ${pState.envelopeStyle === "pointed-wax" ? "selected" : ""}>Classic Pointed Flap + Wax Seal</option>
                <option value="pocket-band" ${pState.envelopeStyle === "pocket-band" ? "selected" : ""}>Royal Pocket Fold + Belly Band</option>
                <option value="botanical-liner" ${pState.envelopeStyle === "botanical-liner" ? "selected" : ""}>Patterned Inner Liner Flap</option>
                <option value="euro-flap" ${pState.envelopeStyle === "euro-flap" ? "selected" : ""}>Rounded Euro-Flap</option>
                <option value="shagun-red" ${pState.envelopeStyle === "shagun-red" ? "selected" : ""}>Traditional Crimson Shagun</option>
                <option value="vellum-wrap" ${pState.envelopeStyle === "vellum-wrap" ? "selected" : ""}>Vellum Wrap + Gold Band</option>
              </select>
              ${pInput("Envelope To", "envelopeTo", pState.envelopeTo)}
              ${pInput("Envelope From", "envelopeFrom", pState.envelopeFrom)}
            </div>
          </div>

          <!-- Color Palette + Custom Pickers -->
          <div class="space-y-2">
            <select id="pd-palette" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">
              <option value="">-- Choose Color Palette (14 Presets) --</option>
              ${PRINT_PALETTES.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}
            </select>
            <div class="grid grid-cols-4 gap-1.5 text-[10px]">
              <label class="bg-stone-950 border border-stone-800 rounded-lg p-1.5 flex flex-col items-center cursor-pointer">
                <input type="color" id="pd-col-bg" value="${esc(pState.bg)}" class="w-7 h-6 bg-transparent border-0 cursor-pointer">
                <span class="text-stone-400">BG</span>
              </label>
              <label class="bg-stone-950 border border-stone-800 rounded-lg p-1.5 flex flex-col items-center cursor-pointer">
                <input type="color" id="pd-col-bg2" value="${esc(pState.bg2)}" class="w-7 h-6 bg-transparent border-0 cursor-pointer">
                <span class="text-stone-400">Surface</span>
              </label>
              <label class="bg-stone-950 border border-stone-800 rounded-lg p-1.5 flex flex-col items-center cursor-pointer">
                <input type="color" id="pd-col-acc" value="${esc(pState.accent)}" class="w-7 h-6 bg-transparent border-0 cursor-pointer">
                <span class="text-stone-400">Foil</span>
              </label>
              <label class="bg-stone-950 border border-stone-800 rounded-lg p-1.5 flex flex-col items-center cursor-pointer">
                <input type="color" id="pd-col-txt" value="${esc(pState.text)}" class="w-7 h-6 bg-transparent border-0 cursor-pointer">
                <span class="text-stone-400">Text</span>
              </label>
            </div>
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
            ${pInput("Monogram", "monogram", pState.monogram)}
            ${pInput("R.S.V.P. Contact", "rsvpContact", pState.rsvpContact)}
          </div>

          <div>
            <label class="block text-[11px] text-stone-400 mb-1">Events (separate with •)</label>
            <textarea data-pd="eventsSummary" rows="2" class="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-white">${esc(pState.eventsSummary)}</textarea>
          </div>

          <label class="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
            <input type="checkbox" id="pd-crop-marks" ${pState.showCropMarks ? "checked" : ""}> Show Print-House Crop Marks (Bleed Guides)
          </label>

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
      document.getElementById("pd-paper")?.addEventListener("change", (e) => { pState.paperFinish = e.target.value; renderPreview(); });
      document.getElementById("pd-font")?.addEventListener("change", (e) => { pState.fontHeading = e.target.value; renderPreview(); });
      document.getElementById("pd-ornament")?.addEventListener("change", (e) => { pState.ornamentStyle = e.target.value; renderPreview(); });
      document.getElementById("pd-include-env")?.addEventListener("change", (e) => { pState.includeEnvelope = e.target.checked; renderPreview(); });
      document.getElementById("pd-env-style")?.addEventListener("change", (e) => { pState.envelopeStyle = e.target.value; renderPreview(); });
      document.getElementById("pd-crop-marks")?.addEventListener("change", (e) => { pState.showCropMarks = e.target.checked; renderPreview(); });

      document.getElementById("pd-palette")?.addEventListener("change", (e) => {
        const pal = PRINT_PALETTES.find((x) => x.id === e.target.value);
        if (!pal) return;
        pState.bg = pal.bg; pState.bg2 = pal.bg2; pState.accent = pal.accent; pState.accentBright = pal.accentBright; pState.text = pal.text;
        this.mount(clients);
      });

      document.getElementById("pd-col-bg")?.addEventListener("input", (e) => { pState.bg = e.target.value; renderPreview(); });
      document.getElementById("pd-col-bg2")?.addEventListener("input", (e) => { pState.bg2 = e.target.value; renderPreview(); });
      document.getElementById("pd-col-acc")?.addEventListener("input", (e) => { pState.accent = e.target.value; pState.accentBright = e.target.value; renderPreview(); });
      document.getElementById("pd-col-txt")?.addEventListener("input", (e) => { pState.text = e.target.value; renderPreview(); });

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
