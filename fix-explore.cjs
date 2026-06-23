const fs = require('fs');
let content = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

// Change standard card borders and backgrounds to match Apple Music
content = content.replace(/bg-zinc-900\/50 border border-zinc-800\/50/g, 'bg-[var(--surface-raised)] border border-[var(--border-subtle)] shadow-sm');
content = content.replace(/bg-zinc-900 border border-zinc-800/g, 'bg-[var(--surface-raised)] border border-[var(--border-subtle)] shadow-sm');
content = content.replace(/hover:bg-zinc-800\/60/g, 'hover:bg-[var(--border-subtle)]');
content = content.replace(/text-zinc-400/g, 'text-[var(--text-secondary)]');
content = content.replace(/text-white/g, 'text-[var(--text-primary)]');
content = content.replace(/text-zinc-500/g, 'text-[var(--text-muted)]');
content = content.replace(/bg-zinc-950/g, 'bg-[var(--surface-base)]');
content = content.replace(/bg-blue-500/g, 'bg-[var(--accent)]');
content = content.replace(/text-blue-500/g, 'text-[var(--accent)]');

// Update Grid dimensions for Apple Music style "Square" Cards
content = content.replace(/grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6/g, 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-6');

// Image radius
content = content.replace(/rounded-xl/g, 'rounded-md shadow-sm border border-[var(--border-subtle)]');
// App logo is still fine with its own radius.

fs.writeFileSync('src/components/ExploreView.tsx', content, 'utf-8');
