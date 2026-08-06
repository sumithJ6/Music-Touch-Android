const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');
code = code.replace(
  /z-\[45\] rounded-xl md:rounded-none shadow-2xl md:shadow-none"/,
  'z-[45] rounded-xl md:rounded-none shadow-2xl md:shadow-none overflow-hidden"'
);
fs.writeFileSync('src/components/Player.tsx', code);
