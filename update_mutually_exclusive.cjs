const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `onClick={() => setIsNowPlayingOpen(true)}`,
  `onClick={() => { setIsNowPlayingOpen(true); setIsVideoViewOpen(false); }}`
);
code = code.replace(
  `onClick={() => setIsNowPlayingOpen(true)}`,
  `onClick={() => { setIsNowPlayingOpen(true); setIsVideoViewOpen(false); }}`
);
code = code.replace(
  `onClick={() => setIsNowPlayingOpen(true)}`,
  `onClick={() => { setIsNowPlayingOpen(true); setIsVideoViewOpen(false); }}`
);

fs.writeFileSync('src/components/Player.tsx', code);
