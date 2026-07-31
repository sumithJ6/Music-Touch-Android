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
      
      // If className contains bg-[var(--accent)], replace text-[var(--text-primary)] with text-[var(--text-on-accent)]
      content = content.replace(/className="[^"]*bg-\[var\(--accent\)[^"]*"/g, (match) => {
        return match.replace(/text-\[var\(--text-primary\)\]/g, 'text-[var(--text-on-accent)]');
      });

      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir('./src');
console.log("Text on accent fixed");
