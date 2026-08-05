const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');
code = code.replace(/downloadedSongs: YTSong\[\];\n\s*onDownload: \(track: YTSong\) => void;\n\s*/, '');
code = code.replace(/downloadedSongs,\n\s*onDownload,/g, '');
code = code.replace(/downloadedIds=\{downloadedSongs\.map\(s => s\.videoId\)\}\n\s*onDownload=\{onDownload\}/, '');
fs.writeFileSync('src/components/PlaylistsView.tsx', code);
