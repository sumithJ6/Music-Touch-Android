const fs = require('fs');
const path = 'src/components/Player.tsx';
let content = fs.readFileSync(path, 'utf8');

// Basic mobile Apple Music player look - hover/click to expand
content = content.replace(
  /className="w-12 h-12 md:w-14 md:h-14 rounded-lg md:rounded-xl shadow-md border border-\[var\(--border-subtle\)\]"/g,
  'className="w-10 h-10 md:w-14 md:h-14 rounded-md md:rounded-xl shadow-sm border border-[var(--border-subtle)]"'
);

fs.writeFileSync(path, content, 'utf8');
