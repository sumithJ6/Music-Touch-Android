const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `width={isNowPlayingOpen ? "100%" : "0"}\n          height={isNowPlayingOpen ? "100%" : "0"}\n          style={isNowPlayingOpen ? { position: "absolute", top: 0, left: 0, pointerEvents: "none" } : {}}`,
  `width="100%"\n          height="100%"\n          style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}`
);

fs.writeFileSync('src/components/Player.tsx', code);
