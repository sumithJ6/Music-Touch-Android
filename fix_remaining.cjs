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
      
      content = content.replace(/bg-emerald-600/g, 'bg-[var(--accent)]');
      content = content.replace(/hover:bg-blue-700/g, 'hover:bg-[var(--accent-hover)]');
      content = content.replace(/bg-gradient-to-r from-\[var\(--accent\)\] to-\[var\(--accent\)\] hover:from-\[var\(--accent\)\] hover:to-\[var\(--accent\)\]/g, 'bg-[var(--accent)] hover:bg-[var(--accent-hover)]');

      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Remaining fixed");
