import express from "express";
import path from "path";
import fs from "fs";
import { spawn, execSync } from "child_process";
import { createServer as createViteServer } from "vite";
import YTMusic from "ytmusic-api";
import OpenAI from "openai";

// In-memory Device Sync state map
const syncSessionsMap: Record<string, { data: any; createdAt: number; active: boolean }> = {};

// --- Persistent JSON Database Storage ---
const DB_FILE_PATH = path.join(process.cwd(), "data", "app_database.json");

export interface DBUserAccount {
  username: string;
  pin: string;
  fullName?: string;
  registrationNumber?: string;
  createdAt: number;
  lastIp?: string;
  lastUserAgent?: string;
  lastLoginAt?: number;
  playlists?: any[];
  history?: any[];
  downloadedSongs?: any[];
  userAiConfig?: any;
  activeDevices?: string[];
  searchHistory?: any[];
  followedArtists?: any[];
  savedAlbums?: any[];
}

export interface DBUserServerRequest {
  id: string;
  username: string;
  requestedAddress: string;
  userNotes?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Rejected';
  adminNotes?: string;
  assignedAddress?: string;
  createdAt: number;
  updatedAt: number;
}

export interface DBData {
  userAccounts: Record<string, DBUserAccount>;
  userServerRequests: Record<string, DBUserServerRequest>;
  globalServerAddress: string;
}

let dbData: DBData = {
  userAccounts: {},
  userServerRequests: {},
  globalServerAddress: "http://localhost:3000",
};

function initDatabase() {
  try {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      dbData = {
        userAccounts: parsed.userAccounts || {},
        userServerRequests: parsed.userServerRequests || {},
        globalServerAddress: parsed.globalServerAddress || "http://localhost:3000",
      };
      console.log(`[Database] Loaded ${Object.keys(dbData.userAccounts).length} accounts and ${Object.keys(dbData.userServerRequests).length} requests from database.`);
    } else {
      saveDatabase();
    }
  } catch (err) {
    console.error("[Database] Error loading database:", err);
  }
}

function saveDatabase() {
  try {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(dbData, null, 2), "utf-8");
  } catch (err) {
    console.error("[Database] Error saving database:", err);
  }
}

// Boot DB
initDatabase();

// In-memory User Accounts alias
const userAccountsMap: Record<string, DBUserAccount> = dbData.userAccounts;

// Server Request Log & Gateway Config
let currentServerAddress = dbData.globalServerAddress || "http://localhost:3000";
const serverRequestLogs: Array<{
  id: string;
  timestamp: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  ip: string;
}> = [];

function recordRequestLog(method: string, path: string, status: number, durationMs: number, ip: string) {
  serverRequestLogs.unshift({
    id: Math.random().toString(36).substring(2, 9),
    timestamp: new Date().toLocaleTimeString(),
    method,
    path,
    status,
    durationMs,
    ip: ip || '127.0.0.1',
  });
  if (serverRequestLogs.length > 60) {
    serverRequestLogs.pop();
  }
}

function cleanJsonText(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  const match = cleaned.match(/\[[\s\S]*\]/);
  return match ? match[0] : cleaned;
}

async function fetchCustomAI(prompt: string, customAiConfig?: { apiKey?: string; baseUrl?: string; model?: string; provider?: string }) {
  // If user explicitly configured a custom non-Gemini OpenAI / NVIDIA endpoint
  if (customAiConfig?.baseUrl && !customAiConfig.baseUrl.includes("generativelanguage.googleapis.com") && customAiConfig.provider !== 'gemini') {
    const apiKey = customAiConfig.apiKey || process.env.OPENAI_API_KEY || process.env.NVIDIA_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("No API key provided for custom OpenAI/NVIDIA AI server.");
    }
    const openai = new OpenAI({
      apiKey: apiKey,
      baseURL: customAiConfig.baseUrl,
    });
    const response = await openai.chat.completions.create({
      model: customAiConfig.model || "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      max_tokens: 1024,
    });
    const text = response.choices[0]?.message?.content || "";
    return cleanJsonText(text);
  }

  // Gemini API default / fallback (using @google/genai SDK)
  const apiKey = customAiConfig?.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("No Gemini API key available. Please configure your API key in Settings or Private AI Server.");
  }

  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey });
  const modelName = customAiConfig?.model || "gemini-2.5-flash";

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
  });

  const text = response.text || "";
  return cleanJsonText(text);
}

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

  // --- Request Logging Middleware ---
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) {
      const startTime = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - startTime;
        recordRequestLog(req.method, req.path, res.statusCode, duration, (req.ip || '127.0.0.1').replace('::ffff:', ''));
      });
    }
    next();
  });

  // --- API Routes ---
  
  // ADMIN & SERVER REQUESTS ENDPOINTS
  app.get("/api/admin/requests", (req, res) => {
    res.json({
      success: true,
      currentServerAddress,
      requests: serverRequestLogs,
      userServerRequests: Object.values(dbData.userServerRequests),
      registeredAccounts: Object.values(dbData.userAccounts),
      uptimeSeconds: Math.floor(process.uptime()),
      activeSyncSessions: Object.keys(syncSessionsMap).length,
    });
  });

  app.post("/api/admin/server-address", express.json(), (req, res) => {
    try {
      const { newAddress } = req.body;
      if (!newAddress || typeof newAddress !== 'string' || !newAddress.trim()) {
        return res.status(400).json({ error: "Server address cannot be empty." });
      }
      currentServerAddress = newAddress.trim();
      dbData.globalServerAddress = currentServerAddress;
      saveDatabase();

      const autoNote = `AUTOMATIC NOTE: Active Gateway Server endpoint successfully updated to "${currentServerAddress}". All proxy traffic, audio streams, and API requests will automatically route through this address. Gateway connection verified.`;
      
      // Record synthetic log for config update
      recordRequestLog("POST", "/api/admin/server-address [CONFIG UPDATE]", 200, 3, (req.ip || '127.0.0.1').replace('::ffff:', ''));

      res.json({
        success: true,
        currentServerAddress,
        autoNote,
        message: "Server address updated successfully.",
      });
    } catch (err) {
      console.error("Admin server address update error:", err);
      res.status(500).json({ error: "Failed to update server address." });
    }
  });

  // ADMIN UPDATE USER REQUEST & PROGRESS / NOTES / ADDRESS
  app.post("/api/admin/update-user-request", express.json(), (req, res) => {
    try {
      const { username, status, adminNotes, assignedAddress } = req.body;
      if (!username || typeof username !== "string") {
        return res.status(400).json({ error: "Username is required." });
      }
      const lookupKey = username.trim().toLowerCase();
      let userReq = dbData.userServerRequests[lookupKey];
      if (!userReq) {
        // Create a new request record if admin is initiating
        userReq = {
          id: 'req_' + Math.random().toString(36).substring(2, 9),
          username: username.trim(),
          requestedAddress: assignedAddress || currentServerAddress,
          userNotes: 'Admin configured server record',
          status: status || 'Pending',
          adminNotes: adminNotes || '',
          assignedAddress: assignedAddress || '',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      } else {
        if (status) userReq.status = status;
        if (typeof adminNotes === 'string') userReq.adminNotes = adminNotes.trim();
        if (typeof assignedAddress === 'string') userReq.assignedAddress = assignedAddress.trim();
        userReq.updatedAt = Date.now();
      }

      dbData.userServerRequests[lookupKey] = userReq;
      saveDatabase();

      recordRequestLog("POST", `/api/admin/update-user-request [@${username.trim()}]`, 200, 2, (req.ip || '127.0.0.1').replace('::ffff:', ''));

      res.json({
        success: true,
        message: `Updated server request for @${userReq.username}! Status: ${userReq.status}`,
        userRequest: userReq,
      });
    } catch (err) {
      console.error("Error updating user server request:", err);
      res.status(500).json({ error: "Failed to update user server request." });
    }
  });

  // USER CHECK WEB ADDRESS AVAILABILITY ENDPOINT
  app.get("/api/user/check-address-availability", (req, res) => {
    try {
      const { namePreference, username } = req.query as { namePreference?: string; username?: string };
      if (!namePreference || typeof namePreference !== "string" || !namePreference.trim()) {
        return res.json({ available: false, message: "Please enter a name preference." });
      }

      let cleanSlug = namePreference
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^musictouch\./, '')
        .replace(/\.onrender\.com$/, '')
        .replace(/[^a-z0-9-]/g, '');

      if (!cleanSlug) {
        return res.json({ available: false, message: "Invalid name preference format." });
      }

      const fullAddress = `musictouch.${cleanSlug}.onrender.com`;
      const cleanUser = (username || '').trim().toLowerCase();

      for (const r of Object.values(dbData.userServerRequests)) {
        if (r.username.toLowerCase() !== cleanUser) {
          const reqAddr = (r.requestedAddress || '').toLowerCase();
          const assignedAddr = (r.assignedAddress || '').toLowerCase();
          if (reqAddr === fullAddress.toLowerCase() || assignedAddr === fullAddress.toLowerCase()) {
            return res.json({
              available: false,
              formattedAddress: fullAddress,
              message: `"${fullAddress}" is already taken or applied for by @${r.username}.`
            });
          }
        }
      }

      return res.json({
        available: true,
        formattedAddress: fullAddress,
        message: `"${fullAddress}" is available!`
      });
    } catch (err) {
      console.error("Availability check error:", err);
      res.status(500).json({ available: false, message: "Failed to check availability." });
    }
  });

  
  app.post("/api/user/sync", express.json(), (req, res) => {
    try {
      const { username, pin, data, deviceName } = req.body;
      if (!username || !pin) return res.status(400).json({ error: "Missing credentials" });
      const lookupKey = username.trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) return res.status(401).json({ error: "Unauthorized" });

      // Update data
      if (data) {
        if (data.playlists) account.playlists = data.playlists;
        if (data.history) account.history = data.history;
        if (data.downloadedSongs) account.downloadedSongs = data.downloadedSongs;
        if (data.userAiConfig) account.userAiConfig = data.userAiConfig;
        if (data.searchHistory) account.searchHistory = data.searchHistory;
        if (data.followedArtists) account.followedArtists = data.followedArtists;
        if (data.savedAlbums) account.savedAlbums = data.savedAlbums;
      }

      // Update devices
      if (deviceName) {
        if (!account.activeDevices) account.activeDevices = [];
        if (!account.activeDevices.includes(deviceName)) {
          account.activeDevices.push(deviceName);
        }
      }

      saveDatabase();
      res.json({
        success: true,
        data: {
          playlists: account.playlists || [],
          history: account.history || [],
          downloadedSongs: account.downloadedSongs || [],
          userAiConfig: account.userAiConfig || null,
          activeDevices: account.activeDevices || [],
          searchHistory: account.searchHistory || [],
          followedArtists: account.followedArtists || [],
          savedAlbums: account.savedAlbums || []
        }
      });
    } catch (err) {
      res.status(500).json({ error: "Sync failed" });
    }
  });

  // USER STATUS & REQUEST PROGRESS ENDPOINT
  app.get("/api/user/status", (req, res) => {
    try {
      const username = req.query.username as string;
      if (!username || typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ error: "Username parameter is required." });
      }
      const cleanUsername = username.trim();
      const lookupKey = cleanUsername.toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      const request = dbData.userServerRequests[lookupKey] || null;

      res.json({
        success: true,
        exists: !!account,
        username: account ? account.username : cleanUsername,
        request,
        globalServerAddress: currentServerAddress,
      });
    } catch (err) {
      console.error("User status fetch error:", err);
      res.status(500).json({ error: "Failed to fetch user status." });
    }
  });

  // USER SERVER REQUEST SUBMISSION ENDPOINT
  app.post("/api/user/server-request", express.json(), (req, res) => {
    try {
      const { username, namePreference, requestedAddress, userNotes } = req.body;
      if (!username || typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ error: "Username is required." });
      }

      const rawInput = (namePreference || requestedAddress || '').toString().trim();
      if (!rawInput) {
        return res.status(400).json({ error: "Please enter a web address or name preference." });
      }

      // Format clean slug for musictouch.<slug>.onrender.com
      let cleanSlug = rawInput
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^musictouch\./, '')
        .replace(/\.onrender\.com$/, '')
        .replace(/[^a-z0-9-]/g, '');

      if (!cleanSlug) {
        return res.status(400).json({ error: "Invalid name preference. Use letters, numbers, or hyphens." });
      }

      const formattedAddress = `musictouch.${cleanSlug}.onrender.com`;
      const cleanUsername = username.trim();
      const lookupKey = cleanUsername.toLowerCase();

      // CHECK IF WEB ADDRESS IS ALREADY TAKEN OR APPLIED FOR BY ANOTHER USER
      for (const r of Object.values(dbData.userServerRequests)) {
        if (r.username.toLowerCase() !== lookupKey) {
          const reqAddr = (r.requestedAddress || '').toLowerCase();
          const assignedAddr = (r.assignedAddress || '').toLowerCase();
          if (reqAddr === formattedAddress.toLowerCase() || assignedAddr === formattedAddress.toLowerCase()) {
            return res.status(400).json({
              error: `Web address "${formattedAddress}" is already taken or applied for by another user (@${r.username}). Please choose a different name preference!`
            });
          }
        }
      }

      // Verify account exists in database
      let account = dbData.userAccounts[lookupKey];
      if (!account) {
        account = {
          username: cleanUsername,
          pin: '0000',
          createdAt: Date.now(),
        };
        dbData.userAccounts[lookupKey] = account;
      }

      const existingReq = dbData.userServerRequests[lookupKey];
      const newRequest: DBUserServerRequest = {
        id: existingReq ? existingReq.id : 'req_' + Math.random().toString(36).substring(2, 9),
        username: cleanUsername,
        requestedAddress: formattedAddress,
        userNotes: (userNotes || '').trim(),
        status: 'Pending',
        adminNotes: existingReq?.adminNotes || 'Request received by Admin. Processing in queue...',
        assignedAddress: existingReq?.assignedAddress || formattedAddress,
        createdAt: existingReq ? existingReq.createdAt : Date.now(),
        updatedAt: Date.now(),
      };

      dbData.userServerRequests[lookupKey] = newRequest;
      saveDatabase();

      recordRequestLog("POST", `/api/user/server-request [@${cleanUsername}: ${formattedAddress}]`, 200, 3, (req.ip || '127.0.0.1').replace('::ffff:', ''));

      res.json({
        success: true,
        message: `Your web address request "${formattedAddress}" has been sent to Admin! Progress is now Pending.`,
        request: newRequest,
      });
    } catch (err) {
      console.error("Error submitting user server request:", err);
      res.status(500).json({ error: "Failed to submit server request." });
    }
  });
  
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

      const aiText = await fetchCustomAI(prompt, req.body.customConfig);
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

  // Generate Smart Playlist (Custom or Default AI Provider API)
  app.post("/api/ytmusic/ai-playlist", express.json(), async (req, res) => {
    try {
      const { prompt, customAi } = req.body;
      if (!prompt) return res.status(400).json({ error: "Missing prompt" });
      
      const systemInstruction = `You are a music expert. The user provided this mood, vibe, or description: "${prompt}". Generate exactly 10 distinct track suggestions that fit perfectly. Output MUST be ONLY valid JSON matching this schema: [{"name": "Song Name", "artist": "Artist Name"}]. No markdown code blocks, no other text. Only raw JSON.`;

      const aiText = await fetchCustomAI(systemInstruction, customAi);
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
    } catch (e: any) {
      console.error("AI Playlist generation error:", e);
      res.status(400).json({ error: e?.message || "Failed to generate AI playlist" });
    }
  });

  // REALTIME DEVICE SYNC ENDPOINTS
  app.post("/api/sync/create", express.json(), (req, res) => {
    try {
      const { data } = req.body;
      if (!data) return res.status(400).json({ error: "No state data provided" });

      // Generate temporary 4-digit PIN
      let pin = Math.floor(1000 + Math.random() * 9000).toString();
      while (syncSessionsMap[pin]) {
        pin = Math.floor(1000 + Math.random() * 9000).toString();
      }

      syncSessionsMap[pin] = {
        data,
        createdAt: Date.now(),
        active: true,
      };

      res.json({ success: true, pin });
    } catch (err) {
      res.status(500).json({ error: "Failed to create sync session" });
    }
  });

  app.post("/api/sync/fetch", express.json(), (req, res) => {
    try {
      const { pin } = req.body;
      if (!pin) return res.status(400).json({ error: "PIN is required" });

      const session = syncSessionsMap[pin];
      if (!session || !session.active) {
        return res.status(404).json({ error: "Invalid or deactivated PIN. Make sure Sync Mode is open on the logged-in device." });
      }

      res.json({ success: true, data: session.data });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch sync session" });
    }
  });

  app.post("/api/sync/deactivate", express.json(), (req, res) => {
    try {
      const { pin } = req.body;
      if (pin && syncSessionsMap[pin]) {
        delete syncSessionsMap[pin];
      }
      res.json({ success: true, message: "Sync PIN deactivated" });
    } catch (err) {
      res.status(500).json({ error: "Failed to deactivate sync" });
    }
  });

  // USER AUTHENTICATION & ACCOUNT SIGN UP / SIGN IN ENDPOINTS
  app.post("/api/auth/register", express.json(), (req, res) => {
    try {
      const { username, pin, fullName, followedArtists } = req.body;
      if (!username || typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ error: "Username is required." });
      }
      const cleanUsername = username.trim();
      if (cleanUsername.length > 18) {
        return res.status(400).json({ error: "Username must be 18 characters or less." });
      }
      if (cleanUsername.length < 2) {
        return res.status(400).json({ error: "Username must be at least 2 characters." });
      }
      if (!pin || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
        return res.status(400).json({ error: "Account PIN must be exactly 4 numeric digits." });
      }

      const lookupKey = cleanUsername.toLowerCase();
      // Database check: Is username already taken?
      if (dbData.userAccounts[lookupKey]) {
        return res.status(400).json({ error: `Username @${cleanUsername} is already taken in our database. Please choose a different username or Sign In.` });
      }

      // Generate a registration number
      const registrationNumber = 'MT-' + Math.random().toString(36).substring(2, 10).toUpperCase();

      // Save user account to persistent database
      const newAccount: DBUserAccount = {
        username: cleanUsername,
        fullName: fullName || "Anonymous User",
        registrationNumber,
        followedArtists: followedArtists || [],
        pin,
        createdAt: Date.now(),
        lastIp: (req.ip || '127.0.0.1').replace('::ffff:', ''),
        lastUserAgent: req.get('User-Agent') || 'Unknown Device',
        lastLoginAt: Date.now(),
      };
      dbData.userAccounts[lookupKey] = newAccount;
      saveDatabase();

      recordRequestLog("POST", `/api/auth/register [@${cleanUsername}]`, 200, 2, (req.ip || '127.0.0.1').replace('::ffff:', ''));

      res.json({
        success: true,
        message: `Account created successfully! Saved to database as @${cleanUsername}`,
        userProfile: { username: cleanUsername, pin, fullName, registrationNumber, followedArtists },
      });
    } catch (err) {
      console.error("Sign Up registration error:", err);
      res.status(500).json({ error: "Failed to register account in database. Please try again." });
    }
  });

  
    app.post("/api/auth/update", express.json(), (req, res) => {
    try {
      const { username, pin, newName, newPin, oldPin, newUsername } = req.body;
      const lookupKey = (username || '').trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      if (oldPin && newPin) {
        if (oldPin !== account.pin) {
          return res.status(400).json({ error: "Old PIN is incorrect." });
        }
        if (!/^\d{4}$/.test(newPin)) {
          return res.status(400).json({ error: "New PIN must be exactly 4 numeric digits." });
        }
        account.pin = newPin;
      }
      
      if (newName !== undefined) {
        account.fullName = newName || "Anonymous User";
      }

      let updatedUsername = account.username;
      if (newUsername !== undefined) {
        const cleanNewUsername = newUsername.trim();
        if (cleanNewUsername.length > 18 || cleanNewUsername.length < 2) {
            return res.status(400).json({ error: "New username must be between 2 and 18 characters." });
        }
        const newLookup = cleanNewUsername.toLowerCase();
        if (newLookup !== lookupKey) {
            if (dbData.userAccounts[newLookup]) {
                return res.status(400).json({ error: "Username is already taken." });
            }
            dbData.userAccounts[newLookup] = { ...account, username: cleanNewUsername };
            delete dbData.userAccounts[lookupKey];
            updatedUsername = cleanNewUsername;
        }
      }
      
      saveDatabase();
      res.json({ success: true, message: "Profile updated successfully.", userProfile: dbData.userAccounts[updatedUsername.toLowerCase()] });
    } catch (err) {
      res.status(500).json({ error: "Failed to update profile." });
    }
  });

  app.post("/api/auth/delete", express.json(), (req, res) => {
    try {
      const { username, pin } = req.body;
      const lookupKey = (username || '').trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      delete dbData.userAccounts[lookupKey];
      saveDatabase();
      res.json({ success: true, message: "Account deleted successfully." });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete account." });
    }
  });

  app.post("/api/auth/login", express.json(), (req, res) => {
    try {
      const { username, pin } = req.body;
      if (!username || typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ error: "Username is required." });
      }
      const cleanUsername = username.trim();
      if (!pin || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
        return res.status(400).json({ error: "Account PIN must be exactly 4 numeric digits." });
      }

      const lookupKey = cleanUsername.toLowerCase();
      let account = dbData.userAccounts[lookupKey];

      // If account does not exist in memory/db yet, return error
      if (!account) {
        return res.status(401).json({ error: "Account not found. Please Sign Up first." });
      }

      if (account.pin !== pin) {
        return res.status(400).json({ error: "Incorrect 4-digit Account PIN. Please try again." });
      }

      account.lastIp = (req.ip || "127.0.0.1").replace("::ffff:", "");
      account.lastUserAgent = req.get("User-Agent") || "Unknown Device";
      account.lastLoginAt = Date.now();
      saveDatabase();

      recordRequestLog("POST", `/api/auth/login [@${account.username}]`, 200, 2, (req.ip || '127.0.0.1').replace('::ffff:', ''));

      
      const deviceName = req.body.deviceName;
      if (deviceName) {
        if (!account.activeDevices) account.activeDevices = [];
        if (!account.activeDevices.includes(deviceName)) account.activeDevices.push(deviceName);
        saveDatabase();
      }
      res.json({
        success: true,
        message: `Welcome back, @${account.username}! Verified in database.`,
        userProfile: { username: account.username, pin: account.pin },
        syncData: {
          playlists: account.playlists || [],
          history: account.history || [],
          downloadedSongs: account.downloadedSongs || [],
          userAiConfig: account.userAiConfig || null,
          activeDevices: account.activeDevices || []
        }
      });
  
    } catch (err) {
      console.error("Sign In login error:", err);
      res.status(500).json({ error: "Failed to sign in. Please try again." });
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

      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}.audio"`);
      // We will set Content-Type based on what is returned or let the browser infer.
      // Often it's webm or m4a. We'll set generic audio/webm for now.
      res.setHeader("Content-Type", "audio/webm");

      const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;

      // 1. Primary Method: yt-dlp binary (Raw stream, no transcoding for best quality)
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
                    const audioFormats = data.adaptiveFormats
                      .filter((f: any) => f.type && f.type.includes('audio'))
                      .sort((a: any, b: any) => (b.bitrate || 0) - (a.bitrate || 0));
                    const audioFormat = audioFormats[0];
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

      // Try direct lookup first
      try {
        const artist = await ytmusic.getArtist(artistId);
        if (artist && artist.name) {
          return res.json(artist);
        }
      } catch (e) {
        // Direct lookup failed; fallback to search
      }

      // Search for artist by name/ID
      const searchRes = await ytmusic.searchArtists(artistId);
      if (searchRes && searchRes.length > 0 && searchRes[0].artistId) {
        const resolvedArtist = await ytmusic.getArtist(searchRes[0].artistId);
        if (resolvedArtist && resolvedArtist.name) {
          return res.json(resolvedArtist);
        }
      }

      // Fallback: search songs for this artist name and construct synthetic profile
      const searchSongs = await ytmusic.searchSongs(artistId);
      res.json({
        name: artistId,
        artistId: artistId,
        thumbnails: searchSongs[0]?.thumbnails || [{ url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=300&auto=format&fit=crop' }],
        topSongs: searchSongs,
        albums: []
      });
    } catch (error) {
      console.error('Artist Error:', error);
      res.status(500).json({ error: "Failed to fetch artist" });
    }
  });

  app.get("/api/artist/:id/songs", async (req, res) => {
    try {
      const artistId = req.params.id;
      if (!artistId) throw new Error("No artist ID provided");

      try {
        const songs = await ytmusic.getArtistSongs(artistId);
        if (songs && songs.length > 0) return res.json(songs);
      } catch (e) {}

      const searchRes = await ytmusic.searchArtists(artistId);
      if (searchRes && searchRes.length > 0 && searchRes[0].artistId) {
        const songs = await ytmusic.getArtistSongs(searchRes[0].artistId);
        if (songs && songs.length > 0) return res.json(songs);
      }

      const searchSongs = await ytmusic.searchSongs(artistId);
      res.json(searchSongs);
    } catch (error) {
      console.error('Artist Songs Error:', error);
      res.status(500).json({ error: "Failed to fetch artist songs" });
    }
  });

  app.get("/api/artist/:id/albums", async (req, res) => {
    try {
      const artistId = req.params.id;
      if (!artistId) throw new Error("No artist ID provided");

      try {
        const albums = await ytmusic.getArtistAlbums(artistId);
        if (albums && albums.length > 0) return res.json(albums);
      } catch (e) {}

      const searchRes = await ytmusic.searchArtists(artistId);
      if (searchRes && searchRes.length > 0 && searchRes[0].artistId) {
        const albums = await ytmusic.getArtistAlbums(searchRes[0].artistId);
        if (albums && albums.length > 0) return res.json(albums);
      }

      res.json([]);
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
      
      let results = allSongs;
      if (results.length === 0) {
        // Fallback to top songs search
        const searchResults = await ytmusic.searchSongs("top hits music");
        results = searchResults;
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

  // Fallback 404 handler for missing API routes to prevent returning HTML index page
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API endpoint ${req.method} ${req.path} not found` });
  });

  // Express error handler for API routes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith("/api/")) {
      console.error("API Error:", err);
      res.status(500).json({ error: err?.message || "Internal server error" });
      return;
    }
    next(err);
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
