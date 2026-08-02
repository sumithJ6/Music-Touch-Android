const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

code = code.replace(/bg-blue-500\/10/g, 'bg-[var(--accent)]/10');
code = code.replace(/text-blue-400/g, 'text-[var(--accent)]');

fs.writeFileSync('src/components/LandingPages.tsx', code);
