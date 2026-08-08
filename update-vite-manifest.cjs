const fs = require('fs');
let code = fs.readFileSync('vite.config.ts', 'utf8');

code = code.replace(/theme_color:\s*'#[0-9a-fA-F]+'/, "theme_color: '#5e7a67', background_color: '#1e1d1a'");
fs.writeFileSync('vite.config.ts', code);
