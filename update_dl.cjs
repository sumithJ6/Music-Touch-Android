const fs = require('fs');

let serverBody = fs.readFileSync('server.ts', 'utf8');

const oldDownload = `  // Download Audio Endpoint using Cobalt API for resilience
  app.get("/api/download", async (req, res) => {
    try {
      const videoId = req.query.videoId as string;
      const title = req.query.title as string || 'audio';
      if (!videoId) {
        res.status(400).json({ error: "Missing videoId parameter" });
        return;
      }

      const ytUrl = \`https://www.youtube.com/watch?v=\${videoId}\`;
      
      // Try Cobalt first as it bypasses youtube signatures reliably
      try {
        const cobaltRes = await fetch("https://cobalt-api.kwiatekit.com/api/json", {
          method: "POST",
          headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            url: ytUrl,
            audioFormat: "mp3",
            isAudioOnly: true
          })
        });

        if (cobaltRes.ok) {
           const cobaltData = await cobaltRes.json();
           if (cobaltData && cobaltData.url) {
             const audioRes = await fetch(cobaltData.url);
             if (audioRes.ok) {
                res.header("Content-Disposition", \`attachment; filename="\${encodeURIComponent(title)}.mp3"\`);
                res.header("Content-Type", "audio/mpeg");
                const arrayBuffer = await audioRes.arrayBuffer();
                res.send(Buffer.from(arrayBuffer));
                return;
             }
           }
        }
      } catch (e) {
        console.error("Cobalt fallback failed, attempting ytdl-core...", e);
      }

      // Fallback to ytdl-core
      const ytdl = await import("@distube/ytdl-core");
      res.header("Content-Disposition", \`attachment; filename="\${encodeURIComponent(title)}.mp3"\`);
      res.header("Content-Type", "audio/mpeg");
      ytdl.default(ytUrl, { filter: "audioonly", quality: "highestaudio" }).pipe(res);

    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ error: "Failed to download audio" });
    }
  });`;

const newDownload = `  // Robust Audio Download via Piped API & fallback to ytdl-core
  app.get("/api/download", async (req, res) => {
    try {
      const videoId = req.query.videoId as string;
      const title = req.query.title as string || 'audio';
      if (!videoId) {
        res.status(400).json({ error: "Missing videoId parameter" });
        return;
      }

      res.header("Content-Disposition", \`attachment; filename="\${encodeURIComponent(title)}.mp3"\`);
      res.header("Content-Type", "audio/mpeg");

      try {
         const pipedRes = await fetch(\`https://pipedapi.kavin.rocks/streams/\${videoId}\`);
         if (pipedRes.ok) {
             const pipedData = await pipedRes.json();
             if (pipedData && pipedData.audioStreams && pipedData.audioStreams.length > 0) {
                 const bestAudio = pipedData.audioStreams.sort((a, b) => b.bitrate - a.bitrate)[0];
                 const audioRes = await fetch(bestAudio.url);
                 if (audioRes.ok) {
                     res.send(Buffer.from(await audioRes.arrayBuffer()));
                     return;
                 }
             }
         }
      } catch(e) {
         console.warn("Piped fallback failed", e);
      }

      // Fallback to ytdl-core if Piped API fails
      const ytUrl = \`https://www.youtube.com/watch?v=\${videoId}\`;
      const ytdl = await import("@distube/ytdl-core");
      ytdl.default(ytUrl, { filter: "audioonly", quality: "highestaudio" }).pipe(res);
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ error: "Failed to download audio" });
    }
  });`;

serverBody = serverBody.replace(oldDownload, newDownload);
fs.writeFileSync('server.ts', serverBody);
