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
      
      content = content.replace(/zinc-950/g, '[var(--surface-base)]');
      content = content.replace(/zinc-900/g, '[var(--surface-raised)]');
      content = content.replace(/zinc-800/g, '[var(--border-str)]');
      content = content.replace(/zinc-700/g, '[var(--border-subtle)]');
      content = content.replace(/zinc-400/g, '[var(--text-secondary)]');
      content = content.replace(/zinc-300/g, '[var(--text-primary)]');
      content = content.replace(/zinc-200/g, '[var(--text-primary)]');
      content = content.replace(/zinc-500/g, '[var(--text-muted)]');
      content = content.replace(/text-white/g, 'text-[var(--text-primary)]');

      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Zinc replaced");
