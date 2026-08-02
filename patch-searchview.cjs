const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf-8');

if (!code.includes("const [limit, setLimit] = useState(20);")) {
  code = code.replace(
    /const \[isInitialLoad, setIsInitialLoad\] = useState\(true\);/,
    "const [isInitialLoad, setIsInitialLoad] = useState(true);\n  const [limit, setLimit] = useState(20);"
  );
  
  // Reset limit when query or tab changes
  code = code.replace(
    /useEffect\(\(\) => \{\s*if \(hasSearched\)/,
    "useEffect(() => {\n    setLimit(20);\n    if (hasSearched)"
  );

  // In the render: Filter results by tab, then slice by limit
  // For songs/videos
  code = code.replace(
    /let songsAndVideos = results\.filter\(r => r\.type === 'SONG' \|\| r\.type === 'VIDEO'\);/g,
    "let songsAndVideos = results.filter(r => r.type === 'SONG' || r.type === 'VIDEO');\n    const hasMoreSongs = songsAndVideos.length > limit;\n    songsAndVideos = songsAndVideos.slice(0, limit);"
  );

  code = code.replace(
    /const songs = results\.filter\(r => r\.type === 'SONG'\);/g,
    "let songs = results.filter(r => r.type === 'SONG');\n    const hasMoreSongs = songs.length > limit;\n    songs = songs.slice(0, limit);"
  );
  
  code = code.replace(
    /const videos = results\.filter\(r => r\.type === 'VIDEO'\);/g,
    "let videos = results.filter(r => r.type === 'VIDEO');\n    const hasMoreSongs = videos.length > limit;\n    videos = videos.slice(0, limit);"
  );

  // For Artists
  code = code.replace(
    /const artists = results\.filter\(r => r\.type === 'ARTIST'\);/g,
    "let artists = results.filter(r => r.type === 'ARTIST');\n    const hasMoreArtists = artists.length > limit;\n    artists = artists.slice(0, limit);"
  );

  // For Albums
  code = code.replace(
    /const albums = results\.filter\(r => r\.type === 'ALBUM' \|\| r\.type === 'EP' \|\| r\.type === 'SINGLE'\);/g,
    "let albums = results.filter(r => r.type === 'ALBUM' || r.type === 'EP' || r.type === 'SINGLE');\n    const hasMoreAlbums = albums.length > limit;\n    albums = albums.slice(0, limit);"
  );

  // Load More button for sections:
  const loadMoreBtn = `\n              {hasMoreSongs && <button onClick={() => setLimit(l => l + 20)} className="mt-4 w-full py-3 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] rounded-xl text-[var(--text-secondary)] font-bold text-sm transition">Load More</button>}`;
  const loadMoreBtnArtists = `\n              {hasMoreArtists && <button onClick={() => setLimit(l => l + 20)} className="col-span-full mt-4 w-full py-3 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] rounded-xl text-[var(--text-secondary)] font-bold text-sm transition">Load More</button>}`;
  const loadMoreBtnAlbums = `\n              {hasMoreAlbums && <button onClick={() => setLimit(l => l + 20)} className="col-span-full mt-4 w-full py-3 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] rounded-xl text-[var(--text-secondary)] font-bold text-sm transition">Load More</button>}`;

  code = code.replace(
    /<\/TrackList>\s*<\/div>/g,
    "</TrackList>" + loadMoreBtn + "\n            </div>"
  );
  
  // For artists grid
  code = code.replace(
    /(<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">[\s\S]*?\}[\s\S]*?)<\/div>/,
    "$1" + loadMoreBtnArtists + "\n            </div>"
  );
  // For albums grid
  code = code.replace(
    /(<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">[\s\S]*?\}[\s\S]*?)<\/div>/,
    "$1" + loadMoreBtnAlbums + "\n            </div>"
  );

  fs.writeFileSync('src/components/SearchView.tsx', code);
}
