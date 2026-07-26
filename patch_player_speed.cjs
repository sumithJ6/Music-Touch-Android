const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `{!isCheckingCache && <ReactPlayer`,
  `<ReactPlayer`
);

// We need to remove the matching `}` for `{!isCheckingCache && `
code = code.replace(
  `config={blobUrl ? { file: { forceAudio: true } } : PLAYER_CONFIG}
        />}
      </div>`,
  `config={blobUrl ? { file: { forceAudio: true } } : PLAYER_CONFIG}
        />
      </div>`
);

// Update url prop to only load if not checking cache
code = code.replace(
  `url={blobUrl || \`https://www.youtube.com/watch?v=\${currentTrack.videoId}\`}`,
  `url={isCheckingCache ? undefined : (blobUrl || \`https://www.youtube.com/watch?v=\${currentTrack.videoId}\`)}`
);

// Fix the hidden div issue that causes throttling.
// We change "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none" to "fixed top-[-9999px] left-[-9999px] w-[160px] h-[90px] opacity-0 pointer-events-none"
// Or just "fixed bottom-0 left-0 w-1 h-1 opacity-0 pointer-events-none"
// Actually "w-full h-full opacity-0 pointer-events-none absolute -z-50" works too, but we need it to be full screen when isNowPlayingOpen
code = code.replace(
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}`,
  `className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "fixed bottom-0 left-0 w-[640px] h-[360px] opacity-0 pointer-events-none -z-50"}`
);

fs.writeFileSync('src/components/Player.tsx', code);
