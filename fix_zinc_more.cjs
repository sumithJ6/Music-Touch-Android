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
      
      content = content.replace(/zinc-600/g, '[var(--text-muted)]');
      content = content.replace(/text-zinc-100/g, 'text-[var(--text-primary)]');
      
      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Zinc more replaced");
