const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

content = content.replace(
  '<div className="flex items-center justify-between gap-3 relative z-10 px-2.5">',
  '<div className="flex items-center justify-between gap-1 sm:gap-3 relative z-10 px-1 sm:px-2.5">'
);

fs.writeFileSync('src/components/Player.tsx', content);
