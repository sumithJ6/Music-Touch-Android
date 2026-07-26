const fs = require('fs');
const content = fs.readFileSync('src/components/Player.tsx', 'utf8');

let braceCount = 0;
let lineNum = 1;
for (const char of content) {
  if (char === '{') braceCount++;
  if (char === '}') braceCount--;
  if (char === '\n') {
    if (braceCount !== 0) {
       // console.log(`Line ${lineNum}: ${braceCount}`);
    }
    lineNum++;
  }
}
console.log("Final brace count:", braceCount);
