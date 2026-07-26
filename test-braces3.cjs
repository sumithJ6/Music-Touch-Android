const fs = require('fs');
const content = fs.readFileSync('src/components/Player.tsx', 'utf8');

let braceCount = 0;
const lines = content.split('\n');
for (let i = 450; i < lines.length; i++) {
  const line = lines[i];
  let cleanLine = line.replace(/`.*?`/g, '').replace(/'.*?'/g, '').replace(/".*?"/g, '').replace(/\/\/.*/g, '');
  for (const char of cleanLine) {
    if (char === '{') braceCount++;
    if (char === '}') braceCount--;
  }
  if (braceCount > 0) {
     console.log(`Line ${i + 1}: ${braceCount} -> ${line.trim()}`);
  }
}
