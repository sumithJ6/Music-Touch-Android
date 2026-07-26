const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `onClick={() => setIsNowPlayingOpen(!isNowPlayingOpen)}`,
  `onClick={() => {
            if (!isNowPlayingOpen) {
              alert("Warning: The player should not be started from the app, only from the video. Please wait 30 to 50 seconds as the video may buffer before entering video mode.");
              setIsNowPlayingOpen(true);
            } else {
              setIsNowPlayingOpen(false);
            }
          }}`
);

code = code.replace(
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "fixed bottom-0 left-0 w-[640px] h-[360px] pointer-events-none z-[9999]"}`,
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}`
);

// We need to keep style as absolute top 0 left 0 pointerEvents none opacity 1 when not fullscreen, but the class makes it 0x0
code = code.replace(
  `style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", opacity: isNowPlayingOpen ? 1 : 0.01 }}`,
  `style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}`
);

fs.writeFileSync('src/components/Player.tsx', code);
