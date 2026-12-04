/**
 * VOWCRAFT STUDIO — Standalone Single-File HTML Exporter
 * Generates a self-contained, client-ready HTML invitation file.
 */

window.VowCraftExporter = {
  async exportStandaloneHtml(project) {
    let html = "";
    if (project.theme?.layoutStyle === "original-default" || project.templateId === "default") {
      html = await fetch("templates/default-card.html?v=" + Date.now(), { cache: "no-store" }).then((r) => r.text());
      const safeContent = JSON.stringify(project.content || {}).replace(/<\/script>/gi, "<\\/script>");
      html = html.replace(
        /<script id="embedded-wedding-data" type="application\/json">[\s\S]*?<\/script>/,
        `<script id="embedded-wedding-data" type="application/json">\n${safeContent}\n</script>`
      );
    } else {
      // Fetch local css and renderer script so the exported file is 100% self-contained
      const ts = Date.now();
      const [cssText, rendererText] = await Promise.all([
        fetch("css/app.css?v=" + ts, { cache: "no-store" }).then((r) => r.text()),
        fetch("js/renderer.js?v=" + ts, { cache: "no-store" }).then((r) => r.text()),
      ]);

      const safeJson = JSON.stringify(project).replace(/<\/script>/gi, "<\\/script>");
      const title = `${project.content?.brideName || "Bride"} & ${project.content?.groomName || "Groom"} — Wedding Invitation`;
      const outerBg = project.theme?.bgOuter || "#090002";

      html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>${title.replace(/</g, "&lt;")}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Bodoni+Moda:ital,wght@0,500;0,700;1,500&family=Cinzel:wght@500;600;700;800&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=DM+Serif+Display:ital@0;1&family=Great+Vibes&family=Italiana&family=Marcellus&family=Noto+Serif+Devanagari:wght@500;700&family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Prata&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>
${cssText}
    body {
      background: ${outerBg};
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      overflow: hidden;
    }
    #guest-mount {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  </style>
</head>
<body>
  <div id="guest-mount"></div>
  <script id="vowcraft-client-data" type="application/json">${safeJson}<\/script>
  <script>
${rendererText}
  <\/script>
  <script>
    (function() {
      const raw = document.getElementById("vowcraft-client-data").textContent;
      const project = JSON.parse(raw);
      VowCraftRenderer.mount(document.getElementById("guest-mount"), project, {});
    })();
  <\/script>
</body>
</html>`;
    }

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (project.slug || "wedding-invitation").replace(/[^a-z0-9-_]/gi, "-").toLowerCase();
    a.href = url;
    a.download = `${slug}-invitation.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
