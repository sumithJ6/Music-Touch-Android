const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

code = code.replace(
  /<h2 className="text-2xl md:text-3xl font-black text-\[var\(--text-primary\)\] tracking-tight">\{cleanSongTitle\(currentTrack\.name\)\}<\/h2>\s*<span/g,
  '<h2 className="text-2xl md:text-3xl font-black text-[var(--text-primary)] tracking-tight">{cleanSongTitle(currentTrack.name)}</h2>\n                 <p className="text-sm md:text-base text-[var(--text-primary)] font-medium">\n                 <span'
);

fs.writeFileSync('src/components/Player.tsx', code);
