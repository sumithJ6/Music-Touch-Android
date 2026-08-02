const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf-8');

if (!code.includes("const [songsLimit, setSongsLimit] = useState(20);")) {
  code = code.replace(
    /const \[songSearchQuery, setSongSearchQuery\] = useState\(''\);/,
    "const [songSearchQuery, setSongSearchQuery] = useState('');\n  const [songsLimit, setSongsLimit] = useState(20);"
  );

  code = code.replace(
    /const \[albums, setAlbums\] = useState<any\[\]>\(\[\]\);/,
    "const [albums, setAlbums] = useState<any[]>([]);\n  const [albumsLimit, setAlbumsLimit] = useState(20);"
  );

  // songs filtering
  code = code.replace(
    /const filteredSongs = allSongs\.filter\(s =>\s*\(s\.title \|\| s\.name\)\?\.toLowerCase\(\)\.includes\(songSearchQuery\.toLowerCase\(\)\)\s*\);/,
    "let filteredSongs = allSongs.filter(s => (s.title || s.name)?.toLowerCase().includes(songSearchQuery.toLowerCase()));\n    const hasMoreSongs = filteredSongs.length > songsLimit;\n    filteredSongs = filteredSongs.slice(0, songsLimit);"
  );

  // albums filtering
  code = code.replace(
    /\{loadingAlbums \? \(/,
    "{(function() { const displayAlbums = albums.slice(0, albumsLimit); const hasMoreAlbums = albums.length > albumsLimit; return (<>\n            {loadingAlbums ? ("
  );

  code = code.replace(
    /albums\.map/g,
    "displayAlbums.map"
  );

  code = code.replace(
    /No albums found for this artist\.\s*<\/div>\s*\)\}/,
    "No albums found for this artist.\n              </div>\n            )}\n            {hasMoreAlbums && <button onClick={() => setAlbumsLimit(l => l + 20)} className=\"mt-4 w-full py-3 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] rounded-xl text-[var(--text-secondary)] font-bold text-sm transition\">Load More</button>}\n          </>);})()}"
  );

  // add button for songs
  code = code.replace(
    /No songs found matching "\{songSearchQuery\}"\s*<\/div>\s*\)\}/,
    "No songs found matching \"{songSearchQuery}\"\n              </div>\n            )}\n            {hasMoreSongs && <button onClick={() => setSongsLimit(l => l + 20)} className=\"mt-4 w-full py-3 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] rounded-xl text-[var(--text-secondary)] font-bold text-sm transition\">Load More</button>}"
  );

  fs.writeFileSync('src/components/ArtistView.tsx', code);
}
