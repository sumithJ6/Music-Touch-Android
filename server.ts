import ytSearch from 'yt-search';
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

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
    artist: { name: entry['im:artist'].label, artistId: entry['im:artist'].attributes?.href?.split('id=')[1] },
    album: { name: entry['im:collection']?.['im:name']?.label || '', browseId: entry['im:collection']?.['im:id'] || '' },
    duration: 0,
    thumbnails: [
      { url: artworkUrl, width: 170, height: 170 },
      { url: artworkUrl.replace('170x170', '300x300'), width: 300, height: 300 }
    ]
  };
}

app.get("/api/search", async (req, res) => {
  try {
    const query = req.query.q as string;
    if (!query) return res.json([]);
    const results = await fetchItunesSearch(query);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Search failed" });
  }
});

app.get("/api/explore", async (req, res) => {
  try {
    const results = await fetchItunesTop();
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: "Explore failed" });
  }
});

app.get("/api/artist/:id/songs", async (req, res) => {
  try {
    const id = req.params.id;
    const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=50`);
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
    const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=album&limit=50`);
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

app.get("/api/artist/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}`);
    if (!resItunes.ok) throw new Error("Lookup failed");
    const data = await resItunes.json();
    const artistInfo = data.results[0];
    if (!artistInfo) return res.status(404).json({ error: "Artist not found" });
    
    res.json({
      name: artistInfo.artistName,
      artistId: artistInfo.artistId.toString(),
      thumbnails: [{ url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=300&auto=format&fit=crop', width: 300, height: 300 }] // iTunes doesn't return artist images
    });
  } catch (err) {
    res.status(500).json({ error: "Artist failed" });
  }
});

app.get("/api/album/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const resItunes = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song`);
    if (!resItunes.ok) throw new Error("Lookup failed");
    const data = await resItunes.json();
    
    const albumInfo = data.results.find((r: any) => r.wrapperType === 'collection');
    const songs = data.results.filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
    
    if (!albumInfo) return res.status(404).json({ error: "Album not found" });
    
    res.json({
      title: albumInfo.collectionName,
      type: 'ALBUM',
      thumbnails: [{ url: albumInfo.artworkUrl100.replace('100x100bb', '300x300bb'), width: 300, height: 300 }],
      artists: [{ name: albumInfo.artistName, artistId: albumInfo.artistId.toString() }],
      songs: songs
    });
  } catch (err) {
    res.status(500).json({ error: "Album failed" });
  }
});


app.get("/api/find-playable", async (req, res) => {
  try {
    const query = req.query.q as string;
    if (!query) {
      return res.status(400).json({ error: "Query required" });
    }
    const r = await ytSearch(query + ' audio');
    // return top 5 videos to try
    res.json({ videos: r.videos.slice(0, 5).map(v => v.videoId) });
  } catch (error) {
    console.error("Error finding playable video:", error);
    res.status(500).json({ error: "Failed to find video" });
  }
});
app.get("/api/ytlyrics", (req, res) => {
  res.json({ error: "Lyrics not supported" });
});

app.get("/api/version", (req, res) => {
  res.json({ version: 3 });
});

// Vite middleware for development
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
