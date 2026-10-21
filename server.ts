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
  const artwork = track.artworkUrl100 || track.artworkUrl60 || '';
  return {
    type: 'SONG',
    videoId: track.trackId ? track.trackId.toString() : Math.random().toString(),
    name: track.trackName || track.collectionName || 'Unknown Title',
    artist: { name: track.artistName || 'Unknown Artist', artistId: track.artistId?.toString() },
    album: { name: track.collectionName || '', browseId: track.collectionId?.toString() || '' },
    duration: Math.floor((track.trackTimeMillis || 0) / 1000),
    thumbnails: [
      { url: artwork, width: 100, height: 100 },
      { url: artwork ? artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600') : '', width: 600, height: 600 }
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
  const data = req.body.data;
  if (!data) return res.status(400).json({ error: "No data provided" });
  // Strip any sensitive session/pin fields from synced profile
  const safeData = { ...data };
  if (safeData.userProfile) {
    const { pin, pinHash, ...restProfile } = safeData.userProfile;
    safeData.userProfile = restProfile;
  }
  let pin = "";
  for (let i = 0; i < 4; i++) {
    pin += crypto.randomInt(0, 10).toString();
  }
  activeSyncs.set(pin, safeData);
  setTimeout(() => {
    activeSyncs.delete(pin);
  }, 5 * 60 * 1000); // 5 minute expiry
  res.json({ pin });
});

app.post("/api/sync/fetch", (req, res) => {
  const pin = (req.body.pin || '').trim();
  if (!pin) return res.status(400).json({ error: "No PIN provided" });

  const rateKey = `sync:${req.ip}`;
  if (!checkRateLimit(rateKey, 5, 10 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many invalid PIN attempts. Please wait 10 minutes." });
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

app.post("/api/sync/deactivate", (req, res) => {
  const pin = (req.body.pin || '').trim();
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

    const cacheKey = `suggest:${q.toLowerCase()}`;
    const cached = getCached<string[]>(cacheKey);
    if (cached) return res.json(cached);

    const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=6`);
    if (itunesRes.ok) {
      const data = await itunesRes.json();
      const suggestions = Array.from(
        new Set<string>(
          (data.results || [])
            .map((r: any) => `${r.trackName} - ${r.artistName}`)
            .filter(Boolean)
        )
      ).slice(0, 6);
      setCached(cacheKey, suggestions, 1000 * 60 * 15);
      return res.json(suggestions);
    }
    return res.json([]);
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

app.get("/api/search", async (req, res) => {
  try {
    const query = req.query.q as string;
    if (!query || !query.trim()) return res.json([]);
    
    const cleanTerm = query.trim().toLowerCase();
    const cacheKey = `itunes_search_exclusive:${cleanTerm}`;
    const cachedResults = getCached<any[]>(cacheKey);
    if (cachedResults) {
      return res.json(cachedResults);
    }
    
    const encodedTerm = encodeURIComponent(query.trim());

    // 100% powered exclusively by iTunes Search API
    const [songsRes, albumsRes, artistsRes, videosRes] = await Promise.all([
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=song&limit=40`).catch(() => null),
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=album&limit=20`).catch(() => null),
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=musicArtist&limit=15`).catch(() => null),
      fetch(`https://itunes.apple.com/search?term=${encodedTerm}&entity=musicVideo&limit=25`).catch(() => null)
    ]);

    const [songsData, albumsData, artistsData, videosData] = await Promise.all([
      songsRes && songsRes.ok ? songsRes.json() : { results: [] },
      albumsRes && albumsRes.ok ? albumsRes.json() : { results: [] },
      artistsRes && artistsRes.ok ? artistsRes.json() : { results: [] },
      videosRes && videosRes.ok ? videosRes.json() : { results: [] }
    ]);

    // Format songs
    const songs = (songsData.results || []).map(formatItunesTrack);

    // Format albums
    const albums = (albumsData.results || []).map((a: any) => {
      const artwork = a.artworkUrl100 || '';
      return {
        type: 'ALBUM',
        albumId: a.collectionId ? a.collectionId.toString() : Math.random().toString(),
        name: a.collectionName || 'Unknown Album',
        artist: { name: a.artistName || 'Various Artists', artistId: a.artistId?.toString() },
        thumbnails: [
          { url: artwork, width: 100, height: 100 },
          { url: artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600'), width: 600, height: 600 }
        ]
      };
    });

    // Build artist artwork lookup from songs & albums
    const artistArtworkMap = new Map<string, string>();
    for (const s of songs) {
      const artUrl = s.thumbnails?.[1]?.url || s.thumbnails?.[0]?.url;
      if (s.artist?.artistId && artUrl && !artistArtworkMap.has(s.artist.artistId)) {
        artistArtworkMap.set(s.artist.artistId, artUrl);
      }
      if (s.artist?.name && artUrl && !artistArtworkMap.has(s.artist.name.toLowerCase())) {
        artistArtworkMap.set(s.artist.name.toLowerCase(), artUrl);
      }
    }
    for (const a of albums) {
      const artUrl = a.thumbnails?.[1]?.url || a.thumbnails?.[0]?.url;
      if (a.artist?.artistId && artUrl && !artistArtworkMap.has(a.artist.artistId)) {
        artistArtworkMap.set(a.artist.artistId, artUrl);
      }
      if (a.artist?.name && artUrl && !artistArtworkMap.has(a.artist.name.toLowerCase())) {
        artistArtworkMap.set(a.artist.name.toLowerCase(), artUrl);
      }
    }

    // Format artists
    const artists = (artistsData.results || []).map((art: any) => {
      const artIdStr = art.artistId ? art.artistId.toString() : '';
      const artNameLower = (art.artistName || '').toLowerCase();
      const artwork = artistArtworkMap.get(artIdStr) || artistArtworkMap.get(artNameLower) || '';
      return {
        type: 'ARTIST',
        artistId: artIdStr || art.artistName,
        name: art.artistName,
        primaryGenreName: art.primaryGenreName,
        thumbnails: artwork ? [{ url: artwork, width: 600, height: 600 }] : []
      };
    });

    // Format music videos
    const videos = (videosData.results || []).map((v: any) => {
      const artwork = v.artworkUrl100 || v.artworkUrl60 || '';
      return {
        type: 'VIDEO',
        videoId: v.trackId ? v.trackId.toString() : Math.random().toString(),
        name: v.trackName || 'Music Video',
        artist: { name: v.artistName || 'Unknown Artist', artistId: v.artistId?.toString() },
        album: { name: v.collectionName || '', browseId: v.collectionId?.toString() || '' },
        duration: Math.floor((v.trackTimeMillis || 0) / 1000),
        thumbnails: [
          { url: artwork, width: 100, height: 100 },
          { url: artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600'), width: 600, height: 600 }
        ],
        previewUrl: v.previewUrl
      };
    });

    const combined = [...songs, ...videos, ...albums, ...artists];

    if (combined.length > 0) {
      setCached(cacheKey, combined, 1000 * 60 * 15); // 15 minutes cache
    }
    return res.json(combined);
  } catch (err) {
    console.error("iTunes search handler error:", err);
    return res.json([]);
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

// Helper to resolve an artist ID or name to canonical iTunes artistId + name
async function resolveArtistIdentity(rawId: string, queryName?: string): Promise<{ artistId: string; artistName: string; isNumeric: boolean }> {
  const decodedId = decodeURIComponent(rawId || '').trim();
  const decodedName = (queryName || '').trim();
  const isYoutubeChannelId = /^UC[a-zA-Z0-9_-]{20,}$/.test(decodedId);

  if (/^[0-9]+$/.test(decodedId)) {
    return { artistId: decodedId, artistName: decodedName || decodedId, isNumeric: true };
  }

  let candidateName = cleanArtistChannelName(decodedName || (!isYoutubeChannelId ? decodedId : '')).replace(/^@/, '').trim();

  // If only a legacy YouTube channel ID was passed without a name, look up the channel via ytSearch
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

  // Try matching the artist name on iTunes to get their canonical numeric artistId and properly cased name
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
          isNumeric: true
        };
      }
    }
  } catch {}

  return { artistId: candidateName, artistName: candidateName, isNumeric: false };
}

// Enhanced Artist Profile endpoint with Top Songs
app.get("/api/artist/:id", async (req, res) => {
  try {
    const rawId = req.params.id;
    const queryName = (req.query.name as string) || '';
    const resolved = await resolveArtistIdentity(rawId, queryName);

    let artistName = resolved.artistName;
    let resolvedArtistId = resolved.artistId;
    let topSongs: any[] = [];
    let thumbnailUrl = '';

    if (resolved.isNumeric) {
      try {
        const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${resolved.artistId}&entity=song&limit=25`);
        if (resItunes.ok) {
          const data = await resItunes.json();
          const artistObj = data.results?.find((r: any) => r.wrapperType === 'artist');
          if (artistObj?.artistName) {
            artistName = artistObj.artistName;
          }
          if (artistObj?.artistId) {
            resolvedArtistId = artistObj.artistId.toString();
          }
          topSongs = (data.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        }
      } catch (e) {
        console.warn("Numeric lookup failed, attempting search fallback", e);
      }
    }

    // Fallback using ytSearch if iTunes had no tracks for this artist
    if (topSongs.length === 0) {
      try {
        const searchName = artistName.replace(/[^a-zA-Z0-9 &'-]/g, ' ').trim() || rawId;
        const ytResults = await ytSearch(`${searchName} official songs`);
        const videos = ytResults.videos || [];
        const matchedChannel = (ytResults.channels || []).find(
          (c: any) => cleanArtistChannelName(c.name).toLowerCase() === searchName.toLowerCase()
        );
        if (matchedChannel?.image || matchedChannel?.thumbnail) {
          thumbnailUrl = matchedChannel.image || matchedChannel.thumbnail;
        }
        if (videos.length > 0) {
          topSongs = videos.slice(0, 25).map(v => ({
            type: 'SONG',
            videoId: v.videoId,
            name: v.title,
            artist: { name: artistName, artistId: resolvedArtistId },
            album: { name: v.title, browseId: '' },
            duration: v.seconds,
            thumbnails: [
              { url: v.thumbnail || v.image, width: 300, height: 300 },
              { url: v.image || v.thumbnail, width: 600, height: 600 }
            ]
          }));
        }
      } catch (e) {
        console.warn("Search fallback failed", e);
      }
    }

    if (!thumbnailUrl) {
      if (topSongs.length > 0 && topSongs[0].thumbnails?.[1]?.url) {
        thumbnailUrl = topSongs[0].thumbnails[1].url;
      } else if (topSongs.length > 0 && topSongs[0].thumbnails?.[0]?.url) {
        thumbnailUrl = topSongs[0].thumbnails[0].url;
      }
    }

    res.json({
      name: artistName,
      artistId: resolvedArtistId,
      thumbnails: thumbnailUrl ? [{ url: thumbnailUrl, width: 300, height: 300 }] : [],
      topSongs: topSongs
    });
  } catch (err) {
    console.error("Artist profile failed", err);
    res.json({ name: req.params.id, artistId: req.params.id, thumbnails: [], topSongs: [] });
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
      const searchName = resolved.artistName.replace(/[^a-zA-Z0-9 &'-]/g, ' ').trim() || rawId;
      const ytResults = await ytSearch(`${searchName} all songs`);
      songs = (ytResults.videos || []).slice(0, 50).map(v => ({
        type: 'SONG',
        videoId: v.videoId,
        name: v.title,
        artist: { name: resolved.artistName, artistId: resolved.artistId },
        album: { name: v.title, browseId: '' },
        duration: v.seconds,
        thumbnails: [
          { url: v.thumbnail || v.image, width: 300, height: 300 },
          { url: v.image || v.thumbnail, width: 600, height: 600 }
        ]
      }));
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
          albums = (data.results || []).filter((r: any) => r.wrapperType === 'collection').map((c: any) => ({
            albumId: c.collectionId.toString(),
            title: c.collectionName,
            type: 'ALBUM',
            year: new Date(c.releaseDate).getFullYear().toString(),
            artists: [{ name: c.artistName, artistId: c.artistId.toString() }],
            thumbnails: [{ url: c.artworkUrl100.replace('100x100bb', '300x300bb'), width: 300, height: 300 }]
          }));
        }
      } catch (e) {}
    }
    if (albums.length === 0) {
      const searchName = resolved.artistName.replace(/[^a-zA-Z0-9 &'-]/g, ' ').trim() || rawId;
      const ytResults = await ytSearch(`${searchName} full album`);
      albums = (ytResults.playlists || ytResults.lists || []).slice(0, 20).map((p: any) => ({
        albumId: p.listId || p.videoId || Math.random().toString(),
        title: p.title,
        type: 'ALBUM',
        year: '2024',
        artists: [{ name: resolved.artistName, artistId: resolved.artistId }],
        thumbnails: [{ url: p.thumbnail || p.image, width: 300, height: 300 }]
      }));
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
      try {
        const ytResults = await ytSearch(`${searchTitle} ${searchArtist} full album`);
        const videos = ytResults.videos || [];
        if (videos.length > 0) {
          albumInfo = {
            collectionName: searchTitle,
            artworkUrl100: videos[0].thumbnail,
            artistName: searchArtist || videos[0].author?.name || 'Various Artists',
            artistId: id
          };
          songs = videos.slice(0, 20).map(v => ({
            type: 'SONG',
            videoId: v.videoId,
            name: v.title,
            artist: { name: v.author?.name || searchArtist, artistId: id },
            album: { name: searchTitle, browseId: id },
            duration: v.seconds,
            thumbnails: [
              { url: v.thumbnail || v.image, width: 300, height: 300 },
              { url: v.image || v.thumbnail, width: 600, height: 600 }
            ]
          }));
        }
      } catch (e) {}
    }

    if (!albumInfo) return res.status(404).json({ error: "Album not found" });

    res.json({
      title: albumInfo.collectionName,
      name: albumInfo.collectionName,
      type: 'ALBUM',
      year: albumInfo.releaseDate ? new Date(albumInfo.releaseDate).getFullYear().toString() : '2024',
      artist: { name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() },
      thumbnails: [{ url: albumInfo.artworkUrl100 ? albumInfo.artworkUrl100.replace('100x100bb', '300x300bb') : '', width: 300, height: 300 }],
      artists: [{ name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() }],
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

// User-provided AI helper (strictly BYOK — no server-side AI keys used)
async function generateUserAiText(
  prompt: string,
  customAi?: { apiKey?: string; model?: string; provider?: string }
): Promise<string | null> {
  const userKey = customAi?.apiKey ? String(customAi.apiKey).trim() : '';
  if (!userKey) return null;

  const provider = (customAi?.provider || (userKey.startsWith('sk-or-') ? 'openrouter' : userKey.startsWith('sk-') ? 'openai' : 'gemini')).toLowerCase();

  try {
    if (provider === 'openai' || provider === 'openrouter') {
      const endpoint = provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';
      const model = customAi?.model?.trim() || (provider === 'openrouter' ? 'openai/gpt-4o-mini' : 'gpt-4o-mini');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userKey}`
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.choices?.[0]?.message?.content?.trim() || null;
    }

    const ai = new GoogleGenAI({ apiKey: userKey });
    const response = await ai.models.generateContent({
      model: customAi?.model?.trim() || 'gemini-3.8-flash',
      contents: prompt
    });
    return response.text?.trim() || null;
  } catch {
    return null;
  }
}

app.post("/api/recommend", async (req, res) => {
  try {
    const { aiEnabled, history, queue, currentTrack, recentActions, customAi, customConfig } = req.body || {};
    const userAi = customAi || customConfig;
    let recommendedQuery = "";

    if (aiEnabled && userAi?.apiKey) {
      const safeActions = Array.isArray(recentActions) ? recentActions : [];
      const context = safeActions.slice(0, 15).map((a: any) => {
        if (a?.type === 'play') return `Played: ${a.data?.name} by ${a.data?.artistName}`;
        if (a?.type === 'skip') return `Skipped: ${a.data?.name} by ${a.data?.artistName}`;
        if (a?.type === 'search') return `Searched: ${a.data}`;
        return null;
      }).filter(Boolean).join("\n");

      const currentArtistName = currentTrack?.artist
        ? (Array.isArray(currentTrack.artist) ? currentTrack.artist[0]?.name : currentTrack.artist.name)
        : '';

      const aiText = await generateUserAiText(
        `You are an expert music recommendation system. Based on the user's recent activity, recommend ONE single track that they would love right now.\nRecent Activity:\n${context || 'No recent activity.'}\nCurrently Playing: ${currentTrack ? `${currentTrack.name} by ${currentArtistName}` : 'None'}\nReply with ONLY the search query for the track in this format: "Artist Name - Track Name". Do not include any other text, reasoning, or quotes.`,
        userAi
      );
      if (aiText) {
        recommendedQuery = aiText.replace(/['"]/g, '').replace(/\baudio\b$/i, '').trim();
      }
    }

    // Standard iTunes catalog fallback
    if (!recommendedQuery) {
      let referenceTracks = queue && queue.length > 0 ? queue : (currentTrack ? [currentTrack] : []);
      if (referenceTracks.length === 0 && history && history.length > 0) {
        referenceTracks = [history[0].song || history[0]];
      }
      const recentArtist = referenceTracks?.[0]?.artist;
      const artistName = recentArtist ? (Array.isArray(recentArtist) ? recentArtist[0]?.name : recentArtist.name) : "Pop Hits";
      recommendedQuery = artistName || "Pop Hits";
    }

    let itunesTracks = await fetchItunesSearch(recommendedQuery).catch(() => []);
    if (itunesTracks.length === 0 && recommendedQuery !== "Pop Hits") {
      itunesTracks = await fetchItunesSearch("Pop Hits").catch(() => []);
    }

    let selectedSong = itunesTracks[0] || null;
    for (const t of itunesTracks) {
      const isRecent = Array.isArray(history) && history.slice(0, 20).some(
        (h: any) => h?.videoId === t.videoId || h?.song?.videoId === t.videoId || h?.song?.name === t.name
      );
      if (!isRecent && (!currentTrack || (currentTrack.videoId !== t.videoId && currentTrack.name !== t.name))) {
        selectedSong = t;
        break;
      }
    }

    return res.json({ song: selectedSong });
  } catch {
    return res.json({ song: null });
  }
});

app.get("/api/radio", async (req, res) => {
  try {
    const track = String(req.query.track || '').trim();
    const artist = String(req.query.artist || '').trim();
    const cacheKey = `radio_itunes_v3:${artist.toLowerCase()}:${track.toLowerCase()}`;
    const cached = getCached<any[]>(cacheKey);
    if (cached && cached.length > 0) {
      return res.json({ results: cached });
    }

    const seedQuery = artist && artist !== 'Unknown Artist' ? artist : (track || 'Top Hits');
    const resArtist = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(seedQuery)}&entity=song&limit=25`).catch(() => null);
    let rawArtistSongs: any[] = [];
    if (resArtist && resArtist.ok) {
      const data = await resArtist.json().catch(() => ({}));
      rawArtistSongs = Array.isArray(data.results) ? data.results : [];
    }

    const genre = rawArtistSongs[0]?.primaryGenreName || 'Pop';
    const resGenre = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(genre + ' hits')}&entity=song&limit=20`).catch(() => null);
    let rawGenreSongs: any[] = [];
    if (resGenre && resGenre.ok) {
      const data = await resGenre.json().catch(() => ({}));
      rawGenreSongs = Array.isArray(data.results) ? data.results : [];
    }

    const combinedRaw = [...rawArtistSongs, ...rawGenreSongs];
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    if (track) seenTitles.add(track.toLowerCase());

    const tracks: any[] = [];
    for (const item of combinedRaw) {
      if (!item || !item.trackId || !item.trackName) continue;
      const formatted = formatItunesTrack(item);
      const normTitle = formatted.name.toLowerCase();
      if (seenIds.has(formatted.videoId) || seenTitles.has(normTitle)) continue;
      seenIds.add(formatted.videoId);
      seenTitles.add(normTitle);
      tracks.push(formatted);
      if (tracks.length >= 25) break;
    }

    if (tracks.length > 0) {
      setCached(cacheKey, tracks, 1000 * 60 * 30); // 30 minutes cache
    }

    return res.json({ results: tracks });
  } catch {
    return res.json({ results: [] });
  }
});

app.get("/api/ytlyrics", async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const trackName = String(req.query.track || '').trim();
    const artistName = String(req.query.artist || '').trim();
    const cacheKey = `lyrics:${artistName.toLowerCase()}:${(trackName || q).toLowerCase()}`;
    const cached = getCached<string>(cacheKey);
    if (cached) {
      return res.json({ lyrics: cached });
    }

    try {
      const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(trackName || q)}&artist_name=${encodeURIComponent(artistName)}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const synced = data.find((t: any) => t.syncedLyrics);
          const foundLyrics = synced?.syncedLyrics || data[0]?.plainLyrics;
          if (foundLyrics) {
            setCached(cacheKey, foundLyrics, 1000 * 60 * 60);
            return res.json({ lyrics: foundLyrics });
          }
        }
      }
    } catch {}

    return res.json({ lyrics: "No lyrics found." });
  } catch {
    return res.json({ lyrics: "No lyrics found." });
  }
});

app.post("/api/ai/recommendations", async (req, res) => {
  try {
    const { activityLog = [], followedArtists = [], customConfig, customAi } = req.body || {};
    const userAi = customAi || customConfig;
    const recentTracks = Array.isArray(activityLog) ? activityLog.slice(0, 5).map((a: any) => a?.song?.name || '').filter(Boolean) : [];
    const artistSeed = recentTracks.length > 0
      ? (activityLog[0]?.song?.artist?.name || activityLog[0]?.song?.name || 'Popular')
      : (followedArtists[0]?.name || followedArtists[0] || 'Top Hits');

    if (userAi?.apiKey) {
      const aiText = await generateUserAiText(
        `Based on recent tracks [${recentTracks.join(', ')}] and artist "${artistSeed}", return ONLY a JSON array of 8 song queries in the format ["Song Name - Artist Name", ...]. No markdown.`,
        userAi
      );
      if (aiText) {
        try {
          const cleaned = aiText.replace(/```json/g, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(cleaned);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const resolved = await Promise.all(
              parsed.slice(0, 8).map(async (q: string) => {
                try {
                  const resItunes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=1`);
                  if (resItunes.ok) {
                    const data = await resItunes.json();
                    if (data.results?.[0]) return formatItunesTrack(data.results[0]);
                  }
                } catch {}
                return null;
              })
            );
            const validSongs = resolved.filter(Boolean);
            if (validSongs.length > 0) {
              return res.json({ songs: validSongs });
            }
          }
        } catch {}
      }
    }

    const cacheKey = `ai_rec_itunes:${String(artistSeed).toLowerCase()}`;
    const cached = getCached<any[]>(cacheKey);
    if (cached) {
      return res.json({ songs: cached });
    }

    const itunesSongs = await fetchItunesSearch(String(artistSeed)).catch(() => []);
    const songs = itunesSongs.slice(0, 8);

    if (songs.length > 0) {
      setCached(cacheKey, songs, 1000 * 60 * 15);
    }
    res.json({ songs });
  } catch {
    res.json({ songs: [] });
  }
});

app.post("/api/ytmusic/ai-playlist", async (req, res) => {
  try {
    const { prompt, customAi, customConfig } = req.body || {};
    const userAi = customAi || customConfig;
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: "Please enter a playlist vibe or description." });
    }

    let queries: string[] = [];
    if (userAi?.apiKey) {
      const aiText = await generateUserAiText(
        `Create a playlist of 12 songs matching this vibe/description: "${cleanPrompt}". Return ONLY a raw JSON array of strings in the format ["Song Name - Artist Name", ...]. No markdown.`,
        userAi
      );
      if (aiText) {
        try {
          const cleaned = aiText.replace(/```json/g, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(cleaned);
          if (Array.isArray(parsed)) queries = parsed.slice(0, 12);
        } catch {}
      }
    }

    let songs: any[] = [];
    if (queries.length > 0) {
      const results = await Promise.all(
        queries.map(async (q) => {
          try {
            const resItunes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=1`);
            if (resItunes.ok) {
              const data = await resItunes.json();
              if (data.results && data.results[0]) {
                return formatItunesTrack(data.results[0]);
              }
            }
          } catch {}
          return null;
        })
      );
      songs = results.filter(Boolean);
    }

    if (songs.length === 0) {
      const itunesSongs = await fetchItunesSearch(cleanPrompt).catch(() => []);
      songs = itunesSongs.slice(0, 15);
    }

    res.json({ songs });
  } catch {
    res.status(500).json({ error: "Failed to generate playlist." });
  }
});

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

// Ensure /sw.js is never cached by the browser HTTP cache
app.get("/sw.js", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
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
