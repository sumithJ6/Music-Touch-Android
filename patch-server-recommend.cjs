const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

if (!code.includes('@google/genai')) {
  code = "import { GoogleGenAI } from '@google/genai';\n" + code;
}

const recommendApi = `
app.post("/api/recommend", express.json(), async (req, res) => {
  try {
    const { aiEnabled, history, recentActions } = req.body;
    let recommendedQuery = "";

    if (aiEnabled && process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const context = recentActions.slice(0, 20).map((a: any) => {
          if (a.type === 'play') return \`Played: \${a.data.name} by \${a.data.artistName}\`;
          if (a.type === 'skip') return \`Skipped: \${a.data.name} by \${a.data.artistName}\`;
          if (a.type === 'search') return \`Searched: \${a.data}\`;
          return null;
        }).filter(Boolean).join("\\n");
        
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: \`You are an expert music recommendation system. Based on the user's recent activity, recommend ONE single track that they would love right now.
          
Recent Activity:
\${context || 'No recent activity.'}

Reply with ONLY the search query for the track, in this format: "Artist Name - Track Name audio". Do not include any other text, reasoning, or quotes.\`
        });
        recommendedQuery = response.text?.trim() || "";
      } catch (e) {
        console.error("AI recommendation failed:", e);
      }
    }

    // ML/Standard fallback
    if (!recommendedQuery) {
       const recentArtist = history?.[0]?.artist;
       const artistName = recentArtist ? (Array.isArray(recentArtist) ? recentArtist[0].name : recentArtist.name) : "Pop";
       recommendedQuery = \`\${artistName} hit song audio\`;
    }

    const r = await ytSearch(recommendedQuery.replace(/['"]/g, ''));
    const videos = r.videos;
    
    // Pick first video not in history recently
    let selectedVideo = videos[0];
    for (const v of videos) {
       const isRecent = history.slice(0, 10).some((h: any) => h.videoId === v.videoId);
       if (!isRecent) {
           selectedVideo = v;
           break;
       }
    }

    if (selectedVideo) {
      res.json({
        song: {
          type: "video",
          videoId: selectedVideo.videoId,
          name: selectedVideo.title,
          artist: { name: selectedVideo.author?.name || "Unknown" },
          duration: selectedVideo.seconds,
          thumbnails: [ { url: selectedVideo.thumbnail, width: 300, height: 300 } ]
        }
      });
    } else {
      res.status(404).json({ error: "No recommendation found" });
    }
  } catch (error) {
    console.error("Error generating recommendation:", error);
    res.status(500).json({ error: "Failed to generate recommendation" });
  }
});
`;

const insertIndex = code.indexOf('app.get("/api/ytlyrics"');
if (insertIndex > -1) {
  code = code.substring(0, insertIndex) + recommendApi + code.substring(insertIndex);
  fs.writeFileSync('server.ts', code);
  console.log("Recommend API injected");
} else {
  console.log("Could not find insertion point");
}
