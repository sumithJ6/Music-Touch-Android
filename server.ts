import { GoogleGenAI } from '@google/genai';
import ytSearch from 'yt-search';
import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const SERVER_START_TIME = Date.now();
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_PIN = process.env.ADMIN_PIN || '6902';

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Body parsing middleware for JSON requests
app.use(express.json({ limit: '5mb' }));
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && req.path.startsWith('/api/')) {
    return res.status(400).json({ error: "Invalid JSON request body", results: [], song: null });
  }
  next(err);
});

// Request logging for Admin diagnostics (last 100 API requests)
const recentRequestLogs: any[] = [];
app.use((req, res, next) => {
  if (req.path.startsWith('/api/') && !req.path.startsWith('/api/admin/')) {
    const start = Date.now();
    res.on('finish', () => {
      recentRequestLogs.unshift({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
        ip: req.ip || '127.0.0.1'
      });
      if (recentRequestLogs.length > 100) recentRequestLogs.pop();
    });
  }
  next();
});

// Rate Limiter against 4-digit PIN brute-force attacks
interface RateLimitRecord {
  count: number;
  resetAt: number;
}
const rateLimitStore = new Map<string, RateLimitRecord>();

function checkRateLimit(key: string, maxAttempts: number = 5, windowMs: number = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(key);
  if (!record || now > record.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (record.count >= maxAttempts) {
    return false;
  }
  record.count += 1;
  return true;
}

function clearRateLimit(key: string) {
  rateLimitStore.delete(key);
}

// Cryptographic PIN Hashing & Session Token Helpers
function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPin(pin: string, user: any): boolean {
  if (!pin || !user) return false;
  if (user.pinHash && typeof user.pinHash === 'string' && user.pinHash.includes(':')) {
    const [salt, key] = user.pinHash.split(':');
    const derived = crypto.scryptSync(pin, salt, 32);
    const keyBuf = Buffer.from(key, 'hex');
    if (derived.length === keyBuf.length) {
      return crypto.timingSafeEqual(derived, keyBuf);
    }
    return false;
  }
  // Backward compatibility for legacy plaintext PIN records
  if (user.pin) {
    return String(user.pin) === String(pin);
  }
  return false;
}

function createSessionToken(username: string): string {
  const payload = `${username.toLowerCase()}:${Date.now()}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64');
}

function verifySessionToken(token: string | undefined, username: string): boolean {
  if (!token || !username) return false;
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [tokenUser, timestampStr, sig] = decoded.split(':');
    if (!tokenUser || !timestampStr || !sig) return false;
    if (tokenUser !== username.toLowerCase()) return false;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(`${tokenUser}:${timestampStr}`).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

function sanitizeUser(user: any) {
  const { pin, pinHash, ...safeUser } = user;
  return {
    ...safeUser,
    sessionToken: createSessionToken(user.username)
  };
}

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
async function fetchItunesSearch(query: string, limit: number = 40) {
  const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=${limit}`);
  if (!res.ok) throw new Error("iTunes search failed");
  const data = await res.json();
  return (data.results || []).map(formatItunesTrack);
}

/**
 * Accurately resolves a song query (e.g. "Song Title - Artist" or "Artist - Song Title")
 * against the iTunes catalog, filtering out karaoke/tribute covers and matching both song & artist
 * so the returned track always has the genuine official album cover and previewUrl.
 */
async function resolveAccurateItunesSong(rawQuery: string): Promise<any | null> {
  const clean = String(rawQuery || '').replace(/['"]/g, '').trim();
  if (!clean) return null;

  const cacheKey = `accurate_song_v2:${clean.toLowerCase()}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&entity=song&limit=10`);
    if (!res.ok) return null;
    const data = await res.json();
    const results: any[] = Array.isArray(data?.results) ? data.results : [];
    if (results.length === 0) return null;

    const parts = clean.split(/\s*[-–—]\s*|\s+by\s+/i).map(p => p.trim().toLowerCase()).filter(Boolean);
    const partA = parts[0] || clean.toLowerCase();
    const partB = parts[1] || '';

    const junkPattern = /\b(karaoke|tribute|made famous|in the style of|8-bit|lullaby|ringtone|instrumental version|piano version)\b/i;

    let bestItem = results[0];
    let bestScore = -999;

    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (!r || !r.trackName || !r.artistName || !r.artworkUrl100) continue;
      const tName = String(r.trackName).toLowerCase();
      const aName = String(r.artistName).toLowerCase();
      const cName = String(r.collectionName || '').toLowerCase();

      let score = 30 - i * 2;

      if (junkPattern.test(tName) || junkPattern.test(aName) || junkPattern.test(cName)) {
        score -= 100;
      }

      if (partB) {
        const directMatch =
          (tName.includes(partA) || partA.includes(tName)) &&
          (aName.includes(partB) || partB.includes(aName));
        const swappedMatch =
          (tName.includes(partB) || partB.includes(tName)) &&
          (aName.includes(partA) || partA.includes(aName));

        if (directMatch || swappedMatch) score += 90;
        else if (tName === partA || tName === partB) score += 45;
        else if (aName === partA || aName === partB) score += 35;
      } else {
        if (tName === partA) score += 60;
        else if (tName.includes(partA)) score += 35;
        if (aName === partA) score += 50;
        else if (aName.includes(partA)) score += 25;
      }

      if (r.previewUrl) score += 10;

      if (score > bestScore) {
        bestScore = score;
        bestItem = r;
      }
    }

    const formatted = formatItunesTrack(bestItem);
    setCached(cacheKey, formatted, 1000 * 60 * 60);
    return formatted;
  } catch {
    return null;
  }
}

async function fetchItunesTop() {
  const res = await fetch(`https://itunes.apple.com/us/rss/topsongs/limit=50/json`);
  if (!res.ok) throw new Error("iTunes rss failed");
  const data = await res.json();
  return (data?.feed?.entry || []).map(formatItunesRssTrack);
}

function formatItunesTrack(track: any) {
  const artwork = track.artworkUrl100 || track.artworkUrl60 || '';
  const hiResArtwork = artwork
    ? artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600')
    : '';
  const idStr = track.trackId ? track.trackId.toString() : Math.random().toString(36).slice(2, 10);
  const titleStr = track.trackName || track.collectionName || 'Unknown Title';
  const artistStr = track.artistName || 'Unknown Artist';
  const artistIdStr = track.artistId ? track.artistId.toString() : artistStr;
  const albumStr = track.collectionName || '';
  const albumIdStr = track.collectionId ? track.collectionId.toString() : '';
  const durationSec = Math.floor((track.trackTimeMillis || 0) / 1000) || 180;

  return {
    id: idStr,
    videoId: idStr,
    type: 'SONG',
    entityType: 'song',
    title: titleStr,
    name: titleStr,
    artist: artistStr,
    artistName: artistStr,
    artistId: artistIdStr,
    album: albumStr,
    albumId: albumIdStr,
    artworkUrl: hiResArtwork || artwork,
    previewUrl: track.previewUrl || undefined,
    duration: durationSec,
    trackNumber: track.trackNumber || undefined,
    genre: track.primaryGenreName || 'Music',
    thumbnails: [
      { url: artwork, width: 100, height: 100 },
      { url: hiResArtwork || artwork, width: 600, height: 600 }
    ]
  };
}

function formatItunesRssTrack(entry: any) {
  const trackId = entry?.id?.attributes?.['im:id'] || Math.random().toString(36).slice(2, 10);
  const artworkUrl = entry?.['im:image']?.[2]?.label || entry?.['im:image']?.[0]?.label || '';
  const hiResArtwork = artworkUrl ? artworkUrl.replace(/170x170bb/g, '600x600bb').replace(/170x170/g, '600x600') : '';
  const previewLink = Array.isArray(entry?.link)
    ? entry.link.find((l: any) => l?.attributes?.type === 'audio/x-m4a' || l?.attributes?.rel === 'enclosure')?.attributes?.href
    : undefined;
  const titleStr = entry?.['im:name']?.label || 'Unknown Title';
  const artistStr = entry?.['im:artist']?.label || 'Unknown Artist';
  const artistIdStr = entry?.['im:artist']?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] || artistStr;
  const albumStr = entry?.['im:collection']?.['im:name']?.label || '';
  const albumIdStr = entry?.['im:collection']?.link?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] || '';

  return {
    id: trackId,
    videoId: trackId,
    type: 'SONG',
    entityType: 'song',
    title: titleStr,
    name: titleStr,
    artist: artistStr,
    artistName: artistStr,
    artistId: artistIdStr,
    album: albumStr,
    albumId: albumIdStr,
    artworkUrl: hiResArtwork || artworkUrl,
    previewUrl: previewLink,
    duration: 180,
    genre: entry?.category?.attributes?.label || 'Music',
    thumbnails: [
      { url: artworkUrl, width: 170, height: 170 },
      { url: hiResArtwork || artworkUrl, width: 600, height: 600 }
    ]
  };
}

// ----------------- AUTHENTICATION & ACCOUNT ENDPOINTS -----------------

app.post("/api/auth/register", (req, res) => {
  try {
    const { username, pin, fullName, followedArtists } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanPin = (pin || '').trim();

    if (!cleanUsername || cleanUsername.length < 2 || cleanUsername.length > 24) {
      return res.status(400).json({ error: "Username must be between 2 and 24 characters." });
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
      return res.status(400).json({ error: "Username may only contain letters, numbers, underscores, dots, and hyphens." });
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
      pinHash: hashPin(cleanPin),
      fullName: (fullName || '').trim().slice(0, 60),
      followedArtists: Array.isArray(followedArtists) ? followedArtists.slice(0, 50) : [],
      registrationNumber,
      createdAt: Date.now(),
      lastLoginAt: Date.now()
    };

    users.push(newUser);
    saveUsers(users);

    res.json({
      success: true,
      message: `Account created successfully! Welcome @${cleanUsername}`,
      userProfile: sanitizeUser(newUser)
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

    const rateKey = `login:${req.ip}:${cleanUsername.toLowerCase()}`;
    if (!checkRateLimit(rateKey, 5, 15 * 60 * 1000)) {
      return res.status(429).json({ error: "Too many failed login attempts. Please wait 15 minutes." });
    }

    const users = loadUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (userIndex === -1) {
      return res.status(404).json({ error: "Account not found with this username." });
    }

    const user = users[userIndex];
    if (!verifyPin(cleanPin, user)) {
      return res.status(401).json({ error: "Incorrect 4-digit PIN." });
    }

    clearRateLimit(rateKey);

    // Upgrade legacy plaintext PIN to scrypt hash automatically
    if (user.pin && !user.pinHash) {
      user.pinHash = hashPin(cleanPin);
      delete user.pin;
    }
    user.lastLoginAt = Date.now();
    saveUsers(users);

    res.json({
      success: true,
      message: `Signed in as @${user.username}`,
      userProfile: sanitizeUser(user)
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed on server." });
  }
});

app.post("/api/auth/update", (req, res) => {
  try {
    const { username, pin, oldPin, sessionToken, newFullName, newName, newUsername, newPin, followedArtists } = req.body;
    const cleanUsername = (username || '').trim();
    const verificationPin = (oldPin || pin || '').trim();

    const rateKey = `update:${req.ip}:${cleanUsername.toLowerCase()}`;
    if (!checkRateLimit(rateKey, 8, 15 * 60 * 1000)) {
      return res.status(429).json({ error: "Too many attempts. Please wait a few minutes." });
    }

    const users = loadUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (userIndex === -1) {
      return res.status(404).json({ error: "User account not found." });
    }

    const user = users[userIndex];
    const hasValidToken = verifySessionToken(sessionToken, cleanUsername);
    const hasValidPin = verificationPin ? verifyPin(verificationPin, user) : false;

    // Require PIN verification when changing PIN, or either valid sessionToken or PIN for profile edits
    if (newPin && !hasValidPin) {
      return res.status(401).json({ error: "Current 4-digit PIN is incorrect." });
    }
    if (!hasValidPin && !hasValidToken) {
      return res.status(401).json({ error: "Authentication failed. Please verify your PIN." });
    }

    clearRateLimit(rateKey);

    if (newUsername && newUsername.trim().toLowerCase() !== cleanUsername.toLowerCase()) {
      const candidate = newUsername.trim();
      if (candidate.length < 2 || candidate.length > 24 || !/^[a-zA-Z0-9_.-]+$/.test(candidate)) {
        return res.status(400).json({ error: "Invalid username format." });
      }
      const taken = users.some(u => u.username.toLowerCase() === candidate.toLowerCase());
      if (taken) {
        return res.status(400).json({ error: "New username is already taken." });
      }
      user.username = candidate;
    }

    const resolvedFullName = newFullName !== undefined ? newFullName : newName;
    if (resolvedFullName !== undefined) {
      user.fullName = String(resolvedFullName).trim().slice(0, 60);
    }

    if (newPin) {
      if (!/^\d{4}$/.test(newPin.trim())) {
        return res.status(400).json({ error: "New PIN must be exactly 4 digits." });
      }
      user.pinHash = hashPin(newPin.trim());
      delete user.pin;
    }

    if (Array.isArray(followedArtists)) {
      user.followedArtists = followedArtists.slice(0, 50);
    }

    user.updatedAt = Date.now();
    saveUsers(users);

    res.json({
      success: true,
      message: "Profile updated successfully.",
      userProfile: sanitizeUser(user)
    });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile." });
  }
});

// Explicit Account Deletion (strictly requires PIN verification)
app.post("/api/auth/delete", (req, res) => {
  try {
    const { username, pin } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanPin = (pin || '').trim();

    if (!cleanUsername || !cleanPin) {
      return res.status(400).json({ error: "Username and 4-digit PIN are required to delete account." });
    }

    const rateKey = `delete:${req.ip}:${cleanUsername.toLowerCase()}`;
    if (!checkRateLimit(rateKey, 5, 15 * 60 * 1000)) {
      return res.status(429).json({ error: "Too many failed PIN attempts. Please try again later." });
    }

    const users = loadUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    
    if (userIndex === -1) {
      return res.json({ success: true, message: "Account deleted successfully from device." });
    }

    if (!verifyPin(cleanPin, users[userIndex])) {
      return res.status(401).json({ error: "Incorrect 4-digit PIN." });
    }

    clearRateLimit(rateKey);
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

const activeSyncs = new Map<string, any>();

app.post("/api/sync/create", (req, res) => {
  const rawBody = req.body || {};
  const data = rawBody.data || rawBody;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ error: "No data provided" });
  }
  // Strip any sensitive session/pin fields from synced profile
  const safeData = { ...data };
  if (safeData.userProfile) {
    const { pin, pinHash, ...restProfile } = safeData.userProfile;
    safeData.userProfile = restProfile;
  }
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += crypto.randomInt(0, 10).toString();
  }
  activeSyncs.set(code, safeData);
  setTimeout(() => {
    activeSyncs.delete(code);
  }, 10 * 60 * 1000); // 10 minute expiry
  res.json({ code, pin: code });
});

app.post("/api/sync/fetch", (req, res) => {
  const pin = String(req.body?.pin || req.body?.code || '').trim();
  if (!pin) return res.status(400).json({ error: "No code provided" });

  const rateKey = `sync:${req.ip}`;
  if (!checkRateLimit(rateKey, 5, 10 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many invalid code attempts. Please wait 10 minutes." });
  }

  const data = activeSyncs.get(pin);
  if (!data) {
    return res.status(404).json({ error: "Sync session not found or expired" });
  }
  // One-time consumption: delete immediately upon fetch
  activeSyncs.delete(pin);
  clearRateLimit(rateKey);
  res.json({ data });
});

app.get("/api/sync/:code", (req, res) => {
  const pin = String(req.params.code || '').trim();
  if (!pin) return res.status(400).json({ error: "No code provided" });

  const rateKey = `sync:${req.ip}`;
  if (!checkRateLimit(rateKey, 5, 10 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many invalid code attempts. Please wait 10 minutes." });
  }

  const data = activeSyncs.get(pin);
  if (!data) {
    return res.status(404).json({ error: "Sync session not found or expired" });
  }
  activeSyncs.delete(pin);
  clearRateLimit(rateKey);
  res.json({ data });
});

app.post("/api/sync/deactivate", (req, res) => {
  const pin = String(req.body?.pin || req.body?.code || '').trim();
  if (pin) {
    activeSyncs.delete(pin);
  }
  res.json({ success: true });
});

// ----------------- SEARCH SUGGESTIONS ENDPOINT -----------------

app.get("/api/suggestions", async (req, res) => {
  try {
    const q = ((req.query.q as string) || '').trim();
    if (!q || q.length < 2) return res.json([]);

    const cacheKey = `suggest_v2:${q.toLowerCase()}`;
    const cached = getCached<string[]>(cacheKey);
    if (cached) return res.json(cached);

    const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=8`).catch(() => null);
    let baseSuggestions: string[] = [];
    if (itunesRes && itunesRes.ok) {
      const data = await itunesRes.json().catch(() => ({ results: [] }));
      baseSuggestions = Array.from(
        new Set<string>(
          (data.results || [])
            .map((r: any) => `${r.trackName} - ${r.artistName}`)
            .filter(Boolean)
        )
      ).slice(0, 6);
    }

    // If the user typed a mood/genre/descriptive phrase or fewer than 4 catalog matches exist, enrich with AI search suggestions
    if (baseSuggestions.length < 4 || q.split(/\s+/).length >= 2) {
      const suggestionPrompt = `You are a Principal Music Search & Catalog Discovery Engine.
A listener is typing the search query: "${q}".
Analyze the query for:
1. Exact or partial song title / artist / lyric fragment matches.
2. Sonic mood, sub-genre, or era intent if the query is descriptive.
Return ONLY a JSON array of up to 6 highly relevant canonical search completions formatted as ["Song Title - Artist Name", ...]. No markdown or explanation.`;

      const { text: aiText } = await generateMultiTierServerAiText(suggestionPrompt);
      if (aiText) {
        const parsed = parseJsonFromAi(aiText);
        if (Array.isArray(parsed)) {
          const aiList = parsed.map((item: any) => String(item || '').trim()).filter(Boolean);
          baseSuggestions = Array.from(new Set([...baseSuggestions, ...aiList])).slice(0, 6);
        }
      }
    }

    if (baseSuggestions.length > 0) {
      setCached(cacheKey, baseSuggestions, 1000 * 60 * 15);
    }
    return res.json(baseSuggestions);
  } catch {
    return res.json([]);
  }
});

// ----------------- MUSIC CATALOG & SEARCH ENDPOINTS -----------------

function cleanArtistChannelName(rawName?: string): string {
  if (!rawName) return 'Unknown Artist';
  return rawName
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim() || rawName;
}

async function handleUnifiedSearch(req: any, res: any) {
  try {
    const query = String(req.body?.q || req.query?.q || '').trim();
    if (!query) {
      return res.json({ songs: [], artists: [], albums: [], intermixedResults: [], topResult: null, results: [] });
    }

    const likedSongs: any[] = Array.isArray(req.body?.likedSongs) ? req.body.likedSongs : [];
    const history: any[] = Array.isArray(req.body?.history) ? req.body.history : [];
    const userAi = req.body?.customAi || req.body?.customConfig;

    const cleanTerm = query.toLowerCase();
    const encodedTerm = encodeURIComponent(query);

    const [songsRes, albumsRes, artistsRes] = await Promise.all([
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=song&limit=35`).catch(() => null),
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=album&limit=16`).catch(() => null),
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=musicArtist&limit=12`).catch(() => null)
    ]);

    const [songsData, albumsData, artistsData] = await Promise.all([
      songsRes && songsRes.ok ? songsRes.json().catch(() => ({ results: [] })) : { results: [] },
      albumsRes && albumsRes.ok ? albumsRes.json().catch(() => ({ results: [] })) : { results: [] },
      artistsRes && artistsRes.ok ? artistsRes.json().catch(() => ({ results: [] })) : { results: [] }
    ]);

    const songs = (songsData.results || []).map(formatItunesTrack);

    const albums = (albumsData.results || []).map((a: any) => {
      const artwork = a.artworkUrl100 || '';
      const hiRes = artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600');
      const albumIdStr = a.collectionId ? a.collectionId.toString() : Math.random().toString(36).slice(2, 10);
      const titleStr = a.collectionName || 'Unknown Album';
      const artistStr = a.artistName || 'Various Artists';
      const artistIdStr = a.artistId ? a.artistId.toString() : artistStr;
      return {
        id: albumIdStr,
        albumId: albumIdStr,
        type: 'ALBUM',
        entityType: 'album',
        title: titleStr,
        name: titleStr,
        artist: artistStr,
        artistId: artistIdStr,
        artworkUrl: hiRes || artwork,
        releaseDate: a.releaseDate || undefined,
        year: a.releaseDate ? new Date(a.releaseDate).getFullYear().toString() : '2024',
        genre: a.primaryGenreName || 'Album',
        thumbnails: [
          { url: artwork, width: 100, height: 100 },
          { url: hiRes || artwork, width: 600, height: 600 }
        ]
      };
    });

    const artistArtworkMap = new Map<string, string>();
    for (const s of songs) {
      const artUrl = s.artworkUrl;
      if (s.artistId && artUrl && !artistArtworkMap.has(String(s.artistId))) {
        artistArtworkMap.set(String(s.artistId), artUrl);
      }
      if (s.artist && artUrl && !artistArtworkMap.has(String(s.artist).toLowerCase())) {
        artistArtworkMap.set(String(s.artist).toLowerCase(), artUrl);
      }
    }
    for (const a of albums) {
      const artUrl = a.artworkUrl;
      if (a.artistId && artUrl && !artistArtworkMap.has(String(a.artistId))) {
        artistArtworkMap.set(String(a.artistId), artUrl);
      }
      if (a.artist && artUrl && !artistArtworkMap.has(String(a.artist).toLowerCase())) {
        artistArtworkMap.set(String(a.artist).toLowerCase(), artUrl);
      }
    }

    const artists = (artistsData.results || []).map((art: any) => {
      const artIdStr = art.artistId ? art.artistId.toString() : art.artistName || Math.random().toString(36).slice(2, 10);
      const artNameStr = art.artistName || 'Unknown Artist';
      const artNameLower = artNameStr.toLowerCase();
      const artwork = artistArtworkMap.get(artIdStr) || artistArtworkMap.get(artNameLower) || '';
      return {
        id: artIdStr,
        artistId: artIdStr,
        type: 'ARTIST',
        entityType: 'artist',
        name: artNameStr,
        title: artNameStr,
        genre: art.primaryGenreName || 'Artist',
        primaryGenreName: art.primaryGenreName || 'Artist',
        artworkUrl: artwork,
        thumbnails: artwork ? [{ url: artwork, width: 600, height: 600 }] : []
      };
    });

    const preferredArtists = new Map<string, number>();
    const likedTrackNames = new Set<string>();
    const skippedTracks = new Set<string>();

    for (const s of likedSongs) {
      const aName = String(typeof s?.artist === 'string' ? s.artist : s?.artist?.name || '').toLowerCase();
      const tName = String(s?.title || s?.name || '').toLowerCase();
      if (aName) preferredArtists.set(aName, (preferredArtists.get(aName) || 0) + 28);
      if (tName) likedTrackNames.add(tName);
    }

    for (const h of history) {
      const aName = String(typeof h?.artist === 'string' ? h.artist : h?.song?.artist?.name || '').toLowerCase();
      const tName = String(h?.title || h?.song?.name || '').toLowerCase();
      if (h?.skipped) {
        if (tName) skippedTracks.add(tName);
      } else if (aName) {
        preferredArtists.set(aName, (preferredArtists.get(aName) || 0) + 18);
      }
    }

    // Optional AI Search Re-Ranking & Sonic Affinity Boost
    const aiBoostMap = new Map<string, number>();
    try {
      const topCandidates = [
        ...songs.slice(0, 12).map((s: any) => `SONG:${s.id}|${s.title} - ${s.artist}`),
        ...artists.slice(0, 5).map((a: any) => `ARTIST:${a.id}|${a.name}`),
        ...albums.slice(0, 5).map((al: any) => `ALBUM:${al.id}|${al.title} - ${al.artist}`)
      ];
      if (topCandidates.length > 0) {
        const favArtistSample = Array.from(preferredArtists.keys()).slice(0, 6).join(', ') || 'Pop, Indie, R&B, Hip-Hop, Electronic';
        const rankPrompt = `You are a Senior Music Information Retrieval & Search Ranking Specialist.
Evaluate the user's search query "${query}" against their listening affinity (${favArtistSample}).
Determine the user's primary intent (specific track, canonical artist profile, landmark album, or mood/lyric match) and rank the top 10 most relevant items from the candidates below.
Penalize karaoke, tribute, or low-relevance covers; prioritize canonical original recordings and high-affinity artists.
Candidates:
${topCandidates.join('\n')}

Return ONLY a JSON array of the top 10 candidate IDs in exact priority order, e.g. ["12345", "67890", ...].`;

        const { text: aiRankText } = await generateMultiTierServerAiText(rankPrompt, userAi);
        if (aiRankText) {
          const rankedIds = parseJsonFromAi(aiRankText);
          if (Array.isArray(rankedIds)) {
            rankedIds.forEach((rawId: any, idx: number) => {
              const cleanId = String(rawId || '').replace(/^(SONG|ARTIST|ALBUM):/i, '').split('|')[0].trim();
              if (cleanId) {
                aiBoostMap.set(cleanId, Math.max(10, 55 - idx * 5));
              }
            });
          }
        }
      }
    } catch {}

    const scoreItem = (item: any, idxInCategory: number): number => {
      const eType = String(item.entityType || 'song');
      const nameLower = String(item.title || item.name || '').toLowerCase().trim();
      const artistLower = String(item.artist || item.name || '').toLowerCase().trim();
      const baseDecay = eType === 'song' ? idxInCategory * 2.2 : idxInCategory * 4.0;
      let score = Math.max(5, 65 - baseDecay);

      if (nameLower === cleanTerm) {
        score += eType === 'artist' ? 75 : eType === 'album' ? 68 : 66;
      } else if (nameLower.startsWith(cleanTerm)) {
        score += 40;
      } else if (nameLower.includes(cleanTerm)) {
        score += 24;
      }

      if (artistLower === cleanTerm) {
        score += eType === 'artist' ? 58 : 44;
      } else if (artistLower.includes(cleanTerm)) {
        score += 22;
      }

      if (preferredArtists.has(artistLower)) {
        score += preferredArtists.get(artistLower)!;
      }
      if (likedTrackNames.has(nameLower)) {
        score += 45;
      }
      if (skippedTracks.has(nameLower)) {
        score -= 40;
      }
      if (aiBoostMap.has(String(item.id))) {
        score += aiBoostMap.get(String(item.id))!;
      }

      return Math.round(score);
    };

    const rankedSongs = songs.map((s: any, i: number) => ({ ...s, aiRankScore: scoreItem(s, i) }))
      .sort((a: any, b: any) => (b.aiRankScore || 0) - (a.aiRankScore || 0));
    const rankedArtists = artists.map((a: any, i: number) => ({ ...a, aiRankScore: scoreItem(a, i) }))
      .sort((a: any, b: any) => (b.aiRankScore || 0) - (a.aiRankScore || 0));
    const rankedAlbums = albums.map((al: any, i: number) => ({ ...al, aiRankScore: scoreItem(al, i) }))
      .sort((a: any, b: any) => (b.aiRankScore || 0) - (a.aiRankScore || 0));

    const intermixedResults = [...rankedSongs, ...rankedArtists, ...rankedAlbums]
      .sort((a: any, b: any) => (b.aiRankScore || 0) - (a.aiRankScore || 0));

    return res.json({
      songs: rankedSongs,
      artists: rankedArtists,
      albums: rankedAlbums,
      intermixedResults,
      topResult: intermixedResults[0] || rankedSongs[0] || null,
      results: intermixedResults
    });
  } catch (err) {
    console.error("Search handler error:", err);
    return res.json({ songs: [], artists: [], albums: [], intermixedResults: [], topResult: null, results: [] });
  }
}

app.get("/api/search", handleUnifiedSearch);
app.post("/api/search", handleUnifiedSearch);

app.get("/api/explore", async (req, res) => {
  try {
    const cacheKey = "itunes_explore_top_v3";
    const cached = getCached<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const [topTracks, newReleasesRes] = await Promise.all([
      fetchItunesTop().catch(() => fetchItunesSearch("Top Hits 2025", 30)),
      fetch(`https://itunes.apple.com/search?term=${encodeURIComponent("2025 hits")}&entity=album&limit=12`).catch(() => null)
    ]);

    let newReleases: any[] = [];
    if (newReleasesRes && newReleasesRes.ok) {
      const nrData = await newReleasesRes.json().catch(() => ({ results: [] }));
      newReleases = (nrData.results || []).map((a: any) => {
        const artwork = a.artworkUrl100 || '';
        const hiRes = artwork.replace(/100x100bb/g, '600x600bb');
        const idStr = a.collectionId ? a.collectionId.toString() : Math.random().toString(36).slice(2, 10);
        return {
          id: idStr,
          albumId: idStr,
          title: a.collectionName || 'New Release',
          artist: a.artistName || 'Various Artists',
          artistId: a.artistId ? a.artistId.toString() : '',
          artworkUrl: hiRes || artwork,
          releaseDate: a.releaseDate
        };
      });
    }

    const payload = {
      trendingSongs: topTracks,
      newReleases,
      results: topTracks
    };

    if (topTracks.length > 0) {
      setCached(cacheKey, payload, 1000 * 60 * 15);
    }
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: "Explore failed", trendingSongs: [], newReleases: [], results: [] });
  }
});

// Helper to resolve an artist ID or name to canonical iTunes artistId + name
async function resolveArtistIdentity(rawId: string, queryName?: string): Promise<{ artistId: string; artistName: string; genre?: string; isNumeric: boolean }> {
  const decodedId = decodeURIComponent(rawId || '').trim();
  const decodedName = (queryName || '').trim();
  const isYoutubeChannelId = /^UC[a-zA-Z0-9_-]{20,}$/.test(decodedId);

  if (/^[0-9]+$/.test(decodedId)) {
    return { artistId: decodedId, artistName: decodedName || decodedId, isNumeric: true };
  }

  let candidateName = cleanArtistChannelName(decodedName || (!isYoutubeChannelId ? decodedId : '')).replace(/^@/, '').trim();

  if (!candidateName && isYoutubeChannelId) {
    try {
      const chSearch = await ytSearch(decodedId);
      const ch = chSearch.channels?.[0] || chSearch.videos?.[0]?.author;
      if (ch?.name) {
        candidateName = cleanArtistChannelName(ch.name);
      }
    } catch {}
  }

  if (!candidateName) {
    candidateName = decodedId;
  }

  try {
    const resItunes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(candidateName)}&entity=musicArtist&limit=5`);
    if (resItunes.ok) {
      const data = await resItunes.json();
      const results = data.results || [];
      const lowerCandidate = candidateName.toLowerCase();
      const exactMatch = results.find((r: any) => r.artistName?.toLowerCase() === lowerCandidate) ||
        results.find((r: any) => r.artistName?.toLowerCase().includes(lowerCandidate) || lowerCandidate.includes(r.artistName?.toLowerCase()));
      if (exactMatch && exactMatch.artistId) {
        return {
          artistId: exactMatch.artistId.toString(),
          artistName: exactMatch.artistName,
          genre: exactMatch.primaryGenreName || 'Artist',
          isNumeric: true
        };
      }
    }
  } catch {}

  return { artistId: candidateName, artistName: candidateName, genre: 'Artist', isNumeric: false };
}

// Helper to fetch Wikipedia summary and birth/debut info for an artist
async function fetchArtistBioAndFacts(
  artistName: string,
  catalogDebutYear?: string,
  genre?: string
): Promise<{
  biography: string;
  age: string;
  debutYear: string;
  origin: string;
}> {
  const cacheKey = `artist_facts_v2:${artistName.toLowerCase()}`;
  const cached = getCached<{ biography: string; age: string; debutYear: string; origin: string }>(cacheKey);
  if (cached) return cached;

  let wikiExtract = '';
  const candidates = [
    artistName,
    `${artistName} (musician)`,
    `${artistName} (singer)`,
    `${artistName} (band)`
  ];

  for (const title of candidates) {
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
        { headers: { 'User-Agent': 'MusicTouch/2.0' } }
      );
      if (res.ok) {
        const data = await res.json();
        if (
          data?.extract &&
          data.type !== 'disambiguation' &&
          data.extract.length > 60
        ) {
          wikiExtract = String(data.extract);
          break;
        }
      }
    } catch {}
  }

  // Extract birth year / age from Wikipedia extract if present (e.g., "born February 16, 1990")
  let extractedAge = '';
  let extractedDebut = catalogDebutYear || '';
  const currentYear = new Date().getFullYear();

  if (wikiExtract) {
    const birthYearMatch =
      wikiExtract.match(/\bborn\b[^)]*?(\b19\d{2}\b|\b200\d\b)/i) ||
      wikiExtract.match(/\((\b19\d{2}\b)\s*[–-]/);
    if (birthYearMatch && birthYearMatch[1]) {
      const bYear = parseInt(birthYearMatch[1], 10);
      if (bYear > 1920 && bYear < currentYear - 8) {
        extractedAge = `${currentYear - bYear} years old (Born ${bYear})`;
      }
    }
    const formedMatch = wikiExtract.match(/\b(formed|founded|active since|debuted)\s+in\s+(\b19\d{2}\b|\b20\d{2}\b)/i);
    if (formedMatch && formedMatch[2]) {
      if (!extractedDebut || parseInt(formedMatch[2], 10) < parseInt(extractedDebut, 10)) {
        extractedDebut = formedMatch[2];
      }
      if (!extractedAge) {
        extractedAge = `Formed in ${formedMatch[2]} (${currentYear - parseInt(formedMatch[2], 10)} yrs active)`;
      }
    }
  }

  // Enrich with AI Musicologist for exact biography, age, debutYear, and origin
  try {
    const bioPrompt = `You are a Music Encyclopedia Editor. Provide accurate biographical facts for the recording artist or band "${artistName}" (${genre || 'Music'}).
${wikiExtract ? `Reference context: ${wikiExtract.slice(0, 500)}` : ''}
Return ONLY valid JSON with these exact keys:
{
  "biography": "A rich, engaging 3-4 sentence biography covering their musical style, breakthrough era, and signature sound (no technical/AI words)",
  "age": "Exact current age & birth year (e.g. '35 years old (Born 1990)') for solo artists, OR years active (e.g. 'Active Group (Formed 1993)') for bands",
  "debutYear": "4-digit career or recording debut year (e.g. '2011')",
  "origin": "City/Country of origin (e.g. 'Toronto, Canada')"
}`;
    const { text: aiText } = await generateMultiTierServerAiText(bioPrompt);
    if (aiText) {
      const parsed = parseJsonFromAi(aiText);
      if (parsed && (parsed.biography || parsed.age || parsed.debutYear)) {
        const result = {
          biography: String(parsed.biography || wikiExtract || `${artistName} is a standout ${genre || 'recording'} artist known for shaping modern playlists with an unmistakable catalog of hits and deep cuts.`),
          age: String(parsed.age || extractedAge || 'Prime Era'),
          debutYear: String(parsed.debutYear || extractedDebut || '2015'),
          origin: String(parsed.origin || 'Global Stage')
        };
        setCached(cacheKey, result, 1000 * 60 * 60 * 12);
        return result;
      }
    }
  } catch {}

  const fallbackResult = {
    biography:
      wikiExtract ||
      `${artistName} is an influential ${genre || 'music'} artist whose catalog spans chart-topping anthems, fan-favorite albums, and late-night rotation staples.`,
    age: extractedAge || 'Active Artist',
    debutYear: extractedDebut || '2014',
    origin: 'International'
  };
  setCached(cacheKey, fallbackResult, 1000 * 60 * 60 * 6);
  return fallbackResult;
}

// Enhanced Artist Profile endpoint with Biography, Age, Debut Year, All Albums & All Songs
app.get("/api/artist/:id", async (req, res) => {
  try {
    const rawId = req.params.id;
    const queryName = (req.query.name as string) || '';
    const resolved = await resolveArtistIdentity(rawId, queryName);

    let artistName = resolved.artistName;
    let resolvedArtistId = resolved.artistId;
    let artistGenre = resolved.genre || 'Artist';
    let topSongs: any[] = [];
    let albums: any[] = [];
    let thumbnailUrl = '';

    if (resolved.isNumeric) {
      try {
        const [songsRes, albumsRes] = await Promise.all([
          fetch(`https://itunes.apple.com/lookup?id=${resolved.artistId}&entity=song&limit=200`).catch(() => null),
          fetch(`https://itunes.apple.com/lookup?id=${resolved.artistId}&entity=album&limit=100`).catch(() => null)
        ]);

        if (songsRes && songsRes.ok) {
          const data = await songsRes.json();
          const artistObj = data.results?.find((r: any) => r.wrapperType === 'artist');
          if (artistObj?.artistName) artistName = artistObj.artistName;
          if (artistObj?.artistId) resolvedArtistId = artistObj.artistId.toString();
          if (artistObj?.primaryGenreName) artistGenre = artistObj.primaryGenreName;
          topSongs = (data.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        }

        if (albumsRes && albumsRes.ok) {
          const alData = await albumsRes.json();
          albums = (alData.results || []).filter((r: any) => r.wrapperType === 'collection').map((c: any) => {
            const art = (c.artworkUrl100 || '').replace(/100x100bb/g, '600x600bb');
            const idStr = c.collectionId ? c.collectionId.toString() : Math.random().toString(36).slice(2, 10);
            return {
              id: idStr,
              albumId: idStr,
              title: c.collectionName || 'Album',
              artist: c.artistName || artistName,
              artworkUrl: art,
              trackCount: c.trackCount || 0,
              releaseDate: c.releaseDate,
              year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024'
            };
          });
        }
      } catch (e) {
        console.warn("Numeric lookup failed, attempting search fallback", e);
      }
    }

    // Supplement with broader iTunes search so all songs and albums are included
    const [extraSongs, extraAlbumsRes] = await Promise.all([
      topSongs.length < 40 ? fetchItunesSearch(artistName, 120).catch(() => []) : Promise.resolve([]),
      albums.length < 15
        ? fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(artistName)}&entity=album&limit=80`).catch(() => null)
        : Promise.resolve(null)
    ]);

    if (extraSongs.length > 0) {
      const lowerArtist = artistName.toLowerCase();
      const matchingExtra = extraSongs.filter((s: any) =>
        String(s.artist || '').toLowerCase().includes(lowerArtist) ||
        lowerArtist.includes(String(s.artist || '').toLowerCase())
      );
      const combinedSongs = [...topSongs, ...(matchingExtra.length > 0 ? matchingExtra : extraSongs)];
      const seenSongKeys = new Set<string>();
      topSongs = combinedSongs.filter((s: any) => {
        if (!s || !s.title) return false;
        const key = `${String(s.title).toLowerCase().trim()}`;
        if (seenSongKeys.has(key)) return false;
        seenSongKeys.add(key);
        return true;
      });
    } else if (topSongs.length > 0) {
      const seenSongKeys = new Set<string>();
      topSongs = topSongs.filter((s: any) => {
        if (!s || !s.title) return false;
        const key = `${String(s.title).toLowerCase().trim()}`;
        if (seenSongKeys.has(key)) return false;
        seenSongKeys.add(key);
        return true;
      });
    }

    if (extraAlbumsRes && extraAlbumsRes.ok) {
      try {
        const alData = await extraAlbumsRes.json();
        const extraAlbums = (alData.results || []).map((c: any) => {
          const art = (c.artworkUrl100 || '').replace(/100x100bb/g, '600x600bb');
          const idStr = c.collectionId ? c.collectionId.toString() : Math.random().toString(36).slice(2, 10);
          return {
            id: idStr,
            albumId: idStr,
            title: c.collectionName || 'Album',
            artist: c.artistName || artistName,
            artworkUrl: art,
            trackCount: c.trackCount || 0,
            releaseDate: c.releaseDate,
            year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024'
          };
        });
        albums = [...albums, ...extraAlbums];
      } catch {}
    }

    // Deduplicate albums by title and sort newest to oldest
    const seenAlbumTitles = new Set<string>();
    albums = albums
      .filter((a: any) => {
        if (!a || !a.title) return false;
        const key = String(a.title).toLowerCase().trim();
        if (seenAlbumTitles.has(key)) return false;
        seenAlbumTitles.add(key);
        return true;
      })
      .sort((a: any, b: any) => {
        const yA = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
        const yB = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
        return yB - yA;
      });

    // Determine earliest release year from catalog
    const allYears = albums
      .map((a: any) => (a.releaseDate ? new Date(a.releaseDate).getFullYear() : NaN))
      .filter((y: number) => !isNaN(y) && y > 1940 && y <= new Date().getFullYear());
    const earliestCatalogYear = allYears.length > 0 ? String(Math.min(...allYears)) : undefined;

    if (!thumbnailUrl) {
      thumbnailUrl = topSongs[0]?.artworkUrl || albums[0]?.artworkUrl || '';
    }

    const facts = await fetchArtistBioAndFacts(artistName, earliestCatalogYear, artistGenre);

    res.json({
      artist: {
        id: resolvedArtistId,
        name: artistName,
        genre: artistGenre,
        artworkUrl: thumbnailUrl,
        biography: facts.biography,
        age: facts.age,
        debutYear: facts.debutYear,
        origin: facts.origin
      },
      name: artistName,
      artistId: resolvedArtistId,
      biography: facts.biography,
      age: facts.age,
      debutYear: facts.debutYear,
      origin: facts.origin,
      thumbnails: thumbnailUrl ? [{ url: thumbnailUrl, width: 600, height: 600 }] : [],
      topSongs,
      allSongs: topSongs,
      albums,
      allAlbums: albums
    });
  } catch (err) {
    console.error("Artist profile failed", err);
    res.json({
      artist: { id: req.params.id, name: req.params.id, genre: 'Artist', artworkUrl: '' },
      name: req.params.id,
      artistId: req.params.id,
      thumbnails: [],
      topSongs: [],
      allSongs: [],
      albums: [],
      allAlbums: []
    });
  }
});

app.get("/api/artist/:id/songs", async (req, res) => {
  try {
    const rawId = req.params.id;
    const queryName = (req.query.name as string) || '';
    const resolved = await resolveArtistIdentity(rawId, queryName);
    let songs: any[] = [];

    if (resolved.isNumeric) {
      try {
        const url = `https://itunes.apple.com/lookup?id=${resolved.artistId}&entity=song&limit=50`;
        const resItunes = await fetch(url);
        if (resItunes.ok) {
          const data = await resItunes.json();
          songs = (data.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        }
      } catch (e) {}
    }
    if (songs.length === 0) {
      songs = await fetchItunesSearch(resolved.artistName || rawId, 40).catch(() => []);
    }
    res.json(songs);
  } catch (err) {
    res.json([]);
  }
});

app.get("/api/artist/:id/albums", async (req, res) => {
  try {
    const rawId = req.params.id;
    const queryName = (req.query.name as string) || '';
    const resolved = await resolveArtistIdentity(rawId, queryName);
    let albums: any[] = [];

    if (resolved.isNumeric) {
      try {
        const url = `https://itunes.apple.com/lookup?id=${resolved.artistId}&entity=album&limit=50`;
        const resItunes = await fetch(url);
        if (resItunes.ok) {
          const data = await resItunes.json();
          albums = (data.results || []).filter((r: any) => r.wrapperType === 'collection').map((c: any) => {
            const art = (c.artworkUrl100 || '').replace(/100x100bb/g, '600x600bb');
            const idStr = c.collectionId.toString();
            return {
              id: idStr,
              albumId: idStr,
              title: c.collectionName,
              type: 'ALBUM',
              artworkUrl: art,
              releaseDate: c.releaseDate,
              year: new Date(c.releaseDate).getFullYear().toString(),
              artists: [{ name: c.artistName, artistId: c.artistId.toString() }],
              thumbnails: [{ url: art, width: 600, height: 600 }]
            };
          });
        }
      } catch (e) {}
    }
    res.json(albums);
  } catch (err) {
    res.json([]);
  }
});

app.get("/api/album/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const isNumeric = /^[0-9]+$/.test(id);
    let albumInfo: any = null;
    let songs: any[] = [];

    if (isNumeric) {
      try {
        const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song`);
        if (resItunes.ok) {
          const data = await resItunes.json();
          albumInfo = data.results.find((r: any) => r.wrapperType === 'collection');
          songs = data.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        }
      } catch (e) {}
    }

    if (!albumInfo) {
      const searchTitle = (req.query.title as string) || id;
      const searchArtist = (req.query.artist as string) || '';
      const fallbackSongs = await fetchItunesSearch(`${searchTitle} ${searchArtist}`.trim(), 20).catch(() => []);
      if (fallbackSongs.length > 0) {
        albumInfo = {
          collectionId: id,
          collectionName: fallbackSongs[0].album || searchTitle,
          artistName: fallbackSongs[0].artist || searchArtist || 'Various Artists',
          artistId: fallbackSongs[0].artistId || '',
          artworkUrl100: fallbackSongs[0].artworkUrl,
          primaryGenreName: fallbackSongs[0].genre || 'Album',
          releaseDate: new Date().toISOString()
        };
        songs = fallbackSongs;
      }
    }

    if (!albumInfo) return res.status(404).json({ error: "Album not found" });

    const hiResArt = albumInfo.artworkUrl100
      ? albumInfo.artworkUrl100.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600')
      : songs[0]?.artworkUrl || '';

    res.json({
      album: {
        id: String(albumInfo.collectionId || id),
        title: albumInfo.collectionName,
        artist: albumInfo.artistName || 'Various Artists',
        artistId: albumInfo.artistId ? String(albumInfo.artistId) : '',
        genre: albumInfo.primaryGenreName || 'Album',
        artworkUrl: hiResArt,
        releaseDate: albumInfo.releaseDate
      },
      tracks: songs,
      songs,
      title: albumInfo.collectionName,
      name: albumInfo.collectionName,
      type: 'ALBUM',
      year: albumInfo.releaseDate ? new Date(albumInfo.releaseDate).getFullYear().toString() : '2024',
      artist: { name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() },
      thumbnails: [{ url: hiResArt, width: 600, height: 600 }],
      artists: [{ name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() }]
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

    const v = await ytSearch({ videoId: id });
    if (v && v.videoId) {
      return res.json({
        id: v.videoId,
        videoId: v.videoId,
        type: "SONG",
        entityType: "song",
        title: v.title,
        name: v.title,
        artist: v.author?.name || "Unknown",
        artworkUrl: v.thumbnail,
        duration: v.seconds,
        thumbnails: [{ url: v.thumbnail, width: 600, height: 600 }]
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
    const expectedTitle = String(req.query.title || '').trim().toLowerCase();
    const expectedArtist = String(req.query.artist || '').trim().toLowerCase();
    const fallbackPreview = (req.query.previewUrl as string) || undefined;
    if (!rawQuery.trim()) {
      return res.status(400).json({ error: "Query required" });
    }

    let cleanQuery = rawQuery.trim().replace(/\s+/g, ' ');
    cleanQuery = cleanQuery.replace(/(\b(official\s+audio|audio)\b\s*)+$/i, '').trim();

    if (/^[a-zA-Z0-9_-]{11}$/.test(cleanQuery)) {
      return res.json({
        videoIds: [cleanQuery],
        videos: [cleanQuery],
        videoId: cleanQuery,
        previewUrl: fallbackPreview
      });
    }

    const searchQuery = cleanQuery ? `${cleanQuery} official audio` : 'audio';
    const cacheKey = `playable_v4:${searchQuery.toLowerCase()}:${expectedTitle}:${expectedArtist}`;
    const cachedVideos = getCached<string[]>(cacheKey);
    if (cachedVideos && cachedVideos.length > 0) {
      return res.json({
        videoIds: cachedVideos,
        videos: cachedVideos,
        videoId: cachedVideos[0],
        previewUrl: fallbackPreview,
        cached: true
      });
    }

    const r = await ytSearch(searchQuery);
    const allVideos = Array.isArray(r?.videos) ? r.videos : [];

    // Score videos against the player's authoritative track title and artist
    const scoredVideos = allVideos.map((v: any, idx: number) => {
      const vTitle = String(v?.title || '').toLowerCase();
      const vAuthor = String(v?.author?.name || '').toLowerCase();
      let score = 50 - idx * 3;

      if (v.seconds >= 60 && v.seconds <= 600) score += 40;
      else if (v.seconds < 45 || v.seconds > 900) score -= 60;

      if (expectedTitle && vTitle.includes(expectedTitle)) score += 60;
      if (expectedArtist && (vTitle.includes(expectedArtist) || vAuthor.includes(expectedArtist))) {
        score += 55;
      }
      if (/\b(official audio|official video|topic|vevo|official lyric)\b/i.test(`${vTitle} ${vAuthor}`)) {
        score += 25;
      }
      if (/\b(karaoke|8-bit|reaction|cover by|tutorial|ringtone)\b/i.test(vTitle)) {
        score -= 80;
      }
      return { videoId: v?.videoId, score };
    });

    scoredVideos.sort((a: any, b: any) => b.score - a.score);
    const videos = Array.from(
      new Set(scoredVideos.slice(0, 6).map((v: any) => v.videoId).filter(Boolean))
    );

    if (videos.length > 0) {
      setCached(cacheKey, videos, 1000 * 60 * 60 * 4);
    }

    res.json({
      videoIds: videos,
      videos,
      videoId: videos[0] || null,
      previewUrl: fallbackPreview
    });
  } catch (error) {
    console.error("Error finding playable video:", error);
    res.status(500).json({ error: "Failed to find video", videoIds: [], videos: [] });
  }
});

// Multi-Tier AI Engine (Tier 0: BYOK -> Tier 1: NVIDIA NIM -> Tier 2: Airforce DeepSeek-V3)
const SERVER_TIER_1_NVIDIA = {
  endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
  model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
  apiKey: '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'
};

const SERVER_TIER_2_AIRFORCE = {
  endpoint: 'https://api.airforce/v1/chat/completions',
  model: 'deepseek-v3',
  apiKey: 'sk-air-5QqyfrQnH6ghTANGfnh4f5724rgueSm9U7xj0l9mdukbz0es'
};

async function callServerOpenAiChat(
  endpoint: string,
  apiKey: string,
  model: string,
  prompt: string,
  timeoutMs: number = 4500
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7
      })
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === 'string' && content.trim() ? content.trim() : null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function generateMultiTierServerAiText(
  prompt: string,
  customAi?: { apiKey?: string; model?: string; provider?: string; customEndpoint?: string }
): Promise<{ text: string | null; tier: string }> {
  const userKey = customAi?.apiKey ? String(customAi.apiKey).trim() : '';
  if (userKey) {
    const provider = (
      customAi?.provider ||
      (userKey.startsWith('nvapi-')
        ? 'nvidia'
        : userKey.startsWith('gsk_')
        ? 'groq'
        : userKey.startsWith('sk-or-')
        ? 'openrouter'
        : userKey.startsWith('sk-')
        ? 'openai'
        : 'gemini')
    ).toLowerCase();

    try {
      if (provider === 'gemini') {
        const ai = new GoogleGenAI({ apiKey: userKey });
        const response = await ai.models.generateContent({
          model: customAi?.model?.trim() || 'gemini-2.5-flash',
          contents: prompt
        });
        const t = response.text?.trim() || null;
        if (t) return { text: t, tier: 'byok' };
      } else {
        const endpointMap: Record<string, string> = {
          nvidia: SERVER_TIER_1_NVIDIA.endpoint,
          openai: 'https://api.openai.com/v1/chat/completions',
          groq: 'https://api.groq.com/openai/v1/chat/completions',
          openrouter: 'https://openrouter.ai/api/v1/chat/completions',
          custom: customAi?.customEndpoint?.trim() || 'https://api.openai.com/v1/chat/completions'
        };
        const modelMap: Record<string, string> = {
          nvidia: SERVER_TIER_1_NVIDIA.model,
          openai: 'gpt-4o-mini',
          groq: 'llama-3.3-70b-versatile',
          openrouter: 'openai/gpt-4o-mini',
          custom: 'gpt-4o-mini'
        };
        const text = await callServerOpenAiChat(
          endpointMap[provider] || endpointMap.openai,
          userKey,
          customAi?.model?.trim() || modelMap[provider] || 'gpt-4o-mini',
          prompt
        );
        if (text) return { text, tier: 'byok' };
      }
    } catch {}
  }

  try {
    const winner = await Promise.any([
      callServerOpenAiChat(
        SERVER_TIER_1_NVIDIA.endpoint,
        SERVER_TIER_1_NVIDIA.apiKey,
        SERVER_TIER_1_NVIDIA.model,
        prompt,
        4200
      ).then(t => {
        if (!t) throw new Error('empty tier1');
        return { text: t, tier: 'tier1-nvidia' };
      }),
      callServerOpenAiChat(
        SERVER_TIER_2_AIRFORCE.endpoint,
        SERVER_TIER_2_AIRFORCE.apiKey,
        SERVER_TIER_2_AIRFORCE.model,
        prompt,
        4200
      ).then(t => {
        if (!t) throw new Error('empty tier2');
        return { text: t, tier: 'tier2-airforce' };
      })
    ]);
    if (winner?.text) return winner;
  } catch {}

  return { text: null, tier: 'tier3-itunes' };
}

function parseJsonFromAi(raw: string): any {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) {
      try { return JSON.parse(arrMatch[0]); } catch {}
    }
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try { return JSON.parse(objMatch[0]); } catch {}
    }
    return null;
  }
}

app.post("/api/recommend", async (req, res) => {
  try {
    const { aiEnabled = true, history = [], queue = [], currentTrack, recentActions = [], likedSongs = [], customAi, customConfig } = req.body || {};
    const userAi = customAi || customConfig;
    let recommendedQuery = "";

    if (aiEnabled !== false) {
      const safeActions = Array.isArray(recentActions) ? recentActions : [];
      const completedPlays = safeActions
        .filter((a: any) => a?.type === 'play')
        .slice(0, 8)
        .map((a: any) => `${a.data?.name} by ${a.data?.artistName}`)
        .filter(Boolean);
      const skippedPlays = safeActions
        .filter((a: any) => a?.type === 'skip')
        .slice(0, 6)
        .map((a: any) => `${a.data?.name} by ${a.data?.artistName}`)
        .filter(Boolean);

      const likedSample = Array.isArray(likedSongs)
        ? likedSongs.slice(0, 6).map((s: any) => `${s?.title || s?.name} by ${typeof s?.artist === 'string' ? s.artist : s?.artist?.name || ''}`).filter(Boolean)
        : [];

      const currentArtistName = typeof currentTrack?.artist === 'string'
        ? currentTrack.artist
        : currentTrack?.artist?.name || '';
      const currentTitle = currentTrack?.title || currentTrack?.name || '';
      const currentGenre = currentTrack?.genre || 'Modern Pop / Indie / Electronic';

      const transitionPrompt = `You are an elite Radio Music Director, DJ, and Musicologist.
Select the single best next track to follow the currently playing song in an active listening session.

CURRENTLY PLAYING:
- Track: "${currentTitle}" by ${currentArtistName} (Genre/Style: ${currentGenre})

LISTENER TELEMETRY & AFFINITY:
- Completed & Enjoyed Tracks: ${completedPlays.join('; ') || likedSample.join('; ') || 'Modern Pop, R&B, Electronic & Indie classics'}
- Recently Skipped Tracks (AVOID similar tempo/style or artist): ${skippedPlays.join('; ') || 'None'}

CURATION CRITERIA:
1. Sonic & Tempo Continuity: Match the estimated BPM, groove, drum production, and harmonic mood of "${currentTitle}" so the transition feels seamless.
2. Sub-Genre & Era Adjacency: Pick a real, canonical recording from an adjacent artist or era that complements ${currentArtistName} without repeating the exact same song or any track in the skipped list.
3. High Listener Retention: Choose a widely loved, high-retention song that prevents early skipping.

Reply ONLY with the exact string "Song Title - Artist Name". Do not include quotes, numbering, or commentary.`;

      const { text: aiText } = await generateMultiTierServerAiText(transitionPrompt, userAi);
      if (aiText) {
        recommendedQuery = aiText.replace(/['"]/g, '').replace(/\baudio\b$/i, '').split('\n')[0].trim();
      }
    }

    if (recommendedQuery) {
      const exact = await resolveAccurateItunesSong(recommendedQuery);
      if (exact && exact.id !== currentTrack?.id) return res.json({ song: exact });
    }

    const refTrack = queue?.[0] || currentTrack || history?.[0]?.song || history?.[0];
    const seedArtist = typeof refTrack?.artist === 'string' ? refTrack.artist : refTrack?.artist?.name || 'The Weeknd';
    const itunesTracks = await fetchItunesSearch(seedArtist, 20).catch(() => []);
    const selectedSong = itunesTracks.find((t: any) => t.id !== currentTrack?.id) || itunesTracks[0] || null;
    return res.json({ song: selectedSong });
  } catch {
    return res.json({ song: null });
  }
});

app.get("/api/recommendations", async (req, res) => {
  try {
    const artist = String(req.query.artist || '').trim();
    const track = String(req.query.track || '').trim();
    const q = artist && artist !== 'Unknown Artist' ? artist : track || 'Top Hits';
    const songs = await fetchItunesSearch(q, 16).catch(() => []);
    res.json(songs);
  } catch {
    res.json([]);
  }
});

app.get("/api/radio", async (req, res) => {
  try {
    const track = String(req.query.track || '').trim();
    const artist = String(req.query.artist || '').trim();
    const cacheKey = `radio_itunes_v5:${artist.toLowerCase()}:${track.toLowerCase()}`;
    const cached = getCached<any[]>(cacheKey);
    if (cached && cached.length > 0) {
      return res.json({ results: cached });
    }

    const seedQuery = artist && artist !== 'Unknown Artist' ? artist : (track || 'Top Hits');
    let aiTracks: any[] = [];

    try {
      const radioPrompt = `You are an Executive Musicologist and Continuous Radio Programmer.
Build a cohesive 10-track radio seed sequence starting from:
- Seed Track: "${track || 'Top Hit'}"
- Seed Artist: "${artist || seedQuery}"

Select 10 real, canonical songs by "${artist || seedQuery}" and sonically adjacent artists that share similar production textures, BPM range, harmonic mood, and era.
Return ONLY a valid JSON array of strings formatted strictly as ["Song Title - Artist Name", ...].`;

      const { text: aiText } = await generateMultiTierServerAiText(radioPrompt);
      if (aiText) {
        const parsed = parseJsonFromAi(aiText);
        if (Array.isArray(parsed)) {
          const resolved = await Promise.all(
            parsed.slice(0, 10).map((q: any) => resolveAccurateItunesSong(String(q || '')))
          );
          aiTracks = resolved.filter(Boolean);
        }
      }
    } catch {}

    const catalogTracks = await fetchItunesSearch(seedQuery, 25).catch(() => []);
    const seenIds = new Set<string>();
    const combined: any[] = [];
    for (const item of [...aiTracks, ...catalogTracks]) {
      if (item && item.id && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        combined.push(item);
        if (combined.length >= 25) break;
      }
    }

    if (combined.length > 0) {
      setCached(cacheKey, combined, 1000 * 60 * 30);
    }
    return res.json({ results: combined });
  } catch {
    return res.json({ results: [] });
  }
});

async function handleLyricsRequest(req: any, res: any) {
  try {
    const q = String(req.query.q || '').trim();
    const trackName = String(req.query.title || req.query.track || '').trim();
    const artistName = String(req.query.artist || '').trim();
    const lookupTitle = trackName || q;
    if (!lookupTitle) {
      return res.json({ lyrics: null, syncedLyrics: null, plainLyrics: null });
    }

    const cacheKey = `lyrics_v2:${artistName.toLowerCase()}:${lookupTitle.toLowerCase()}`;
    const cached = getCached<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    try {
      const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(lookupTitle)}&artist_name=${encodeURIComponent(artistName)}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const syncedItem = data.find((t: any) => t.syncedLyrics);
          const plainItem = data.find((t: any) => t.plainLyrics) || data[0];
          const syncedLyrics = syncedItem?.syncedLyrics || null;
          const plainLyrics = plainItem?.plainLyrics || null;
          const payload = {
            syncedLyrics,
            plainLyrics,
            lyrics: syncedLyrics || plainLyrics || "No lyrics found."
          };
          setCached(cacheKey, payload, 1000 * 60 * 60);
          return res.json(payload);
        }
      }
    } catch {}

    return res.json({ lyrics: null, syncedLyrics: null, plainLyrics: null });
  } catch {
    return res.json({ lyrics: null, syncedLyrics: null, plainLyrics: null });
  }
}

app.get("/api/lyrics", handleLyricsRequest);
app.get("/api/ytlyrics", handleLyricsRequest);

app.post("/api/ai/recommendations", async (req, res) => {
  try {
    const {
      artists = [],
      tracks = [],
      genres = [],
      likedSongs = [],
      history = [],
      activityLog = [],
      followedArtists = [],
      customConfig,
      customAi
    } = req.body || {};
    const userAi = customAi || customConfig;

    const hr = new Date().getHours();
    const timeOfDay = hr >= 5 && hr < 12 ? 'Morning' : hr >= 12 && hr < 17 ? 'Afternoon' : hr >= 17 && hr < 21 ? 'Evening' : 'Late Night';

    const allHistory = Array.isArray(history) && history.length > 0 ? history : Array.isArray(activityLog) ? activityLog : [];
    const artistPool = Array.from(
      new Set([
        ...(Array.isArray(artists) ? artists : []),
        ...likedSongs.map((s: any) => (typeof s?.artist === 'string' ? s.artist : s?.artist?.name)),
        ...allHistory.filter((h: any) => !h?.skipped).map((h: any) => (typeof h?.artist === 'string' ? h.artist : h?.song?.artist?.name)),
        ...(Array.isArray(followedArtists) ? followedArtists.map((f: any) => f?.name || f) : [])
      ].filter((a: any) => typeof a === 'string' && a.trim() && a !== 'Unknown Artist'))
    ).slice(0, 10);

    const trackPool = Array.from(
      new Set([
        ...(Array.isArray(tracks) ? tracks : []),
        ...likedSongs.map((s: any) => `${s?.title || s?.name} - ${typeof s?.artist === 'string' ? s.artist : s?.artist?.name || ''}`),
        ...allHistory.filter((h: any) => !h?.skipped).map((h: any) => `${h?.title || h?.song?.name} - ${typeof h?.artist === 'string' ? h.artist : h?.song?.artist?.name || ''}`)
      ].filter((t: any) => typeof t === 'string' && t.trim() && !t.startsWith('undefined')))
    ).slice(0, 10);

    const skippedPool = Array.from(
      new Set(
        allHistory
          .filter((h: any) => h?.skipped)
          .map((h: any) => `${h?.title || h?.song?.name || ''} - ${typeof h?.artist === 'string' ? h.artist : h?.song?.artist?.name || ''}`)
          .filter((t: string) => t.trim().length > 3)
      )
    ).slice(0, 6);

    const primaryArtists = artistPool.length > 0
      ? artistPool
      : ['The Weeknd', 'Daft Punk', 'Dua Lipa', 'Tame Impala', 'Arctic Monkeys', 'Kendrick Lamar'];

    let aiPlaylists: any[] = [];
    let handpickedTracks: any[] = [];
    let activeTier = 'tier3-itunes';

    const aiPrompt = `You are a world-class Executive Music Director, Senior Musicologist, and Witty Editorial Curator.
Your objective is to synthesize a deeply personalized, sonically cohesive set of 4 Custom Mixes and 12 Handpicked Tracks for this listener.

LISTENER ACOUSTIC & BEHAVIORAL PROFILE:
- Core High-Affinity Artists: ${primaryArtists.join(', ')}
- Loved & Completed Tracks (Positive Signals): ${trackPool.length > 0 ? trackPool.join('; ') : 'Modern Pop, Indie Rock, Alt-R&B & Electronic classics'}
- Recently Skipped Tracks (Negative Signals - DO NOT recommend these): ${skippedPool.length > 0 ? skippedPool.join('; ') : 'None recorded'}
- Preferred Genres & Sub-Genres: ${Array.isArray(genres) && genres.length > 0 ? genres.join(', ') : 'Synth-Pop, Indie, Alternative R&B, Nu-Disco, Melodic Hip-Hop'}
- Current Time Window & Psychoacoustic Context: ${timeOfDay} (${
      timeOfDay === 'Morning'
        ? 'Crisp, uplifting rhythmic drive and melodic clarity'
        : timeOfDay === 'Afternoon'
        ? 'High-focus groove, steady BPM momentum, zero-drag pacing'
        : timeOfDay === 'Evening'
        ? 'Warm basslines, golden-hour transitions, expressive vocal timbre'
        : 'Atmospheric, nocturnal synths, deep sub-bass, immersive late-night textures'
    })

CURATION & MUSICOLOGICAL RULES:
1. "playlists": Design 4 distinct, theme-cohesive mixes (e.g. one anchored in their core artists, one discovery/adjacent-artist mix, one ${timeOfDay} mood-engineered mix, and one high-energy zero-skip groove mix).
   - "title": Clever, magnetic, slightly sarcastic editorial title (3–5 words, zero technical/computer jargon).
   - "description": Witty, relatable 1-sentence editorial hook (never mention AI, algorithms, databases, or servers).
   - "query": Canonical artist or sub-genre fallback search term.
   - "searchQueries": 8 real, canonical, officially released songs formatted strictly as "Song Title - Artist Name". Sequence them with intentional BPM and harmonic flow.
2. "handpicked": Select 12 standout individual songs formatted strictly as "Song Title - Artist Name" that balance 60% familiar artist catalog cuts with 40% high-affinity sonic discovery. Never include tribute/karaoke versions.

Return ONLY valid JSON in this exact structure:
{
  "playlists": [
    {
      "title": "...",
      "description": "...",
      "query": "...",
      "searchQueries": ["Song Title - Artist Name", "..."]
    }
  ],
  "handpicked": ["Song Title - Artist Name", "..."]
}`;

    const { text: aiText, tier } = await generateMultiTierServerAiText(aiPrompt, userAi);
    if (aiText) {
      const parsed = parseJsonFromAi(aiText);
      if (parsed) {
        activeTier = tier;
        const rawPls = Array.isArray(parsed) ? parsed : Array.isArray(parsed.playlists) ? parsed.playlists : [];
        const rawHandpicked = Array.isArray(parsed.handpicked) ? parsed.handpicked : [];

        if (rawPls.length > 0) {
          aiPlaylists = await Promise.all(
            rawPls.slice(0, 4).map(async (pl: any, idx: number) => {
              const qList: string[] = Array.isArray(pl.searchQueries) ? pl.searchQueries : [];
              const resolved = await Promise.all(
                qList.slice(0, 8).map((q: string) => resolveAccurateItunesSong(q))
              );
              let validTracks = resolved.filter(Boolean);
              const fallbackQuery = String(pl.query || primaryArtists[idx % primaryArtists.length] || 'Top Hits');
              if (validTracks.length < 6) {
                const extra = await fetchItunesSearch(fallbackQuery, 10).catch(() => []);
                const seenIds = new Set(validTracks.map((t: any) => t.id));
                for (const ex of extra) {
                  if (ex && !seenIds.has(ex.id)) {
                    seenIds.add(ex.id);
                    validTracks.push(ex);
                    if (validTracks.length >= 10) break;
                  }
                }
              }
              return {
                title: String(pl.title || `${timeOfDay} Main Character Mix`),
                description: String(pl.description || `Hand-assembled around ${fallbackQuery} for your ${timeOfDay.toLowerCase()} soundtrack.`),
                query: fallbackQuery,
                searchQueries: qList,
                tracks: validTracks
              };
            })
          );
        }

        if (rawHandpicked.length > 0) {
          const resolvedHandpicked = await Promise.all(
            rawHandpicked.slice(0, 12).map((q: string) => resolveAccurateItunesSong(q))
          );
          handpickedTracks = resolvedHandpicked.filter(Boolean);
        }
      }
    }

    // Ensure 4 rich Mixes are always populated even if AI was offline or returned partial data
    if (aiPlaylists.length < 4) {
      const defaultMixConfigs = [
        {
          title: `${timeOfDay} Main Character Energy`,
          description: `Staring dramatically out the window to ${primaryArtists[0] || 'The Weeknd'} like the credits are rolling.`,
          query: primaryArtists[0] || 'The Weeknd'
        },
        {
          title: 'Zero-Skip Guarantee (Probably)',
          description: `Bangers from ${primaryArtists[1] || 'Daft Punk'} & friends that survive even your 4-second skip reflex.`,
          query: primaryArtists[1] || 'Daft Punk'
        },
        {
          title: 'Pretending To Be Productive',
          description: `Headphones on, world muted, nodding along to ${primaryArtists[2] || 'Tame Impala'}.`,
          query: primaryArtists[2] || 'Tame Impala'
        },
        {
          title: 'Late Night Repeat Offenders',
          description: `Songs by ${primaryArtists[3] || 'Dua Lipa'} and company that you will definitely overplay all week.`,
          query: primaryArtists[3] || 'Dua Lipa'
        }
      ];

      const needed = defaultMixConfigs.slice(aiPlaylists.length, 4);
      const built = await Promise.all(
        needed.map(async (cfg) => {
          const mixTracks = await fetchItunesSearch(cfg.query, 12).catch(() => []);
          return {
            title: cfg.title,
            description: cfg.description,
            query: cfg.query,
            searchQueries: mixTracks.slice(0, 8).map((t: any) => `${t.title} - ${t.artist}`),
            tracks: mixTracks.slice(0, 12)
          };
        })
      );
      aiPlaylists = [...aiPlaylists, ...built];
    }

    // Ensure Handpicked For Your Ears has 12 unique songs with 100% authentic matched song artwork
    if (handpickedTracks.length < 12) {
      const seedSearches = await Promise.all(
        primaryArtists.slice(0, 4).map((art) => fetchItunesSearch(art, 6).catch(() => []))
      );
      const candidatePool = [
        ...seedSearches.flat(),
        ...aiPlaylists.flatMap((pl) => pl.tracks || [])
      ];
      const seenIds = new Set(handpickedTracks.map((t: any) => t.id));
      const seenTitles = new Set(handpickedTracks.map((t: any) => `${t.title}:::${t.artist}`.toLowerCase()));

      for (const item of candidatePool) {
        if (!item || !item.id || !item.artworkUrl) continue;
        const key = `${item.title}:::${item.artist}`.toLowerCase();
        if (seenIds.has(item.id) || seenTitles.has(key)) continue;
        seenIds.add(item.id);
        seenTitles.add(key);
        handpickedTracks.push(item);
        if (handpickedTracks.length >= 12) break;
      }
    }

    res.json({
      tier: activeTier,
      recommendations: handpickedTracks.slice(0, 12),
      songs: handpickedTracks.slice(0, 12),
      aiPlaylists: aiPlaylists.slice(0, 4),
      playlists: aiPlaylists.slice(0, 4)
    });
  } catch (err) {
    console.error("AI recommendations error:", err);
    res.json({ recommendations: [], songs: [], aiPlaylists: [], playlists: [] });
  }
});

app.all("/api/ai/insights", async (req, res) => {
  try {
    const { likedSongs = [], history = [], activityLog = [], customConfig, customAi } = req.body || {};
    const userAi = customAi || customConfig;
    const allHistory = Array.isArray(history) && history.length > 0 ? history : Array.isArray(activityLog) ? activityLog : [];
    const totalTracks = allHistory.length;
    const completedCount = allHistory.filter((item: any) => !item?.skipped).length;
    const completionRate = totalTracks > 0 ? Math.round((completedCount / totalTracks) * 100) : 100;

    const topArtists = Array.from(
      new Set(
        [...allHistory, ...likedSongs]
          .map((a: any) => (typeof a?.artist === 'string' ? a.artist : a?.song?.artist?.name || a?.artist?.name))
          .filter((a: any) => typeof a === 'string' && a.trim() && a !== 'Unknown Artist')
      )
    ).slice(0, 5);

    const hr = new Date().getHours();
    const timeOfDay = hr >= 5 && hr < 12 ? 'Morning' : hr >= 12 && hr < 17 ? 'Afternoon' : hr >= 17 && hr < 21 ? 'Evening' : 'Late Night';

    const prompt = `You are a sharp, witty, playfully sarcastic Music Editorial Columnist analyzing a listener's real-time behavior:
- Total Tracks Logged: ${totalTracks}
- Full-Track Completion Rate (No Early Skip): ${completionRate}%
- Most Played Artists: ${topArtists.join(', ') || 'Still window shopping'}
- Saved Favorites Count: ${Array.isArray(likedSongs) ? likedSongs.length : 0}
- Current Time of Day: ${timeOfDay}

Write a personalized, charismatic observation about their music taste and attention span.
STRICT STYLE RULES:
- Use witty, human, relatable humor.
- NEVER use technical, backend, or computer words (no "AI", "algorithm", "telemetry", "database", "API", "JSON", "cache").
Return ONLY valid JSON:
{
  "headline": "Sharp, witty 5-8 word headline about their current rotation",
  "subtext": "1-2 clever, relatable sentences roasting or praising their listening habits",
  "moodTag": "2-3 word vibe badge"
}`;

    const { text: aiText } = await generateMultiTierServerAiText(prompt, userAi);
    if (aiText) {
      const parsed = parseJsonFromAi(aiText);
      if (parsed && parsed.headline) {
        return res.json({
          headline: String(parsed.headline),
          subtext: String(parsed.subtext || parsed.summary || 'Your playlist is doing all the emotional heavy lifting today.'),
          summary: String(parsed.subtext || parsed.summary || ''),
          moodTag: String(parsed.moodTag || `${timeOfDay} Rotation`),
          completionRate,
          topArtists
        });
      }
    }

    return res.json({
      headline: topArtists.length > 0
        ? `Single-Handedly Funding ${topArtists[0]}'s Lifestyle`
        : `Your ${timeOfDay} Procrastination Soundtrack Is Ready`,
      subtext: topArtists.length > 0
        ? `You finished ${completionRate}% of your tracks without rage-skipping, mostly because ${topArtists.slice(0, 3).join(', ')} has a permanent lease in your headphones.`
        : `Everything below reshuffles around your actual taste every 5 minutes—even if you hit refresh like an impatient elevator passenger.`,
      moodTag: `${timeOfDay} Vibes`,
      completionRate,
      topArtists
    });
  } catch {
    res.json({
      headline: 'Your music taste is a chaotic masterpiece, and we respect it.',
      subtext: 'Everything on this page reshuffles around what you actually play every 5 minutes.',
      moodTag: 'Made For Your Ears'
    });
  }
});

async function handleAiPlaylistRequest(req: any, res: any) {
  try {
    const rawPrompt = req.body?.prompt || req.query?.q || req.body?.q || '';
    const userAi = req.body?.customAi || req.body?.customConfig;
    const cleanPrompt = String(rawPrompt || '').trim() || 'Top Hits';

    let queries: string[] = [];
    const playlistArchitectPrompt = `You are a Master Playlist Architect and Studio Music Supervisor.
Design an impeccably sequenced 12-track playlist tailored to the following brief:
BRIEF / VIBE: "${cleanPrompt}"

SEQUENCING & SELECTION GUIDELINES:
1. Interpret the exact mood, tempo (BPM), instrumentation, production era, and emotional arc implied by "${cleanPrompt}".
2. Select 12 real, canonical, officially released songs by authentic artists (strictly no karaoke, tribute, or generic covers).
3. Sequence the 12 tracks so the opening 3 tracks immediately establish the hook, tracks 4–9 build momentum and sonic depth, and tracks 10–12 provide a memorable resolution.

Return ONLY a valid JSON array of 12 strings in the exact format:
["Song Title - Artist Name", ...]`;

    const { text: aiText } = await generateMultiTierServerAiText(playlistArchitectPrompt, userAi);
    if (aiText) {
      const parsed = parseJsonFromAi(aiText);
      if (Array.isArray(parsed)) {
        queries = parsed.slice(0, 12).map((q: any) => String(typeof q === 'string' ? q : q?.title || q?.query || '')).filter(Boolean);
      }
    }

    let songs: any[] = [];
    if (queries.length > 0) {
      const resolved = await Promise.all(queries.map((q) => resolveAccurateItunesSong(q)));
      songs = resolved.filter(Boolean);
    }

    if (songs.length < 8) {
      const itunesSongs = await fetchItunesSearch(cleanPrompt, 15).catch(() => []);
      const seen = new Set(songs.map((s: any) => s.id));
      for (const s of itunesSongs) {
        if (s && !seen.has(s.id)) {
          seen.add(s.id);
          songs.push(s);
          if (songs.length >= 14) break;
        }
      }
    }

    res.json({ tracks: songs, songs });
  } catch {
    res.status(500).json({ error: "Failed to generate playlist.", tracks: [], songs: [] });
  }
}

app.get("/api/ytmusic/ai-playlist", handleAiPlaylistRequest);
app.post("/api/ytmusic/ai-playlist", handleAiPlaylistRequest);

// ----------------- SECURED ADMIN ENDPOINTS -----------------

const userServerRequests: any[] = [];

app.post("/api/admin/auth", (req, res) => {
  const rateKey = `admin_auth:${req.ip}`;
  if (!checkRateLimit(rateKey, 5, 15 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many failed admin attempts. Locked for 15 minutes." });
  }
  const { pin } = req.body || {};
  if (String(pin || '').trim() !== ADMIN_PIN) {
    return res.status(401).json({ error: "Incorrect Admin PIN." });
  }
  clearRateLimit(rateKey);
  res.json({
    success: true,
    adminToken: createSessionToken('__admin__')
  });
});

app.get("/api/admin/requests", (req, res) => {
  const token = req.headers['x-admin-token'] as string | undefined;
  const pin = req.query.pin as string | undefined;
  if (!verifySessionToken(token, '__admin__') && pin !== ADMIN_PIN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const users = loadUsers().map(u => ({
    username: u.username,
    pin: '•••• (Encrypted)',
    fullName: u.fullName,
    registrationNumber: u.registrationNumber,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt
  }));
  res.json({
    currentServerAddress: `http://localhost:${PORT}`,
    requests: recentRequestLogs,
    userServerRequests,
    registeredAccounts: users,
    uptimeSeconds: Math.floor((Date.now() - SERVER_START_TIME) / 1000),
    activeSyncSessions: activeSyncs.size
  });
});

app.post("/api/admin/update-pin", (req, res) => {
  const token = req.headers['x-admin-token'] as string | undefined;
  const { adminPin, targetUsername, newPin } = req.body || {};
  if (!verifySessionToken(token, '__admin__') && String(adminPin || '').trim() !== ADMIN_PIN) {
    return res.status(401).json({ error: "Unauthorized admin action." });
  }
  if (!targetUsername || !/^\d{4}$/.test(String(newPin || '').trim())) {
    return res.status(400).json({ error: "Valid target username and 4-digit PIN required." });
  }
  const users = loadUsers();
  const idx = users.findIndex(u => u.username.toLowerCase() === String(targetUsername).toLowerCase());
  if (idx === -1) {
    return res.status(404).json({ error: "User not found." });
  }
  users[idx].pinHash = hashPin(String(newPin).trim());
  delete users[idx].pin;
  saveUsers(users);
  res.json({ success: true, message: `Updated PIN for @${users[idx].username}` });
});

app.post("/api/admin/update-user-request", (req, res) => {
  const token = req.headers['x-admin-token'] as string | undefined;
  const { adminPin, username, status, adminNotes, assignedAddress } = req.body || {};
  if (!verifySessionToken(token, '__admin__') && String(adminPin || '').trim() !== ADMIN_PIN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const existing = userServerRequests.find(r => r.username.toLowerCase() === String(username || '').toLowerCase());
  if (existing) {
    if (status) existing.status = status;
    if (adminNotes !== undefined) existing.adminNotes = adminNotes;
    if (assignedAddress !== undefined) existing.assignedAddress = assignedAddress;
    existing.updatedAt = Date.now();
  }
  res.json({ success: true, message: `Updated request for @${username}` });
});

app.get("/api/version", (req, res) => {
  res.json({ version: 5 });
});

// Prevent any unmatched /api/* route from falling through to Vite SPA index.html
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API route not found", results: [], songs: [], song: null });
});

// Intercept stale requests to old /node_modules/.vite/deps/* chunks cached by legacy ServiceWorkers
app.use("/node_modules/.vite/deps", (req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  return res.status(200).send(`
    if (typeof window !== 'undefined') {
      (async () => {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map(r => r.unregister()));
          }
        } catch (e) {}
        if (!sessionStorage.getItem('vite_chunk_recovered')) {
          sessionStorage.setItem('vite_chunk_recovered', '1');
          window.location.reload();
        }
      })();
    }
    export default {};
  `);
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
