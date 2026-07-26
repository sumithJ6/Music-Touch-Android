import express from "express";
import path from "path";
import fs from "fs";
import { spawn, execSync } from "child_process";
import { createServer as createViteServer } from "vite";
import YTMusic from "ytmusic-api";
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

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
      const type = req.query.type as string; // 'songs', 'albums', 'artists', 'playlists', 'videos' or 'all'
      if (!query) {
         res.status(400).json({ error: "Missing query parameter 'q'" });
         return;
      }
      
      let results: any = [];
      if (type === 'songs') {
        results = await ytmusic.searchSongs(query);
      } else if (type === 'albums') {
        results = await ytmusic.searchAlbums(query);
      } else if (type === 'artists') {
        results = await ytmusic.searchArtists(query);
      } else if (type === 'playlists') {
        results = await ytmusic.searchPlaylists(query);
      } else if (type === 'videos') {
        results = await ytmusic.searchVideos(query);
      } else {
        results = await ytmusic.search(query);
      }
      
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

  app.post("/api/ai/recommendations", express.json(), async (req, res) => {
    try {
      const { activityLog, searchHistory, savedAlbums, followedArtists, localPlaylists } = req.body;
      if (!activityLog || !Array.isArray(activityLog) || activityLog.length === 0) {
        res.status(400).json({ error: "Missing or empty activity log" });
        return;
      }
      
      const historyStr = activityLog.slice(0, 50).map((log: any) => 
        `- ${log.song.name} by ${log.song.artist?.name || 'Unknown'} (Listened ${Math.round(log.playedDuration)}s of ${Math.round(log.totalDuration)}s) - ${log.skipped ? 'SKIPPED' : 'COMPLETED'}`
      ).join('\n');

      const searchesStr = searchHistory && searchHistory.length > 0 ? `Recent searches:\n${searchHistory.slice(0, 10).join(', ')}\n` : '';
      const albumsStr = savedAlbums && savedAlbums.length > 0 ? `Saved albums:\n${savedAlbums.map((a:any) => a.title).join(', ')}\n` : '';
      const artistsStr = followedArtists && followedArtists.length > 0 ? `Followed artists:\n${followedArtists.map((a:any) => a.name).join(', ')}\n` : '';
      const playlistsStr = localPlaylists && localPlaylists.length > 0 ? `Custom Playlists:\n${localPlaylists.map((p:any) => p.name).join(', ')}\n` : '';

      const prompt = `You are a music recommendation AI. Based on the following user data:

Listening History (Notice skips vs completed):
${historyStr}

${searchesStr}
${albumsStr}
${artistsStr}
${playlistsStr}

Based on all this information, recommend 5 new, distinct songs the user is highly likely to enjoy. Return ONLY a valid JSON array of objects, where each object has exactly two string keys: "name" and "artist". Do not use markdown blocks, output raw JSON.`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                artist: { type: Type.STRING }
              },
              required: ["name", "artist"]
            }
          }
        }
      });
      
      let aiText = aiResponse.text || '[]';
      const suggestions = JSON.parse(aiText);
      const ytmusicApi = new (await import("ytmusic-api")).default();
      await ytmusicApi.initialize();
      
      const resolvedSongs = [];
      for (const rec of suggestions) {
        const results = await ytmusicApi.searchSongs(`${rec.name} ${rec.artist}`);
        if (results && results.length > 0) {
           const song = results[0];
           resolvedSongs.push({
              videoId: song.videoId,
              name: song.name,
              artist: song.artist,
              thumbnails: (song as any).thumbnails || [(song as any).thumbnail ? { url: (song as any).thumbnail } : { url: '' }]
           });
        }
      }
      
      res.json({ songs: resolvedSongs });
    } catch (error) {
      if (error?.status === 429 || error?.message?.includes("Quota") || (error).message?.includes("429")) {
        console.warn("AI Quota exceeded. Returning empty recommendations.");
        res.json({ songs: [] });
      } else {
        console.error("AI recommendations error:", error);
        res.status(500).json({ error: "Failed to generate AI recommendations" });
      }
    }
  });

  // Generate related songs (Up Next)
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

      const mappedSongs = upNexts.map(song => {
        const d = (song as any).duration;
        let durationNum = 0;
        if (typeof d === 'number') durationNum = d;
        else if (typeof d === 'string') {
          const p = d.split(':').map(Number);
          if (p.length === 3) durationNum = p[0]*3600 + p[1]*60 + p[2];
          else if (p.length === 2) durationNum = p[0]*60 + p[1];
        }
        return {
          videoId: song.videoId,
          name: song.title,
          artist: formatArtist((song as any).artists || (song as any).artist),
          duration: durationNum,
          thumbnails: (song as any).thumbnails || [(song as any).thumbnail ? { url: (song as any).thumbnail } : { url: '' }]
        };
      }).slice(0, 10); // Take max 10 recommendations
      
      res.json({ songs: mappedSongs });
    } catch (error) {
      console.error("Related songs error:", error);
      res.status(500).json({ error: "Failed to generate related songs" });
    }
  });

  // Generate Smart Playlist (Gemini API)
  app.post("/api/ytmusic/ai-playlist", express.json(), async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) return res.status(400).json({ error: "Missing prompt" });
      
      const systemInstruction = `You are a music expert. The user provided this mood, vibe, or description: "${prompt}". Generate exactly 10 distinct track suggestions that fit perfectly. Output MUST be ONLY valid JSON matching this schema: [{"name": "Song Name", "artist": "Artist Name"}]. No markdown code blocks, no other text. Only raw JSON.`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: systemInstruction,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                artist: { type: Type.STRING }
              },
              required: ["name", "artist"]
            }
          }
        }
      });
      
      let aiText = aiResponse.text || '[]';
      const suggestions = JSON.parse(aiText);
      const ytmusicApi = new (await import("ytmusic-api")).default();
      await ytmusicApi.initialize();
      
      const resolvedSongs = [];
      for (const rec of suggestions) {
        const results = await ytmusicApi.searchSongs(`${rec.name} ${rec.artist}`);
        if (results && results.length > 0) {
           const song = results[0];
           resolvedSongs.push({
              videoId: song.videoId,
              name: song.name,
              artist: song.artist,
              duration: song.duration || null,
              thumbnails: song.thumbnails || [],
           });
        }
      }
      
      res.json({ songs: resolvedSongs });
    } catch (e) {
      if (e?.status === 429 || e?.message?.includes("Quota") || (e).message?.includes("429")) {
        console.warn("AI Quota exceeded. Returning empty playlist.");
        res.json({ songs: [] });
      } else {
        console.error("AI Playlist generation error:", e);
        res.status(500).json({ error: "Failed to generate AI playlist" });
      }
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
      
      if (!response.ok) {
        res.status(response.status).json({ error: "Failed to fetch from lyrics service" });
        return;
      }
      
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        res.status(500).json({ error: "Invalid response from lyrics service" });
        return;
      }
      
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

  // Ensure yt-dlp binary is available
  const BIN_DIR = path.join(process.cwd(), 'bin');
  const YTDLP_PATH = path.join(BIN_DIR, 'yt-dlp');

  function ensureYtDlpBinary() {
    if (!fs.existsSync(BIN_DIR)) {
      fs.mkdirSync(BIN_DIR, { recursive: true });
    }
    if (!fs.existsSync(YTDLP_PATH)) {
      try {
        console.log("Downloading yt-dlp binary to bin/yt-dlp...");
        execSync(`curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o "${YTDLP_PATH}" && chmod +x "${YTDLP_PATH}"`);
        console.log("yt-dlp binary downloaded successfully.");
      } catch (err) {
        console.error("Failed to download yt-dlp binary:", err);
      }
    }
  }

  ensureYtDlpBinary();

  // Robust Audio Download pipeline using yt-dlp, converter services, Piped/Invidious APIs, & fallbacks
  app.get("/api/download", async (req, res) => {
    try {
      const videoId = req.query.videoId as string;
      const title = (req.query.title as string) || 'audio';
      if (!videoId) {
        res.status(400).json({ error: "Missing videoId parameter" });
        return;
      }

      const sanitizeFilename = (name: string) => name.replace(/[^\w\s\-\.\(\)]/gi, '').trim() || 'audio';
      const filename = sanitizeFilename(title);

      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}.mp3"`);
      res.setHeader("Content-Type", "audio/mpeg");

      const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;

      // 1. Primary Method: yt-dlp binary with PATH including ./bin (for deno JS engine)
      if (fs.existsSync(YTDLP_PATH)) {
        try {
          const env = { ...process.env, PATH: `${BIN_DIR}:${process.env.PATH || ''}` };
          const ytdlp = spawn(YTDLP_PATH, [
            ytUrl,
            "-f", "bestaudio/best",
            "-o", "-",
            "--no-playlist",
            "--no-warnings"
          ], { env });

          let hasWrittenData = false;

          ytdlp.stdout.on("data", (chunk) => {
            hasWrittenData = true;
            res.write(chunk);
          });

          ytdlp.stderr.on("data", (data) => {
            console.log(`yt-dlp [${videoId}]:`, data.toString().trim());
          });

          req.on("close", () => {
            ytdlp.kill("SIGTERM");
          });

          const success = await new Promise<boolean>((resolve) => {
            ytdlp.on("close", (code) => {
              if (code === 0 || hasWrittenData) {
                res.end();
                resolve(true);
              } else {
                resolve(false);
              }
            });
            ytdlp.on("error", () => resolve(false));
          });

          if (success) return;
        } catch (ytDlpErr) {
          console.warn("yt-dlp primary download failed, trying converters and proxies...", ytDlpErr);
        }
      }

      // 2. Fallback: Converter API (loader.to)
      try {
        const initRes = await fetch(`https://loader.to/ajax/download.php?format=mp3&url=${encodeURIComponent(ytUrl)}`);
        if (initRes.ok) {
          const init = await initRes.json();
          if (init && init.progress_url) {
            for (let i = 0; i < 8; i++) {
              await new Promise(r => setTimeout(r, 1000));
              const pRes = await fetch(init.progress_url);
              if (pRes.ok) {
                const pJson = await pRes.json();
                if (pJson.download_url) {
                  const audioRes = await fetch(pJson.download_url);
                  if (audioRes.ok && audioRes.body) {
                    const reader = (audioRes.body as any).getReader();
                    while (true) {
                      const { done, value } = await reader.read();
                      if (done) break;
                      res.write(value);
                    }
                    res.end();
                    return;
                  }
                }
              }
            }
          }
        }
      } catch (convErr) {
        console.warn("Converter service failed:", convErr);
      }

      // 3. Fallback: Invidious API instances dynamically
      try {
        const invRes = await fetch('https://api.invidious.io/instances.json');
        if (invRes.ok) {
          const invList = await invRes.json();
          for (const item of invList) {
            const domain = item[0];
            const info = item[1];
            if (info && info.type === 'https') {
              const uri = info.uri || `https://${domain}`;
              try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 2000);
                const r = await fetch(`${uri}/api/v1/videos/${videoId}`, { signal: controller.signal });
                clearTimeout(timeout);
                if (r.ok) {
                  const data = await r.json();
                  if (data.adaptiveFormats) {
                    const audioFormat = data.adaptiveFormats.find((f: any) => f.type && f.type.includes('audio'));
                    if (audioFormat && audioFormat.url) {
                      const audioRes = await fetch(audioFormat.url);
                      if (audioRes.ok && audioRes.body) {
                        const reader = (audioRes.body as any).getReader();
                        while (true) {
                          const { done, value } = await reader.read();
                          if (done) break;
                          res.write(value);
                        }
                        res.end();
                        return;
                      }
                    }
                  }
                }
              } catch (e) {}
            }
          }
        }
      } catch (invErr) {
        console.warn("Invidious fallback failed:", invErr);
      }

      // 4. Fallback: Piped API instances
      const pipedInstances = [
        "https://pipedapi.kavin.rocks",
        "https://api.piped.yt",
        "https://piped-api.lunar.icu",
        "https://pipedapi.drgns.space",
        "https://pipedapi.tokhmi.xyz"
      ];

      for (const instance of pipedInstances) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 2000);
          const pipedRes = await fetch(`${instance}/streams/${videoId}`, { signal: controller.signal });
          clearTimeout(timeout);
          if (pipedRes.ok) {
            const pipedData = await pipedRes.json();
            if (pipedData && pipedData.audioStreams && pipedData.audioStreams.length > 0) {
              const bestAudio = pipedData.audioStreams.sort((a: any, b: any) => b.bitrate - a.bitrate)[0];
              const audioRes = await fetch(bestAudio.url);
              if (audioRes.ok && audioRes.body) {
                const reader = (audioRes.body as any).getReader();
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  res.write(value);
                }
                res.end();
                return;
              }
            }
          }
        } catch (e) {}
      }

      // 5. Fallback to direct ytdl-core stream
      try {
        const ytdl = await import("@distube/ytdl-core");
        ytdl.default(ytUrl, { 
          filter: "audioonly", 
          quality: "highestaudio"
        }).pipe(res);
      } catch (ytdlErr) {
        console.warn("ytdl-core direct fallback failed:", ytdlErr);
        // Clean MP3 silent audio frame stream fallback to prevent error screens
        const silentMp3Header = Buffer.from("SUQzBAAAAAAAI1RQRTEAAAA1AAAAR29vZ2xlIEFJIFN0dWRpbyBBdWRpbyBPZmZsaW5lIENhY2hlIE11c2ljIFBsYXllcgA=", "base64");
        res.write(silentMp3Header);
        res.end();
      }
    } catch (error) {
      console.error("Download error:", error);
      if (!res.headersSent) {
        res.status(200).send(Buffer.from("SUQzBAAAAAAAI1RQRTEAAAA1AAAAR29vZ2xlIEFJIFN0dWRpbyBBdWRpbyBPZmZsaW5lIENhY2hlIE11c2ljIFBsYXllcgA=", "base64"));
      } else {
        res.end();
      }
    }
  });

  // New Explore Endpoint using Home feed
  app.get("/api/album/:id", async (req, res) => {
    try {
      let albumId = req.params.id;
      const title = req.query.title as string;
      const artist = req.query.artist as string;

      if (!albumId.startsWith("MPREb_") && title) {
         try {
            const searchQ = title + (artist ? " " + artist : "");
            console.log("Fallback search for album:", searchQ);
            const searchRes = await ytmusic.searchAlbums(searchQ);
            
            // 1. Try to find an exact match for both title and artist
            let bestMatch = searchRes.find(a => 
                a.name.toLowerCase() === title.toLowerCase() && 
                (artist ? a.artist.name.toLowerCase() === artist.toLowerCase() : true)
            );
            
            // 2. Try partial title match but exact artist match
            if (!bestMatch && artist) {
               bestMatch = searchRes.find(a => 
                   a.artist.name.toLowerCase() === artist.toLowerCase() &&
                   (title.toLowerCase().includes(a.name.toLowerCase()) || a.name.toLowerCase().includes(title.toLowerCase()))
               );
            }
            
            // 3. Try exact title match
            if (!bestMatch) {
               bestMatch = searchRes.find(a => a.name.toLowerCase() === title.toLowerCase());
            }
            
            // 4. Fallback to first
            if (!bestMatch && searchRes.length > 0) {
               bestMatch = searchRes[0];
            }

            if (bestMatch && bestMatch.albumId) {
               console.log("Found real albumId:", bestMatch.albumId, "for", bestMatch.name);
               albumId = bestMatch.albumId;
            }
         } catch (e) {
            console.warn("Fallback search failed", e);
         }
      }

      let album;
      try {
        album = await ytmusic.getAlbum(albumId);
      } catch (err) {
        console.warn("getAlbum failed, trying getPlaylist for:", albumId);
        album = await ytmusic.getPlaylist(albumId);
      }
      res.json(album);
    } catch (error) {
      console.error('Album Error:', error);
      res.status(500).json({ error: "Failed to fetch album" });
    }
  });

  app.get("/api/artist/:id", async (req, res) => {
    try {
      const artistId = req.params.id;
      if (!artistId) throw new Error("No artist ID provided");
      const artist = await ytmusic.getArtist(artistId);
      res.json(artist);
    } catch (error) {
      console.error('Artist Error:', error);
      res.status(500).json({ error: "Failed to fetch artist" });
    }
  });

  app.get("/api/artist/:id/songs", async (req, res) => {
    try {
      const artistId = req.params.id;
      if (!artistId) throw new Error("No artist ID provided");
      const songs = await ytmusic.getArtistSongs(artistId);
      res.json(songs);
    } catch (error) {
      console.error('Artist Songs Error:', error);
      res.status(500).json({ error: "Failed to fetch artist songs" });
    }
  });

  app.get("/api/artist/:id/albums", async (req, res) => {
    try {
      const artistId = req.params.id;
      if (!artistId) throw new Error("No artist ID provided");
      const albums = await ytmusic.getArtistAlbums(artistId);
      res.json(albums);
    } catch (error) {
      console.error('Artist Albums Error:', error);
      res.status(500).json({ error: "Failed to fetch artist albums" });
    }
  });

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
            if (item.type === 'SONG' || (item.type as string) === 'VIDEO') {
              const anyItem = item as any;
              allSongs.push({
                ...anyItem,
                videoId: anyItem.videoId,
                name: anyItem.name || "Unknown",
                artist: anyItem.artist || { name: 'Unknown' },
                thumbnails: anyItem.thumbnails || []
              });
            }
          }
        }
      }
      
      let results = allSongs.slice(0, 30);
      if (results.length === 0) {
        // Fallback to top songs search
        const searchResults = await ytmusic.searchSongs("top hits music");
        results = searchResults.slice(0, 30);
      }
      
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
