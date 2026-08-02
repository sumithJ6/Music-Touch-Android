const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

code = code.replace(
  /\{onToggleQueue && \(\s*<button\s*onClick=\{onToggleQueue\}[\s\S]*?<ListMusic className="w-5 h-5" \/>\s*<\/button>\s*\)\}/g,
  ""
);

fs.writeFileSync('src/components/Player.tsx', code);
