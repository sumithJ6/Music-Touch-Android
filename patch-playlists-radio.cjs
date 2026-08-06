const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/<PlaylistsView/, "<PlaylistsView\\n               onStartRadio={handleStartRadio}\\n               onMoreLikeThis={handleMoreLikeThis}");
code = code.replace(/<AlbumView/, "<AlbumView\\n               onStartRadio={handleStartRadio}\\n               onMoreLikeThis={handleMoreLikeThis}");
code = code.replace(/<ArtistView/, "<ArtistView\\n               onStartRadio={handleStartRadio}\\n               onMoreLikeThis={handleMoreLikeThis}");

fs.writeFileSync('src/App.tsx', code);
console.log("App.tsx radio props patched");
