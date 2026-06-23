const fs = require('fs');
const files = ['src/components/AlbumView.tsx', 'src/components/ArtistView.tsx', 'src/components/SearchView.tsx', 'src/components/TrackList.tsx'];

files.forEach(file => {
    if (!fs.existsSync(file)) return;
    let content = fs.readFileSync(file, 'utf-8');

    // Replace zinc styles
    content = content.replace(/bg-zinc-900\/50/g, 'bg-[var(--surface-raised)]');
    content = content.replace(/bg-zinc-900/g, 'bg-[var(--surface-raised)]');
    content = content.replace(/border-zinc-800\/50/g, 'border-[var(--border-subtle)]');
    content = content.replace(/border-zinc-800/g, 'border-[var(--border-subtle)]');
    content = content.replace(/hover:bg-zinc-800\/60/g, 'hover:bg-[var(--border-subtle)]');
    content = content.replace(/hover:bg-zinc-800/g, 'hover:bg-[var(--border-subtle)]');
    content = content.replace(/text-zinc-400/g, 'text-[var(--text-secondary)]');
    content = content.replace(/text-zinc-500/g, 'text-[var(--text-muted)]');
    content = content.replace(/text-zinc-300/g, 'text-[var(--text-primary)]');
    content = content.replace(/text-white/g, 'text-[var(--text-primary)]');
    content = content.replace(/text-zinc-200/g, 'text-[var(--text-primary)]');
    content = content.replace(/bg-zinc-950/g, 'bg-[var(--surface-base)]');
    content = content.replace(/bg-blue-500\/10/g, 'bg-[var(--accent)]/10');
    content = content.replace(/bg-blue-500/g, 'bg-[var(--accent)]');
    content = content.replace(/text-blue-500/g, 'text-[var(--accent)]');
    content = content.replace(/border-blue-500/g, 'border-[var(--accent)]');
    content = content.replace(/text-blue-400/g, 'text-[var(--accent)]');

    fs.writeFileSync(file, content, 'utf-8');
});
