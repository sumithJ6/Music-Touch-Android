const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Replace Song/Video toggle in the Now Playing overlay
code = code.replace(
  /<div className="absolute top-4 left-4 z-\[110\] flex bg-zinc-900 rounded-lg p-1 opacity-100 shadow-md-tone">[\s\S]*?<\/div>/g,
  ''
);

// We need to change ReactPlayer to be fullscreen when isVideoMode is true
// Let's change the ReactPlayer container
code = code.replace(
  `className={isVideoMode && isNowPlayingOpen ? "fixed top-0 left-0 w-full h-[50vh] md:w-1/2 md:h-full z-[105] bg-black" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}`,
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[50] bg-black" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}`
);
code = code.replace(
  `width={isVideoMode && isNowPlayingOpen ? "100%" : "0"}`,
  `width={isNowPlayingOpen ? "100%" : "0"}`
);
code = code.replace(
  `height={isVideoMode && isNowPlayingOpen ? "100%" : "0"}`,
  `height={isNowPlayingOpen ? "100%" : "0"}`
);
code = code.replace(
  `style={isVideoMode && isNowPlayingOpen ? { position: "absolute", top: 0, left: 0, pointerEvents: "auto" } : {}}`,
  `style={isNowPlayingOpen ? { position: "absolute", top: 0, left: 0, pointerEvents: "auto" } : {}}`
);

// Make NowPlaying overlay have no background on the left side so video shows through
code = code.replace(
  `<div className="flex-1 border-b md:border-b-0 md:border-r border-zinc-900 bg-zinc-950/50 flex flex-col items-center justify-center p-8 relative overflow-hidden">`,
  `<div className="flex-1 border-b md:border-b-0 md:border-r border-zinc-900/0 bg-transparent flex flex-col items-center justify-center p-8 relative overflow-hidden pointer-events-none">`
);
// Hide artwork in Now Playing because video is playing in background
code = code.replace(
  `<img \n            src={currentThumbnail} \n            alt="artwork" \n            className="w-64 h-64 md:w-96 md:h-96 object-cover rounded-3xl shadow-2xl mb-8 border border-zinc-800/50 mt-12 md:mt-0" \n          />`,
  ``
);

fs.writeFileSync('src/components/Player.tsx', code);
