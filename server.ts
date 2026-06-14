import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import YTMusic from "ytmusic-api";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize YTMusic API
  const ytmusic = new YTMusic();
  try {
    await ytmusic.initialize();
    console.log("YTMusic API initialized successfully");
  } catch (error) {
    console.error("Failed to initialize YTMusic:", error);
  }

  // --- API Routes ---
  
  // Search endpoint
  app.get("/api/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
         res.status(400).json({ error: "Missing query parameter 'q'" });
         return;
      }
      // ytmusic API's searchSongs currently has a bug where it fails to parse videoIds due to YouTube API changes.
      // However, searchVideos retrieves the exact same catalog with valid videoIds.
      const results = await ytmusic.searchVideos(query);
      res.json(results);
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Failed to search YT Music" });
    }
  });

  // Search playlists endpoint
  app.get("/api/search/playlists", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
         res.status(400).json({ error: "Missing query parameter 'q'" });
         return;
      }
      const results = await ytmusic.searchPlaylists(query);
      res.json(results);
    } catch (error) {
      console.error("Search playlists error:", error);
      res.status(500).json({ error: "Failed to search playlists" });
    }
  });

  // Get playlist songs endpoint
  app.get("/api/playlist/:id/songs", async (req, res) => {
    try {
      const id = req.params.id;
      if (!id) {
         res.status(400).json({ error: "Missing playlist id" });
         return;
      }
      const results = await ytmusic.getPlaylistVideos(id);
      res.json(results);
    } catch (error) {
      console.error("Fetch playlist songs error:", error);
      res.status(500).json({ error: "Failed to fetch playlist songs" });
    }
  });

  // Get search suggestions
  app.get("/api/suggestions", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
         res.status(400).json({ error: "Missing query parameter 'q'" });
         return;
      }
      const suggestions = await ytmusic.getSearchSuggestions(query);
      res.json(suggestions);
    } catch (error) {
      console.error("Suggestions error:", error);
      res.status(500).json({ error: "Failed to get suggestions" });
    }
  });

  // Generate related songs using Gemini API
  app.post("/api/gemini/related-songs", express.json(), async (req, res) => {
    try {
      const { currentSong } = req.body;
      if (!currentSong) {
        res.status(400).json({ error: "Missing currentSong" });
        return;
      }
      
      const { GoogleGenAI, Type } = await import("@google/genai");
      
      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a list of 5 related songs that have a similar vibe to "${currentSong.name}" by "${currentSong.artist}". Do not include the original song.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                query: {
                  type: Type.STRING,
                  description: "The name of the song followed by the artist name, e.g. 'Song Name Artist Name'. Use a very clear and distinct search query."
                }
              },
              required: ["query"]
            }
          }
        }
      });
      
      let relatedQueries: { query: string }[] = [];
      try {
         relatedQueries = JSON.parse(response.text?.trim() || "[]");
      } catch (e) {
         console.error("Failed to parse gemini response", e);
      }
      
      // Now search YTMusic for each query to get actual playable songs
      const relatedSongs = [];
      for (const reqQuery of relatedQueries) {
         try {
           const results = await ytmusic.searchVideos(reqQuery.query);
           if (results && results.length > 0) {
             relatedSongs.push(results[0]);
           }
         } catch (e) {
           console.error("Failed to search ytmusic for related song:", reqQuery, e);
         }
      }
      
      res.json({ songs: relatedSongs });
    } catch (error) {
      console.error("Gemini related songs error:", error);
      res.status(500).json({ error: "Failed to generate related songs" });
    }
  });

  // Get Lyrics from LRCLib
  app.get("/api/lyrics", async (req, res) => {
    try {
      const track = req.query.track as string;
      const artist = req.query.artist as string;
      if (!track || !artist) {
         res.status(400).json({ error: "Missing track or artist parameter" });
         return;
      }
      const url = new URL("https://lrclib.net/api/search");
      url.searchParams.append("track_name", track);
      url.searchParams.append("artist_name", artist);
      
      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'Music Touch Player (shadowfighter6480@gmail.com)'
        }
      });
      const data = await response.json();
      
      if (Array.isArray(data) && data.length > 0) {
        // Find best match with synced lyrics if possible
        const syncedMatch = data.find(item => item.syncedLyrics);
        res.json(syncedMatch || data[0]);
      } else {
         res.json({ error: "No lyrics found" });
      }
    } catch (error) {
      console.error("Lyrics error:", error);
      res.status(500).json({ error: "Failed to fetch lyrics" });
    }
  });

  // Download Audio Endpoint
  app.get("/api/download", async (req, res) => {
    try {
      const videoId = req.query.videoId as string;
      const title = req.query.title as string || 'audio';
      if (!videoId) {
        res.status(400).json({ error: "Missing videoId parameter" });
        return;
      }

      const ytdl = await import("@distube/ytdl-core");
      const url = `https://www.youtube.com/watch?v=${videoId}`;
      
      res.header("Content-Disposition", `attachment; filename="${encodeURIComponent(title)}.mp3"`);
      res.header("Content-Type", "audio/mpeg");
      
      ytdl.default(url, { filter: "audioonly", quality: "highestaudio" }).pipe(res);
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ error: "Failed to download audio" });
    }
  });

  // App Version endpoint for update checks
  app.get("/api/version", (req, res) => {
    res.json({ version: 2 });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
