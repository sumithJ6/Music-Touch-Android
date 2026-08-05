const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf8');
code = code.replace(/downloadedIds: string\[\];\n\s*onDownload: \(track: YTSong\) => void;\n\s*/, '');
code = code.replace(/downloadedIds, onDownload,/g, '');
code = code.replace(/downloadedIds={downloadedIds}\n\s*onDownload={onDownload}/, '');
fs.writeFileSync('src/components/SearchView.tsx', code);
