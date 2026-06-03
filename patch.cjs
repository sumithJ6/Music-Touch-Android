const fs = require('fs');
const file = 'node_modules/ytmusic-api/dist/index.js';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/traverseString\(item, "playlistItemData", "videoId"\)/g, 'traverseString(item, "playlistItemData", "videoId") || traverseString(item, "playNavigationEndpoint", "videoId")');
fs.writeFileSync(file, content);
console.log('Patched');
