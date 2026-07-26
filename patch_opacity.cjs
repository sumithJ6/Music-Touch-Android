const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "fixed bottom-0 left-0 w-[640px] h-[360px] opacity-0 pointer-events-none -z-50"}`,
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "fixed bottom-0 left-0 w-[640px] h-[360px] pointer-events-none -z-50"}`
);

code = code.replace(
  `style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}`,
  `style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", opacity: isNowPlayingOpen ? 1 : 0.01 }}`
);

fs.writeFileSync('src/components/Player.tsx', code);
