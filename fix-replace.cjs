const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/<PlaylistsView\\n/g, "<PlaylistsView\n");
code = code.replace(/<AlbumView\\n/g, "<AlbumView\n");
code = code.replace(/<ArtistView\\n/g, "<ArtistView\n");
code = code.replace(/<QueueList\\n/g, "<QueueList\n");
code = code.replace(/<TrackList\\n/g, "<TrackList\n");
code = code.replace(/onStartRadio={handleStartRadio}\\n/g, "onStartRadio={handleStartRadio}\n");
code = code.replace(/onMoreLikeThis={handleMoreLikeThis}"/g, 'onMoreLikeThis={handleMoreLikeThis}"');

fs.writeFileSync('src/App.tsx', code);
console.log("Fixed literals");
