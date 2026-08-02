const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf-8');

// The `filteredSongs` is in useMemo.
code = code.replace(
  /const filteredSongs = useMemo\(\(\) => \{[\s\S]*?\}, \[allSongs, songSearchQuery\]\);/,
  `const filteredSongsBase = useMemo(() => {
    return allSongs.filter(s => (s.title || s.name)?.toLowerCase().includes(songSearchQuery.toLowerCase()));
  }, [allSongs, songSearchQuery]);
  const hasMoreSongs = filteredSongsBase.length > songsLimit;
  const filteredSongs = filteredSongsBase.slice(0, songsLimit);`
);

fs.writeFileSync('src/components/ArtistView.tsx', code);
