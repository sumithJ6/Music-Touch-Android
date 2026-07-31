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
      
      // Replace typical AI colors
      content = content.replace(/blue-500/g, '[var(--accent)]');
      content = content.replace(/blue-400/g, '[var(--accent)]');
      content = content.replace(/blue-600/g, '[var(--accent)]');
      content = content.replace(/blue-300/g, '[var(--accent-hover)]');
      content = content.replace(/blue-100/g, 'white');
      content = content.replace(/blue-50/g, 'white');
      
      content = content.replace(/indigo-500/g, '[var(--accent)]');
      content = content.replace(/indigo-400/g, '[var(--accent)]');
      content = content.replace(/indigo-600/g, '[var(--accent)]');
      content = content.replace(/indigo-950/g, 'zinc-900');
      
      content = content.replace(/purple-500/g, '[var(--accent)]');
      content = content.replace(/emerald-500/g, '[var(--accent)]');
      content = content.replace(/emerald-400/g, '[var(--accent)]');
      content = content.replace(/amber-500/g, '[var(--accent)]');
      content = content.replace(/amber-400/g, '[var(--accent)]');
      content = content.replace(/cyan-400/g, '[var(--accent)]');
      content = content.replace(/cyan-500/g, '[var(--accent)]');

      content = content.replace(/bg-blue-\[var\(--accent\)\].*?\s/g, 'bg-[var(--accent)] '); // fix bad replacement if ran twice

      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Colors replaced");
