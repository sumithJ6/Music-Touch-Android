const fs = require('fs');

let file = fs.readFileSync('src/components/TrackList.tsx', 'utf8');
let queue = fs.readFileSync('src/components/QueueList.tsx', 'utf8');
let settings = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

// Update TrackList classes
file = file.replace(/className=\`group flex items-center p-2 rounded-xl border border-transparent transition duration-300 select-none cursor-pointer hover:bg-\[var\(--surface-elevated\)\] hover:border-\[var\(--border-subtle\)\] \$\{\n                  isCurrent \? 'bg-\[var\(--surface-raised\)\] border-\[var\(--border-subtle\)\] shadow-sm' : ''\n                \}\`/g, 
`className={\`group flex items-center pr-2 sm:pr-4 rounded-xl transition-all duration-200 border bg-[var(--surface-base)] cursor-pointer select-none \${isCurrent ? 'border-[var(--accent)]/30 backdrop-blur-md shadow-md-tone scale-[1.02] z-10' : 'border-transparent hover:bg-[var(--surface-raised)]'}\`}
                style={{ paddingTop: '6px', paddingBottom: '6px' }}`);

// Update truncate on titles
file = file.replace(/font-bold tracking-tight/g, 'font-bold truncate tracking-tight');
file = file.replace(/text-xs sm:text-sm leading-tight mt-0\.5/g, 'text-xs sm:text-sm truncate mt-0.5');
file = file.replace(/md:text-sm leading-tight pr-2/g, 'md:text-sm truncate pr-2');

queue = queue.replace(/font-bold tracking-tight/g, 'font-bold truncate tracking-tight');
queue = queue.replace(/text-xs sm:text-sm leading-tight mt-0\.5/g, 'text-xs sm:text-sm truncate mt-0.5');

// Update SettingsView
settings = settings.replace(
  /<div className=\"flex items-start justify-between gap-4\">\n\s*<div className=\"font-bold text-\[var\(--text-primary\)\] text-sm\">\{log\.song\.name\}<\/div>\n\s*<div className=\"text-\[10px\] text-\[var\(--text-muted\)\] font-mono shrink-0 whitespace-nowrap\">\n\s*\{new Date\(log\.timestamp\)\.toLocaleString\(undefined, \{ month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' \}\)\}\n\s*<\/div>\n\s*<\/div>\n\s*<div className=\"text-xs text-\[var\(--text-secondary\)\] font-medium\">\{log\.song\.artist\?\.name \|\| 'Unknown Artist'\}<\/div>/g,
  '<div className=\"flex items-start justify-between gap-4\"><div className=\"font-bold text-[var(--text-primary)] text-sm truncate flex-1\">{log.song.name}</div><div className=\"text-[10px] text-[var(--text-muted)] font-mono shrink-0 whitespace-nowrap\">{new Date(log.timestamp).toLocaleString(undefined, { month: \\\'short\\\', day: \\\'numeric\\\', hour: \\\'2-digit\\\', minute: \\\'2-digit\\\' })}</div></div><div className=\"text-xs text-[var(--text-secondary)] font-medium truncate\">{log.song.artist?.name || \\\'Unknown Artist\\\'}</div>'
);

// Match SettingsView outer row to be like queue
settings = settings.replace(/className=\"flex gap-4 p-4 border-b border-\[var\(--border-subtle\)\] last:border-0 hover:bg-\[var\(--surface-raised\)\] transition\"/g, 
'className=\"flex items-center gap-4 py-1.5 px-3 rounded-xl transition-all duration-200 border bg-[var(--surface-base)] border-transparent hover:bg-[var(--surface-raised)] mb-1\"');

fs.writeFileSync('src/components/TrackList.tsx', file);
fs.writeFileSync('src/components/QueueList.tsx', queue);
fs.writeFileSync('src/components/SettingsView.tsx', settings);
