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
      const results = await ytmusic.searchSongs(query);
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
  app.post("/api/ytmusic/related-songs", express.json(), async (req, res) => {
    try {
      const { currentSong } = req.body;
      if (!currentSong || !currentSong.videoId) {
        res.status(400).json({ error: "Missing currentSong videoId" });
        return;
      }
      
      const cookie = req.headers['x-yt-cookie'] as string || '';
      const YTMusic = (await import("ytmusic-api")).default;
      const ytmusicApi = new YTMusic();
      await ytmusicApi.initialize(cookie ? { cookies: cookie } : undefined);

      // Get up next recommendations directly from YouTube Music API!
      const upNexts = await ytmusicApi.getUpNexts(currentSong.videoId);
      
      const formatArtist = (artists: any) => {
        if (!artists) return { name: "Unknown" };
        if (typeof artists === "string") return { name: artists };
        if (Array.isArray(artists)) return artists;
        return artists;
      };

      const mappedSongs = upNexts.map(song => ({
        videoId: song.videoId,
        name: song.title,
        artist: formatArtist((song as any).artists || (song as any).artist),
        thumbnails: (song as any).thumbnails || [(song as any).thumbnail ? { url: (song as any).thumbnail } : { url: '' }]
      })).slice(0, 10); // Take max 10 recommendations
      
      res.json({ songs: mappedSongs });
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

  // New Explore Endpoint using Home feed
  app.get("/api/explore", async (req, res) => {
    try {
      const cookie = req.headers['x-yt-cookie'] as string || '';
      
      const YTMusic = (await import("ytmusic-api")).default;
      const ytmusic = new YTMusic();
      await ytmusic.initialize(cookie ? { GL: 'US', HL: 'en', cookies: cookie } : undefined);
      
      const sections = await ytmusic.getHomeSections();
      
      // Flatten all sections to find SONG elements for explore feed
      const allSongs = [];
      for (const section of sections) {
        if (section.contents && Array.isArray(section.contents)) {
          for (const item of section.contents) {
            if (item.type === 'SONG') {
              allSongs.push({
                ...item,
                videoId: item.videoId,
                name: item.name || "Unknown",
                artist: item.artist || { name: 'Unknown' },
                thumbnails: item.thumbnails || []
              });
            }
          }
        }
      }
      
      const results = allSongs.slice(0, 30);
      res.json({ results });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch explore data" });
    }
  });

  // Get lyrics using ytmusic-api
  app.get("/api/ytlyrics", async (req, res) => {
    try {
      const videoId = req.query.videoId as string;
      if (!videoId) return res.status(400).json({ error: 'videoId required' });

      // Usually ytmusic.getLyrics(videoId) needs the browseId of the lyrics.
      // But ytmusic api might have a direct method.
      const YTMusic = (await import("ytmusic-api")).default;
      const ytmusic = new YTMusic();
      await ytmusic.initialize();

      // Since search often works best, we might just try fetching song info
      try {
        const songInfo = await ytmusic.getSong(videoId);
        res.json({ songInfo });
      } catch (err) {
         res.status(500).json({ error: "Failed to fetch ytlyrics" });
      }
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Server error" });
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
