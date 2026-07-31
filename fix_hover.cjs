const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf-8');
      
      content = content.replace(/hover:bg-\[var\(--accent\)\]/g, 'hover:bg-[var(--accent-hover)]');

      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Hover fixed");
