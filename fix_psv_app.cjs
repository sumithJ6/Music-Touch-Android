const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Find the PrivateServerView block
const psvMatch = content.match(/<PrivateServerView[\s\S]*?\/>/);
if (psvMatch) {
  let block = psvMatch[0];
  // Remove all onSyncComplete lines from PrivateServerView
  block = block.replace(/onSyncComplete=\{handleSyncComplete\}\s*/g, '');
  content = content.replace(psvMatch[0], block);
  fs.writeFileSync('src/App.tsx', content);
}
