const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  `console.error("AI recommendations error:", error);\n      res.status(500).json({ error: "Failed to generate AI recommendations" });`,
  `if (error?.status === 429 || error?.message?.includes("Quota") || (error).message?.includes("429")) {
        console.warn("AI Quota exceeded. Returning empty recommendations.");
        res.json({ songs: [] });
      } else {
        console.error("AI recommendations error:", error);
        res.status(500).json({ error: "Failed to generate AI recommendations" });
      }`
);

fs.writeFileSync('server.ts', code);
