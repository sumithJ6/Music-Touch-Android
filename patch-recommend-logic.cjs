const fs = require('fs');

// Patch App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(/history,\s*recentActions: actions/, "history,\n            queue,\n            currentTrack,\n            recentActions: actions");
fs.writeFileSync('src/App.tsx', appCode);

// Patch server.ts
let serverCode = fs.readFileSync('server.ts', 'utf8');
const oldRecommendApi = serverCode.substring(serverCode.indexOf('app.post("/api/recommend"'), serverCode.indexOf('app.get("/api/ytlyrics"'));

const newRecommendApi = `
app.post("/api/recommend", express.json(), async (req, res) => {
  try {
    const { aiEnabled, history, queue, currentTrack, recentActions } = req.body;
    let recommendedQuery = "";

    if (aiEnabled && process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const context = recentActions.slice(0, 20).map((a: any) => {
          if (a.type === 'play') return \`Played: \${a.data.name} by \${a.data.artistName}\`;
          if (a.type === 'skip') return \`Skipped: \${a.data.name} by \${a.data.artistName}\`;
          if (a.type === 'search') return \`Searched: \${a.data}\`;
          if (a.type === 'tab') return \`Viewed tab: \${a.data}\`;
          return null;
        }).filter(Boolean).join("\\n");
        
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: \`You are an expert music recommendation system. Based on the user's recent activity, recommend ONE single track that they would love right now.
          
Recent Activity:
\${context || 'No recent activity.'}
Currently Playing: \${currentTrack ? currentTrack.name + ' by ' + (Array.isArray(currentTrack.artist) ? currentTrack.artist[0].name : currentTrack.artist.name) : 'None'}

Reply with ONLY the search query for the track, in this format: "Artist Name - Track Name audio". Do not include any other text, reasoning, or quotes.\`
        });
        recommendedQuery = response.text?.trim() || "";
      } catch (e) {
        console.error("AI recommendation failed:", e);
      }
    }

    // ML/Standard fallback
    if (!recommendedQuery) {
       // if ML, only use the songs in Queue (or currentTrack/History if queue empty)
       let referenceTracks = queue && queue.length > 0 ? queue : (currentTrack ? [currentTrack] : []);
       if (referenceTracks.length === 0 && history && history.length > 0) {
           referenceTracks = [history[0].song || history[0]];
       }
       
       const recentArtist = referenceTracks?.[0]?.artist;
       const artistName = recentArtist ? (Array.isArray(recentArtist) ? recentArtist[0].name : recentArtist.name) : "Pop";
       recommendedQuery = \`\${artistName} music audio\`;
    }

    const r = await ytSearch(recommendedQuery.replace(/['"]/g, ''));
    const videos = r.videos;
    
    // Pick first video not in history recently
    let selectedVideo = videos[0];
    for (const v of videos) {
       const isRecent = history.slice(0, 20).some((h: any) => h.videoId === v.videoId || (h.song && h.song.videoId === v.videoId));
       if (!isRecent && (!currentTrack || currentTrack.videoId !== v.videoId)) {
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

serverCode = serverCode.replace(oldRecommendApi, newRecommendApi);
fs.writeFileSync('server.ts', serverCode);

console.log("Recommend logic updated");
