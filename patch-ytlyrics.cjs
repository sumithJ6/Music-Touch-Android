const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const targetStr = 'contents: `Return ONLY the lyrics for the song: "${q}". No intro, no outro, no additional text. Keep standard line breaks.`';
const newStr = 'contents: `Return ONLY the lyrics for the song: "${q}". Format the lyrics exactly as an LRC file with timestamps like [mm:ss.xx] for each line. No intro, no outro, no additional text.`';

code = code.replace(targetStr, newStr);

fs.writeFileSync('server.ts', code);
console.log("ytlyrics prompt updated");
