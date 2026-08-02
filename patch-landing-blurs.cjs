const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

code = code.replace(/bg-\[var\(--accent\)\]\/10 blur-\[120px\]/g, 'bg-[var(--accent)]/5 md:bg-[var(--accent)]/10 blur-[120px]');
code = code.replace(/bg-\[var\(--accent\)\]\/10 blur-\[150px\]/g, 'bg-[var(--accent)]/5 md:bg-[var(--accent)]/10 blur-[150px]');

fs.writeFileSync('src/components/LandingPages.tsx', code);
