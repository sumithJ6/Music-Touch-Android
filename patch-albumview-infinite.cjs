const fs = require('fs');
let code = fs.readFileSync('src/components/AlbumView.tsx', 'utf-8');

// We just remove the limit completely because TrackList handles it for us inside AlbumView!
code = code.replace(
  /const \[limit, setLimit\] = useState\(20\);/g,
  ""
);

code = code.replace(
  /tracks=\{\(album\.songs \|\| \[\]\)\.slice\(0, limit\)\}/g,
  "tracks={album.songs || []}"
);

// We had this loadMoreBtn in AlbumView too:
code = code.replace(
  /\{\(album\.songs && album\.songs\.length > limit\) && \([\s\S]*?<\/button>\s*\)\}/g,
  ""
);

fs.writeFileSync('src/components/AlbumView.tsx', code);
