const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(searchParams.get("album") || null);`,
  `const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(searchParams.get("album") || null);\n  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string | null>(null);\n  const [selectedAlbumArtist, setSelectedAlbumArtist] = useState<string | null>(null);`
);

// We need to replace all `setSelectedAlbumId(id)` with `setSelectedAlbumId(id); setSelectedAlbumTitle(title); setSelectedAlbumArtist(artist);`
// But wait! SearchView, ExploreView, ArtistView might not have title and artist readily available.
// Actually, `onAlbumClick` in App.tsx:
// `onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}`

code = code.replace(
  /onAlbumClick=\{\(id\)[^>]*setViewMode\('album'\); \}\}/g,
  `onAlbumClick={(id, title, artist) => { setSelectedAlbumId(id); setSelectedAlbumTitle(title || null); setSelectedAlbumArtist(artist || null); setViewMode('album'); }}`
);

// Then pass them to AlbumView
code = code.replace(
  `<AlbumView\n            id={selectedAlbumId}`,
  `<AlbumView\n            id={selectedAlbumId}\n            title={selectedAlbumTitle}\n            artist={selectedAlbumArtist}`
);

fs.writeFileSync('src/App.tsx', code);
