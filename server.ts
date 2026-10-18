import { GoogleGenAI } from '@google/genai';
import ytSearch from 'yt-search';
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

// Body parsing middleware for JSON requests
app.use(express.json({ limit: '10mb' }));

// Persistent User Store
const USERS_FILE = path.join(process.cwd(), 'users.json');

function loadUsers(): any[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Error reading users.json", e);
  }
  return [];
}

function saveUsers(users: any[]) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
  } catch (e) {
    console.error("Error writing users.json", e);
  }
}

// ----------------- IN-MEMORY HIGH-SPEED CACHE -----------------
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}
const memoryCache = new Map<string, CacheEntry<any>>();

function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached<T>(key: string, data: T, ttlMs: number = 1000 * 60 * 30): void {
  if (memoryCache.size > 1200) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey) memoryCache.delete(firstKey);
  }
  memoryCache.set(key, {
    data,
    expiresAt: Date.now() + ttlMs,
  });
}

// iTunes API helpers
async function fetchItunesSearch(query: string) {
  const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=50`);
  if (!res.ok) throw new Error("iTunes search failed");
  const data = await res.json();
  return data.results.map(formatItunesTrack);
}

async function fetchItunesTop() {
  const res = await fetch(`https://itunes.apple.com/us/rss/topsongs/limit=50/json`);
  if (!res.ok) throw new Error("iTunes rss failed");
  const data = await res.json();
  return data.feed.entry.map(formatItunesRssTrack);
}

function formatItunesTrack(track: any) {
  return {
    type: 'SONG',
    videoId: track.trackId.toString(),
    name: track.trackName,
    artist: { name: track.artistName, artistId: track.artistId?.toString() },
    album: { name: track.collectionName, browseId: track.collectionId?.toString() },
    duration: Math.floor((track.trackTimeMillis || 0) / 1000),
    thumbnails: [
      { url: track.artworkUrl100, width: 100, height: 100 },
      { url: track.artworkUrl100?.replace('100x100bb', '300x300bb'), width: 300, height: 300 }
    ],
    previewUrl: track.previewUrl
  };
}

function formatItunesRssTrack(entry: any) {
  const trackId = entry.id.attributes['im:id'];
  let artworkUrl = entry['im:image']?.[2]?.label || entry['im:image']?.[0]?.label;
  return {
    type: 'SONG',
    videoId: trackId,
    name: entry['im:name'].label,
    artist: { name: entry['im:artist'].label, artistId: entry['im:artist'].attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] },
    album: { name: entry['im:collection']?.['im:name']?.label || '', browseId: entry['im:collection']?.link?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] || '' },
    duration: 0,
    thumbnails: [
      { url: artworkUrl, width: 170, height: 170 },
      { url: artworkUrl.replace('170x170', '300x300'), width: 300, height: 300 }
    ]
  };
}

// ----------------- AUTHENTICATION & ACCOUNT ENDPOINTS -----------------

app.post("/api/auth/register", (req, res) => {
  try {
    const { username, pin, fullName, followedArtists } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanPin = (pin || '').trim();

    if (!cleanUsername || cleanUsername.length < 3) {
      return res.status(400).json({ error: "Username must be at least 3 characters." });
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      return res.status(400).json({ error: "PIN must be exactly 4 digits." });
    }

    const users = loadUsers();
    const existing = users.find(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: `Username @${cleanUsername} is already taken.` });
    }

    const registrationNumber = 'MT-' + Math.floor(100000 + Math.random() * 900000);
    const newUser = {
      username: cleanUsername,
      pin: cleanPin,
      fullName: (fullName || '').trim(),
      followedArtists: Array.isArray(followedArtists) ? followedArtists : [],
      registrationNumber,
      createdAt: Date.now()
    };

    users.push(newUser);
    saveUsers(users);

    res.json({
      success: true,
      message: `Account created successfully! Welcome @${cleanUsername}`,
      userProfile: newUser
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Registration failed on server." });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const { username, pin } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanPin = (pin || '').trim();

    if (!cleanUsername || !cleanPin) {
      return res.status(400).json({ error: "Username and PIN are required." });
    }

    const users = loadUsers();
    const user = users.find(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (!user) {
      return res.status(404).json({ error: "Account not found with this username." });
    }

    if (user.pin !== cleanPin) {
      return res.status(401).json({ error: "Incorrect 4-digit PIN." });
    }

    res.json({
      success: true,
      message: `Signed in as @${user.username}`,
      userProfile: user
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed on server." });
  }
});

app.post("/api/auth/update", (req, res) => {
  try {
    const { username, pin, newFullName, newUsername, newPin, followedArtists } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanPin = (pin || '').trim();

    const users = loadUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (userIndex === -1) {
      return res.status(404).json({ error: "User account not found." });
    }

    if (users[userIndex].pin !== cleanPin) {
      return res.status(401).json({ error: "Incorrect PIN verification." });
    }

    if (newUsername && newUsername.trim().toLowerCase() !== cleanUsername.toLowerCase()) {
      const taken = users.some(u => u.username.toLowerCase() === newUsername.trim().toLowerCase());
      if (taken) {
        return res.status(400).json({ error: "New username is already taken." });
      }
      users[userIndex].username = newUsername.trim();
    }

    if (newFullName !== undefined) {
      users[userIndex].fullName = newFullName.trim();
    }

    if (newPin && /^\d{4}$/.test(newPin.trim())) {
      users[userIndex].pin = newPin.trim();
    }

    if (Array.isArray(followedArtists)) {
      users[userIndex].followedArtists = followedArtists;
    }

    users[userIndex].updatedAt = Date.now();
    saveUsers(users);

    res.json({
      success: true,
      message: "Profile updated successfully.",
      userProfile: users[userIndex]
    });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile." });
  }
});

// Explicit Account Deletion
app.post("/api/auth/delete", (req, res) => {
  try {
    const { username, pin } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanPin = (pin || '').trim();

    if (!cleanUsername) {
      return res.status(400).json({ error: "Username is required." });
    }

    const users = loadUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    
    if (userIndex === -1) {
      // If not found in server file, still return success so client can clean local storage
      return res.json({ success: true, message: "Account deleted successfully from device." });
    }

    if (cleanPin && users[userIndex].pin !== cleanPin) {
      return res.status(401).json({ error: "Incorrect 4-digit PIN." });
    }

    users.splice(userIndex, 1);
    saveUsers(users);

    res.json({
      success: true,
      message: "Account and profile data deleted permanently."
    });
  } catch (err) {
    console.error("Delete account error:", err);
    res.status(500).json({ error: "Failed to delete account on server." });
  }
});

// ----------------- DEVICE SYNC ENDPOINTS -----------------

const activeSyncs = new Map();

app.post("/api/sync/create", (req, res) => {
  const data = req.body.data;
  if (!data) return res.status(400).json({ error: "No data provided" });
  let pin = "";
  for (let i = 0; i < 4; i++) {
    pin += Math.floor(Math.random() * 10).toString();
  }
  activeSyncs.set(pin, data);
  setTimeout(() => {
    activeSyncs.delete(pin);
  }, 5 * 60 * 1000); // 5 minute expiry
  res.json({ pin });
});

app.post("/api/sync/fetch", (req, res) => {
  const pin = req.body.pin;
  if (!pin) return res.status(400).json({ error: "No PIN provided" });
  const data = activeSyncs.get(pin);
  if (!data) {
    return res.status(404).json({ error: "Sync session not found or expired" });
  }
  res.json({ data });
});

// ----------------- MUSIC CATALOG & SEARCH ENDPOINTS -----------------

app.get("/api/search", async (req, res) => {
  try {
    const query = req.query.q as string;
    if (!query || !query.trim()) return res.json([]);
    
    const cleanTerm = query.trim().toLowerCase();
    const cacheKey = `search:${cleanTerm}`;
    const cachedResults = getCached<any[]>(cacheKey);
    if (cachedResults) {
      return res.json(cachedResults);
    }
    
    const [songsRes, albumsRes, artistsRes] = await Promise.all([
      fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=30`),
      fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=10`),
      fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=musicArtist&limit=10`)
    ]);
    
    const [songsData, albumsData, artistsData] = await Promise.all([
      songsRes.json(), albumsRes.json(), artistsRes.json()
    ]);
    
    const songs = songsData.results ? songsData.results.map(formatItunesTrack) : [];
    const albums = albumsData.results ? albumsData.results.map((a: any) => ({
      type: 'ALBUM',
      albumId: a.collectionId.toString(),
      name: a.collectionName,
      artist: { name: a.artistName, artistId: a.artistId?.toString() },
      thumbnails: [{ url: a.artworkUrl100?.replace('100x100bb', '300x300bb') || a.artworkUrl100, width: 300, height: 300 }]
    })) : [];
    
    const artistsPromises = (artistsData.results || []).map(async (a: any) => {
      let thumbnailUrl = '';
      try {
        const lookup = await fetch(`https://itunes.apple.com/lookup?id=${a.artistId}&entity=album&limit=1`).then(r => r.json());
        const album = lookup.results?.find((r: any) => r.wrapperType === 'collection');
        if (album && album.artworkUrl100) {
           thumbnailUrl = album.artworkUrl100.replace('100x100bb', '300x300bb');
        }
      } catch(e) {}
      
      return {
        type: 'ARTIST',
        artistId: a.artistId.toString(),
        name: a.artistName,
        thumbnails: thumbnailUrl ? [{ url: thumbnailUrl, width: 300, height: 300 }] : []
      };
    });
    
    const artists = await Promise.all(artistsPromises);
    const combined = [...songs, ...albums, ...artists];
    
    setCached(cacheKey, combined, 1000 * 60 * 10); // 10 minutes cache
    res.json(combined);
  } catch (err) {
    res.status(500).json({ error: "Search failed" });
  }
});

app.get("/api/explore", async (req, res) => {
  try {
    const cacheKey = "itunes_explore_top";
    const cached = getCached<any>(cacheKey);
    if (cached) {
      return res.json({ results: cached });
    }
    const results = await fetchItunesTop();
    setCached(cacheKey, results, 1000 * 60 * 15); // 15 minutes cache
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: "Explore failed" });
  }
});

// Enhanced Artist Profile endpoint with Top Songs
app.get("/api/artist/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const isNumeric = /^[0-9]+$/.test(id);
    let artistInfo: any = null;
    let topSongs: any[] = [];
    let thumbnailUrl = '';

    if (isNumeric) {
      try {
        const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=25`);
        if (resItunes.ok) {
          const data = await resItunes.json();
          artistInfo = data.results.find((r: any) => r.wrapperType === 'artist') || data.results[0];
          topSongs = data.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        }
      } catch (e) {
        console.warn("Numeric lookup failed, attempting search fallback", e);
      }
    }

    // Fallback: If not numeric or lookup returned empty songs, search iTunes
    if (!artistInfo || topSongs.length === 0) {
      try {
        const searchRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(id)}&entity=song&limit=25`);
        if (searchRes.ok) {
          const searchData = await searchRes.json();
          if (searchData.results && searchData.results.length > 0) {
            const first = searchData.results[0];
            artistInfo = {
              artistName: first.artistName,
              artistId: first.artistId?.toString() || id
            };
            topSongs = searchData.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
          }
        }
      } catch (e) {
        console.warn("Search fallback failed", e);
      }
    }

    if (!artistInfo && topSongs.length === 0) {
      return res.status(404).json({ error: "Artist not found" });
    }

    // High quality thumbnail from top tracks or albums
    if (topSongs.length > 0 && topSongs[0].thumbnails?.[1]?.url) {
      thumbnailUrl = topSongs[0].thumbnails[1].url;
    } else if (topSongs.length > 0 && topSongs[0].thumbnails?.[0]?.url) {
      thumbnailUrl = topSongs[0].thumbnails[0].url;
    }

    res.json({
      name: artistInfo?.artistName || id,
      artistId: artistInfo?.artistId?.toString() || id,
      thumbnails: thumbnailUrl ? [{ url: thumbnailUrl, width: 300, height: 300 }] : [],
      topSongs: topSongs
    });
  } catch (err) {
    console.error("Artist profile failed", err);
    res.status(500).json({ error: "Artist failed" });
  }
});

app.get("/api/artist/:id/songs", async (req, res) => {
  try {
    const id = req.params.id;
    const url = /^[0-9]+$/.test(id)
      ? `https://itunes.apple.com/lookup?id=${id}&entity=song&limit=50`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(id)}&entity=song&limit=50`;
    const resItunes = await fetch(url);
    if (!resItunes.ok) throw new Error("Lookup failed");
    const data = await resItunes.json();
    const songs = data.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
    res.json(songs);
  } catch (err) {
    res.status(500).json({ error: "Artist songs failed" });
  }
});

app.get("/api/artist/:id/albums", async (req, res) => {
  try {
    const id = req.params.id;
    const url = /^[0-9]+$/.test(id)
      ? `https://itunes.apple.com/lookup?id=${id}&entity=album&limit=50`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(id)}&entity=album&limit=50`;
    const resItunes = await fetch(url);
    if (!resItunes.ok) throw new Error("Lookup failed");
    const data = await resItunes.json();
    const albums = data.results.filter((r: any) => r.wrapperType === 'collection').map((c: any) => ({
      albumId: c.collectionId.toString(),
      title: c.collectionName,
      type: 'ALBUM',
      year: new Date(c.releaseDate).getFullYear().toString(),
      artists: [{ name: c.artistName, artistId: c.artistId.toString() }],
      thumbnails: [{ url: c.artworkUrl100.replace('100x100bb', '300x300bb'), width: 300, height: 300 }]
    }));
    res.json(albums);
  } catch (err) {
    res.status(500).json({ error: "Artist albums failed" });
  }
});

app.get("/api/album/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const isNumeric = /^[0-9]+$/.test(id);
    let albumInfo: any = null;
    let songs: any[] = [];

    if (isNumeric) {
      const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song`);
      if (resItunes.ok) {
        const data = await resItunes.json();
        albumInfo = data.results.find((r: any) => r.wrapperType === 'collection');
        songs = data.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
      }
    }

    if (!albumInfo && req.query.title) {
      // Fallback: search by album title & artist
      const q = `${req.query.title} ${req.query.artist || ''}`;
      const searchRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=album&limit=1`);
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        const found = searchData.results?.[0];
        if (found) {
          const songsRes = await fetch(`https://itunes.apple.com/lookup?id=${found.collectionId}&entity=song`);
          if (songsRes.ok) {
            const songsData = await songsRes.json();
            albumInfo = found;
            songs = songsData.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
          }
        }
      }
    }

    if (!albumInfo) return res.status(404).json({ error: "Album not found" });

    res.json({
      title: albumInfo.collectionName,
      type: 'ALBUM',
      thumbnails: [{ url: albumInfo.artworkUrl100.replace('100x100bb', '300x300bb'), width: 300, height: 300 }],
      artists: [{ name: albumInfo.artistName, artistId: albumInfo.artistId?.toString() }],
      songs: songs
    });
  } catch (err) {
    res.status(500).json({ error: "Album failed" });
  }
});

app.get("/api/song/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (/^\d+$/.test(id)) {
      const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}`);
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
});

app.get("/api/find-playable", async (req, res) => {
  try {
    const rawQuery = (req.query.q as string) || '';
    if (!rawQuery.trim()) {
      return res.status(400).json({ error: "Query required" });
    }

    // Clean and normalize query: trim extra spaces, deduplicate trailing 'audio'
    let cleanQuery = rawQuery.trim().replace(/\s+/g, ' ');
    // Remove duplicate trailing audio tokens e.g. "audio audio"
    cleanQuery = cleanQuery.replace(/(\baudio\b\s*)+$/i, '').trim();
    // Add single 'audio' tag for optimal music search accuracy
    const searchQuery = cleanQuery ? `${cleanQuery} audio` : 'audio';

    const cacheKey = `playable:${searchQuery.toLowerCase()}`;
    const cachedVideos = getCached<string[]>(cacheKey);
    if (cachedVideos && cachedVideos.length > 0) {
      return res.json({ videos: cachedVideos, cached: true });
    }

    const r = await ytSearch(searchQuery);
    const videos = (r.videos || []).slice(0, 5).map(v => v.videoId);

    if (videos.length > 0) {
      setCached(cacheKey, videos, 1000 * 60 * 60 * 2); // 2 hours cache
    }

    res.json({ videos });
  } catch (error) {
    console.error("Error finding playable video:", error);
    res.status(500).json({ error: "Failed to find video" });
  }
});

app.post("/api/recommend", async (req, res) => {
  try {
    const { aiEnabled, history, queue, currentTrack, recentActions } = req.body;
    let recommendedQuery = "";

    if (aiEnabled && process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const context = recentActions.slice(0, 20).map((a: any) => {
          if (a.type === 'play') return `Played: ${a.data.name} by ${a.data.artistName}`;
          if (a.type === 'skip') return `Skipped: ${a.data.name} by ${a.data.artistName}`;
          if (a.type === 'search') return `Searched: ${a.data}`;
          if (a.type === 'tab') return `Viewed tab: ${a.data}`;
          return null;
        }).filter(Boolean).join("\n");
        
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `You are an expert music recommendation system. Based on the user's recent activity, recommend ONE single track that they would love right now.
          Recent Activity:
${context || 'No recent activity.'}
Currently Playing: ${currentTrack ? currentTrack.name + ' by ' + (Array.isArray(currentTrack.artist) ? currentTrack.artist[0].name : currentTrack.artist.name) : 'None'}
Reply with ONLY the search query for the track, in this format: "Artist Name - Track Name audio". Do not include any other text, reasoning, or quotes.`
        });
        recommendedQuery = response.text?.trim() || "";
      } catch (e) {
        console.error("AI recommendation failed:", e);
      }
    }

    // ML/Standard fallback
    if (!recommendedQuery) {
       let referenceTracks = queue && queue.length > 0 ? queue : (currentTrack ? [currentTrack] : []);
       if (referenceTracks.length === 0 && history && history.length > 0) {
           referenceTracks = [history[0].song || history[0]];
       }
       
       const recentArtist = referenceTracks?.[0]?.artist;
       const artistName = recentArtist ? (Array.isArray(recentArtist) ? recentArtist[0].name : recentArtist.name) : "Pop";
       recommendedQuery = `${artistName} music audio`;
    }

    const r = await ytSearch(recommendedQuery.replace(/['"]/g, ''));
    const videos = r.videos;
    
    // Pick first video not in history recently
    let selectedVideo = videos[0];
    for (const v of videos) {
       const isRecent = history?.slice(0, 20).some((h: any) => h.videoId === v.videoId || (h.song && h.song.videoId === v.videoId));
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

app.get("/api/radio", async (req, res) => {
  try {
    const { track, artist } = req.query;
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `You are an expert music recommendation system. The user is listening to "${track}" by "${artist}". Provide a list of 25 similar songs (both from this artist and similar artists) that would make a great "song radio" playlist.
        Return ONLY a JSON array of strings, where each string is "Song Name by Artist Name". No markdown formatting, no code blocks, just a raw JSON array.`
      });
      let text = response.text?.trim() || "[]";
      if (text.startsWith("```json")) {
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();
      } else if (text.startsWith("```")) {
        text = text.replace(/```/g, "").trim();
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
            const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`);
            const d = await r.json();
            if (d.results && d.results.length > 0) {
              tracks.push(formatItunesTrack(d.results[0]));
            }
         } catch (e) {}
      }
      return res.json({ results: tracks });
    } else {
      // Fallback without AI: Search for similar songs by the artist
      const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(String(artist))}&entity=song&limit=25`);
      const d = await r.json();
      const results = d.results ? d.results.map(formatItunesTrack) : [];
      return res.json({ results: results });
    }
  } catch (err) {
    res.status(500).json({ error: "Radio failed" });
  }
});

app.get("/api/ytlyrics", async (req, res) => {
  try {
    const q = (req.query.q || '') + '';
    const trackName = (req.query.track || '') + '';
    const artistName = (req.query.artist || '') + '';
    
    try {
       const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(trackName || q)}&artist_name=${encodeURIComponent(artistName)}`;
       const response = await fetch(url);
       const data = await response.json();
       if (data && data.length > 0) {
           const synced = data.find((t: any) => t.syncedLyrics);
           if (synced && synced.syncedLyrics) {
               return res.json({ lyrics: synced.syncedLyrics });
           } else if (data[0].plainLyrics) {
               return res.json({ lyrics: data[0].plainLyrics });
           }
       }
    } catch (e) {}

    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Return ONLY the lyrics for the song: "${q}". Format the lyrics exactly as an LRC file with timestamps like [mm:ss.xx] for each line. No intro, no outro, no additional text.`
      });
      res.json({ lyrics: response.text?.trim() });
    } else {
      res.json({ lyrics: "No lyrics found." });
    }
  } catch (e) {
    res.json({ error: "Lyrics failed" });
  }
});

app.get("/api/version", (req, res) => {
  res.json({ version: 4 });
});

// ----------------- START SERVER & VITE MIDDLEWARES -----------------

async function startServer() {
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
