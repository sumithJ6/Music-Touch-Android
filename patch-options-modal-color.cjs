const fs = require('fs');
let code = fs.readFileSync('src/components/OptionsScreenModal.tsx', 'utf-8');

code = code.replace(/text-purple-400/g, 'text-[var(--accent)]');

fs.writeFileSync('src/components/OptionsScreenModal.tsx', code);
