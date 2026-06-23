const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Replace standard zinc colors and styling with Apple Music glassmorphism and rounded styles
content = content.replace(/bg-zinc-900 border-zinc-800/g, 'bg-white dark:bg-[#1c1c1e] border-[var(--border-subtle)] shadow-sm');
content = content.replace(/bg-zinc-950\/60/g, 'bg-[var(--surface-raised)]');
content = content.replace(/bg-zinc-900/g, 'bg-[var(--surface-raised)]');
content = content.replace(/bg-zinc-800/g, 'bg-[var(--border-subtle)]');
content = content.replace(/bg-zinc-950/g, 'bg-[var(--surface-base)]');
content = content.replace(/border-zinc-900/g, 'border-[var(--border-subtle)]');
content = content.replace(/text-zinc-500/g, 'text-[var(--text-muted)]');
content = content.replace(/text-zinc-400/g, 'text-[var(--text-secondary)]');
content = content.replace(/text-zinc-200/g, 'text-[var(--text-primary)]');
content = content.replace(/text-white/g, 'text-[var(--text-primary)]');
content = content.replace(/accent-blue-500/g, 'accent-[var(--accent)]');
content = content.replace(/text-blue-500/g, 'text-[var(--accent)]');
content = content.replace(/bg-blue-500/g, 'bg-[var(--accent)]');
content = content.replace(/border-blue-500\/15/g, 'border-[var(--accent)]');

// Also fix App padding issues at bottom for mobile nav
content = content.replace(/pb-\[100px\] md:pb-\[90px\]/g, 'pb-[140px] md:pb-[90px]');

fs.writeFileSync('src/App.tsx', content, 'utf8');
