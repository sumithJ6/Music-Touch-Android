const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const newEndpoint = `
app.get("/api/radio", async (req, res) => {
  try {
    const { track, artist } = req.query;
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: \`You are an expert music recommendation system. The user is listening to "\${track}" by "\${artist}". Provide a list of 10 similar songs (both from this artist and similar artists) that would make a great "song radio" playlist.
        Return ONLY a JSON array of strings, where each string is "Song Name by Artist Name". No markdown formatting, no code blocks, just a raw JSON array.\`
      });
      let text = response.text?.trim() || "[]";
      if (text.startsWith("\`\`\`json")) {
        text = text.replace(/\`\`\`json/g, "").replace(/\`\`\`/g, "").trim();
      } else if (text.startsWith("\`\`\`")) {
        text = text.replace(/\`\`\`/g, "").trim();
      }
      
      let suggestions = [];
      try {
        suggestions = JSON.parse(text);
      } catch (e) {
        console.error("Failed to parse AI radio suggestions:", text);
      }
      
      const tracks = [];
      for (const query of suggestions) {
         try {
            const r = await fetch(\`https://itunes.apple.com/search?term=\${encodeURIComponent(query)}&entity=song&limit=1\`);
            const d = await r.json();
            if (d.results && d.results.length > 0) {
              tracks.push(formatItunesTrack(d.results[0]));
            }
         } catch (e) {}
      }
      return res.json({ results: tracks });
    } else {
      // Fallback without AI: Just search for the artist's top songs
      const r = await fetch(\`https://itunes.apple.com/search?term=\${encodeURIComponent(artist)}&entity=song&limit=15\`);
      const d = await r.json();
      const results = d.results ? d.results.map(formatItunesTrack) : [];
      return res.json({ results: results });
    }
  } catch (err) {
    res.status(500).json({ error: "Radio failed" });
  }
});
`;

code = code.replace(/app\.get\("\/api\/ytlyrics"/, newEndpoint + '\napp.get("/api/ytlyrics"');

fs.writeFileSync('server.ts', code);
console.log("Server radio endpoint added");
