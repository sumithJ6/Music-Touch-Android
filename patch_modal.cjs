const fs = require('fs');

let code = fs.readFileSync('src/components/OptionsScreenModal.tsx', 'utf8');

// Remove prop types
code = code.replace(/  downloadedIds\?\: string\[\]\;\n/g, '');
code = code.replace(/  onDownload\?\: \(track\: YTSong\) \=\> void\;\n/g, '');

// Remove destructuring
code = code.replace(/  downloadedIds \= \[\]\,\n/g, '');
code = code.replace(/  onDownload\,\n/g, '');

// Remove logic
code = code.replace(/  const isDownloaded \= downloadedIds\.includes\(track\.videoId\)\;\n/g, '');

// Remove Download button block
const dlButtonRegex = /          \{onDownload \&\& \([\s\S]*?<\/span>\n            <\/button>\n          \)\}\n/g;
code = code.replace(dlButtonRegex, '');

fs.writeFileSync('src/components/OptionsScreenModal.tsx', code);
