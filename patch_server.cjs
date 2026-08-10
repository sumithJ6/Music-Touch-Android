const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const target = `app.get("/api/song/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const resItunes = await fetch(\`https://itunes.apple.com/lookup?id=\${id}\`);
    const data = await resItunes.json();
    if (data.results && data.results.length > 0) {
      res.json(formatItunesTrack(data.results[0]));
    } else {
      res.status(404).json({ error: "Song not found" });
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch song" });
  }
});`;

const replacement = `app.get("/api/song/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (/^\\d+$/.test(id)) {
      const resItunes = await fetch(\`https://itunes.apple.com/lookup?id=\${id}\`);
      const data = await resItunes.json();
      if (data.results && data.results.length > 0) {
        return res.json(formatItunesTrack(data.results[0]));
      }
    }
    
    // Fallback to YouTube
    const v = await ytSearch({ videoId: id });
    if (v && v.videoId) {
      return res.json({
          type: "video",
          videoId: v.videoId,
          name: v.title,
          artist: { name: v.author?.name || "Unknown" },
          duration: v.seconds,
          thumbnails: [ { url: v.thumbnail, width: 300, height: 300 } ]
      });
    }
    res.status(404).json({ error: "Song not found" });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch song" });
  }
});`;

code = code.replace(target, replacement);
fs.writeFileSync('server.ts', code);
