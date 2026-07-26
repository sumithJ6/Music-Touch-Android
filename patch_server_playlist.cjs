const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  `console.error("AI Playlist generation error:", e);\n      res.status(500).json({ error: "Failed to generate AI playlist" });`,
  `if (e?.status === 429 || e?.message?.includes("Quota") || (e).message?.includes("429")) {
        console.warn("AI Quota exceeded. Returning empty playlist.");
        res.json({ songs: [] });
      } else {
        console.error("AI Playlist generation error:", e);
        res.status(500).json({ error: "Failed to generate AI playlist" });
      }`
);

fs.writeFileSync('server.ts', code);
