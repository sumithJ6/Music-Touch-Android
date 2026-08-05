const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

// Replace yt-dlp URL with yt-dlp_linux URL
code = code.replace(/https:\/\/github\.com\/yt-dlp\/yt-dlp\/releases\/latest\/download\/yt-dlp/g, 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux');

fs.writeFileSync('server.ts', code);
