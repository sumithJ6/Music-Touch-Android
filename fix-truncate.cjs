const fs = require('fs');
let content = fs.readFileSync('src/components/TrackList.tsx', 'utf-8');

// Ensure text truncation inside TrackList
content = content.replace(/className="text-sm font-bold text-\[var\(--text-primary\)\] mb-0\.5"/g, 'className="text-sm font-bold text-[var(--text-primary)] mb-0.5 truncate"');
content = content.replace(/className="text-xs text-\[var\(--text-secondary\)\]"/g, 'className="text-xs text-[var(--text-secondary)] truncate"');
// Make flex container min-w-0 for truncating
content = content.replace(/<div className="flex-1">/g, '<div className="flex-1 min-w-0">');

fs.writeFileSync('src/components/TrackList.tsx', content, 'utf-8');
