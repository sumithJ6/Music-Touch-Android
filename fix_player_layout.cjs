const fs = require('fs');

const path = 'src/components/Player.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace standard zinc colors and styling with Apple Music glassmorphism and rounded styles
content = content.replace(/bg-zinc-900 border-zinc-800/g, 'bg-white dark:bg-[#1c1c1e] border-[var(--border-subtle)] shadow-sm');
content = content.replace(/bg-zinc-950\/60/g, 'bg-[var(--surface-raised)]');
content = content.replace(/bg-zinc-900/g, 'bg-[var(--surface-raised)]');
content = content.replace(/bg-zinc-800/g, 'bg-[var(--border-subtle)]');
content = content.replace(/text-zinc-500/g, 'text-[var(--text-muted)]');
content = content.replace(/text-zinc-400/g, 'text-[var(--text-secondary)]');
content = content.replace(/text-white/g, 'text-[var(--text-primary)]');
content = content.replace(/accent-blue-500/g, 'accent-[var(--accent)]');
content = content.replace(/text-blue-500/g, 'text-[var(--accent)]');
content = content.replace(/bg-blue-500/g, 'bg-[var(--accent)]');

// Change the main player container at the bottom
content = content.replace(/fixed bottom-0 md:bottom-0 left-0 md:left-64 right-0 bg-zinc-900 border-t border-zinc-800 flex flex-col z-50 p-2 md:p-3 pb-0/g, 'fixed bottom-[60px] md:bottom-0 left-0 md:left-64 right-0 glass-effect border-t border-[var(--border-subtle)] flex flex-col z-50 p-2 md:p-3 pb-0 md:pb-3');

// Mobile full screen player overlay adjustments
content = content.replace(/fixed inset-0 z-\[100\] bg-zinc-950 flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300/g, 'fixed inset-0 z-[100] bg-[var(--surface-base)] flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300');

fs.writeFileSync(path, content, 'utf8');
console.log('Player updated');
