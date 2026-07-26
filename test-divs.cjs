const fs = require('fs');
const content = fs.readFileSync('src/components/Player.tsx', 'utf8');
const lines = content.split('\n');

let openTags = 0;
for (let i = 488; i < lines.length; i++) {
  const line = lines[i];
  const openCount = (line.match(/<div/g) || []).length;
  const closeCount = (line.match(/<\/div>/g) || []).length;
  openTags += openCount - closeCount;
  if (line.includes("FULL SCREEN NOW PLAYING OVERLAY")) {
     console.log("Before overlay, open divs:", openTags);
  }
}
console.log("Final open divs:", openTags);
