const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

code = code.replace(
  /<p className="text-sm md:text-base text-\[var\(--text-primary\)\] font-medium">\s*<h2 className="text-2xl md:text-3xl font-black text-\[var\(--text-primary\)\] tracking-tight">\{cleanSongTitle\(currentTrack\.name\)\}<\/h2>\s*<p className="text-sm md:text-base text-\[var\(--text-primary\)\] font-medium">\s*<span/g,
  '<span'
);

code = code.replace(
  /<\/span>\s*<\/p>\s*<\/p>\s*<\/div>/g,
  '</span>\s*</p>\s*</div>'
);

fs.writeFileSync('src/components/Player.tsx', code);
