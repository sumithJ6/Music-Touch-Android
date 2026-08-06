const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// replace local storage setters with privacy mode check
code = code.replace(/localStorage\.setItem\('music_queue', JSON\.stringify\(queue\)\);/g, "if (!privacyMode) localStorage.setItem('music_queue', JSON.stringify(queue));");
code = code.replace(/localStorage\.setItem\('music_history', JSON\.stringify\(history\)\);/g, "if (!privacyMode) localStorage.setItem('music_history', JSON.stringify(history));");
code = code.replace(/localStorage\.setItem\('music_playlists', JSON\.stringify\(playlists\)\);/g, "if (!privacyMode) localStorage.setItem('music_playlists', JSON.stringify(playlists));");

fs.writeFileSync('src/App.tsx', code);
console.log("App storage patched");
