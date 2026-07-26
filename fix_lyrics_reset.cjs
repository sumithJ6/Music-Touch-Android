const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const regex = /let isMounted = true;\s*setLyricOffset\(0\); \/\/ Reset offset on track change/m;
const replacement = `let isMounted = true;
 setLyricOffset(0); // Reset offset on track change
 setSyncedLyrics(null);
 setPlainLyrics(null);
 setIsLyricsLoading(true);
`;

code = code.replace(regex, replacement);
fs.writeFileSync('src/components/Player.tsx', code);
