const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

code = code.replace(/bg-indigo-500\/10/g, 'bg-[var(--accent)]/10');
code = code.replace(/border-indigo-500\/20/g, 'border-[var(--accent)]/20');
code = code.replace(/bg-indigo-500\/20/g, 'bg-[var(--accent)]/20');
code = code.replace(/text-indigo-300/g, 'text-[var(--accent)]');
code = code.replace(/text-indigo-400/g, 'text-[var(--accent)]');
code = code.replace(/text-indigo-200\/90/g, 'text-[var(--text-secondary)]');
code = code.replace(/bg-indigo-500 /g, 'bg-[var(--accent)] ');
code = code.replace(/hover:bg-indigo-600/g, 'hover:bg-[var(--accent-hover)]');
code = code.replace(/shadow-indigo-500\/20/g, 'shadow-[var(--accent)]/20');
code = code.replace(/text-white/g, 'text-[var(--text-on-accent)]');

fs.writeFileSync('src/components/PrivateServerView.tsx', code);
