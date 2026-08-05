const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

if (!code.includes("ytSearch")) {
  code = `import ytSearch from 'yt-search';\n` + code;
}

if (!code.includes("/api/find-playable")) {
  const insertIndex = code.indexOf('app.get("/api/ytlyrics"');
  const playableApi = `
app.get("/api/find-playable", async (req, res) => {
  try {
    const query = req.query.q as string;
    if (!query) {
      return res.status(400).json({ error: "Query required" });
    }
    const r = await ytSearch(query + ' audio');
    // return top 5 videos to try
    res.json({ videos: r.videos.slice(0, 5).map(v => v.videoId) });
  } catch (error) {
    console.error("Error finding playable video:", error);
    res.status(500).json({ error: "Failed to find video" });
  }
});
`;
  code = code.substring(0, insertIndex) + playableApi + code.substring(insertIndex);
  fs.writeFileSync('server.ts', code);
}
