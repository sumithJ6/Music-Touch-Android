const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  /'opacity-0 pointer-events-none w-0 h-0'/g,
  `'opacity-0 pointer-events-none fixed -left-[9999px] w-[300px] aspect-video'`
);

fs.writeFileSync('src/components/Player.tsx', code);
