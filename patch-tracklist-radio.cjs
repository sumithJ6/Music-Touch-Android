const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/<TrackList/g, "<TrackList\\n               onStartRadio={handleStartRadio}\\n               onMoreLikeThis={handleMoreLikeThis}");

fs.writeFileSync('src/App.tsx', code);
console.log("App.tsx TrackList radio props patched");
