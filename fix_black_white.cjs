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
      
      content = content.replace(/bg-white text-black/g, 'bg-[var(--text-primary)] text-[var(--surface-base)]');
      content = content.replace(/text-black/g, 'text-[var(--surface-base)]');
      content = content.replace(/text-white/g, 'text-[var(--text-primary)]'); // just in case

      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Black white fixed");
