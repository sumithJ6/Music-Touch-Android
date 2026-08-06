const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const oldLyricsApi = code.substring(code.indexOf('app.get("/api/ytlyrics"'), code.indexOf('app.get("/api/version"'));

const newLyricsApi = `
app.get("/api/ytlyrics", async (req, res) => {
  try {
    const q = req.query.q;
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: \`Return ONLY the lyrics for the song: "\${q}". No intro, no outro, no additional text. Keep standard line breaks.\`
      });
      res.json({ lyrics: response.text?.trim() });
    } else {
      res.json({ lyrics: "AI not enabled for lyrics." });
    }
  } catch (e) {
    res.json({ error: "Lyrics failed" });
  }
});
`;

code = code.replace(oldLyricsApi, newLyricsApi);
fs.writeFileSync('server.ts', code);
console.log("Lyrics patched");
