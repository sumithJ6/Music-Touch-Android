const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// The image tag is multi-line, let's just use regex
code = code.replace(/<img[^>]*alt="artwork"[^>]*className="w-64[^>]*>/, '');

// Also, the NOW PLAYING overlay has `fixed inset-0 z-[100] bg-zinc-950`.
// If it has `bg-zinc-950`, it will block the video `z-[50]` behind it entirely!
// We need it to be `bg-transparent` so the video is visible underneath it!
// Or wait, if `ReactPlayer` is INSIDE `Player.tsx`, we can just put it at `z-[105]` inside the overlay, OR we can make the overlay background transparent.
// Actually, `isNowPlayingOpen` screen:
code = code.replace(
  `<div className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300">`,
  `<div className="fixed inset-0 z-[100] bg-transparent flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300 pointer-events-none">`
);

// We need to re-enable pointer events for the right side (lyrics)
code = code.replace(
  `<div className="flex-1 bg-zinc-950 flex flex-col relative">`,
  `<div className="flex-1 bg-zinc-950/80 backdrop-blur-md flex flex-col relative pointer-events-auto">`
);

// We also need the close button to be clickable
code = code.replace(
  `<div className="absolute top-4 right-4 z-[110]">`,
  `<div className="absolute top-4 right-4 z-[110] pointer-events-auto">`
);

// Also the user said: "the screen should include all options required"
// If we put the video in the background of `isNowPlayingOpen`, the user cannot control it unless the bottom bar is above it.
// The bottom bar is `z-[60]`. If `isNowPlayingOpen` is `z-[100]`, the bottom bar is hidden.
// Let's change `isNowPlayingOpen` overlay to `z-[50]`, so it sits BELOW the bottom bar (`z-[60]`).
// Wait, if it sits below the bottom bar, it works perfectly.

code = code.replace(
  `fixed inset-0 z-[100]`,
  `fixed inset-0 z-[50]`
);

// The video player is at `z-[45]` when `isNowPlayingOpen` is true? No, in my previous patch I put it at `z-[50]`. Let's put it at `z-[40]`
code = code.replace(
  `z-[50] bg-black"`,
  `z-[40] bg-black pointer-events-auto"`
);

// Also we need to make sure the left panel (the video side) is clickable (pointer-events-auto)? But ReactPlayer doesn't have controls anyway. So pointer-events don't matter, but it's fine.
// Wait, we need a Video button to toggle `isNowPlayingOpen`.
// Let's add it next to the queue button.
const videoBtn = `
        <button 
          onClick={() => setIsNowPlayingOpen(!isNowPlayingOpen)}
          className={\`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \${isNowPlayingOpen ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}\`}
          title="Toggle Video Screen"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>
        </button>
`;
// Replace the ListMusic button with Video button + ListMusic button
code = code.replace(
  `<ListMusic className="w-5 h-5" />\n              </button>\n            )}`,
  `<ListMusic className="w-5 h-5" />\n              </button>\n            )}\n${videoBtn}`
);


fs.writeFileSync('src/components/Player.tsx', code);
