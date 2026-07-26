const fs = require('fs');
const content = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Note: simple brace counting without ignoring strings/comments can be flaky,
// but let's try it anyway.
let braceCount = 0;
let lastCount = 0;
const lines = content.split('\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // simple replace for string literals and comments
  let cleanLine = line.replace(/`.*?`/g, '').replace(/'.*?'/g, '').replace(/".*?"/g, '').replace(/\/\/.*/g, '');
  
  for (const char of cleanLine) {
    if (char === '{') braceCount++;
    if (char === '}') braceCount--;
  }
  if (braceCount !== lastCount) {
    // console.log(`Line ${i + 1}: ${braceCount}`);
    lastCount = braceCount;
  }
}
console.log("Final brace count:", braceCount);
