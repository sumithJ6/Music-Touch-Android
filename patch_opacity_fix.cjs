const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `opacity: isNowPlayingOpen ? 1 : 0.01`,
  `opacity: 1`
);

fs.writeFileSync('src/components/Player.tsx', code);
