const fs = require('fs');

let playerCode = fs.readFileSync('src/components/Player.tsx', 'utf8');

// 1. Add isVideoViewOpen state
playerCode = playerCode.replace(
  `const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(searchParams.get('video') === 'true');`,
  `const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);\n  const [isVideoViewOpen, setIsVideoViewOpen] = useState(searchParams.get('video') === 'true');`
);

// 2. Update toggle video button (around line 719)
playerCode = playerCode.replace(
  /onClick=\{\(\) \=\> \{\s*if \(\!isNowPlayingOpen\) \{\s*setShowVideoWarning\(true\);\s*setIsNowPlayingOpen\(true\);\s*setTimeout\(\(\) \=\> setShowVideoWarning\(false\), 8000\);\s*\} else \{\s*setIsNowPlayingOpen\(false\);\s*\}\s*\}\}\s*className=\{`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \$\{isNowPlayingOpen \? 'text-\[var\(--accent\)\] bg-\[var\(--accent\)\]\/10 border border-\[var\(--accent\)\]\/20' : 'text-\[var\(--text-muted\)\] hover:text-\[var\(--text-primary\)\] hover:bg-\[var\(--surface-elevated\)\] border border-transparent'\}`\}/g,
  `onClick={() => {
            if (!isVideoViewOpen) {
              setShowVideoWarning(true);
              setIsVideoViewOpen(true);
              setIsNowPlayingOpen(false); // mutually exclusive
              setTimeout(() => setShowVideoWarning(false), 8000);
            } else {
              setIsVideoViewOpen(false);
            }
          }}
          className={\`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \${isVideoViewOpen ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}\`}`
);

// 3. Update ReactPlayer visibility wrapper
playerCode = playerCode.replace(
  `      <div className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}>`,
  `      <div className={isVideoViewOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}>`
);

// 4. Create separate refs for the two fullscreen lyrics views
playerCode = playerCode.replace(
  `const fullScreenLyricsContainerRef = useRef<HTMLDivElement>(null);`,
  `const fullScreenLyricsContainerRef = useRef<HTMLDivElement>(null);\n  const videoLyricsContainerRef = useRef<HTMLDivElement>(null);`
);

// Update useEffect to scroll both
playerCode = playerCode.replace(
  `    if (activeLyricIndex >= 0 && fullScreenLyricsContainerRef.current) {
      const container = fullScreenLyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        container.scrollTo({ top: activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
      }
    }`,
  `    if (activeLyricIndex >= 0 && fullScreenLyricsContainerRef.current) {
      const container = fullScreenLyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        container.scrollTo({ top: activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
      }
    }
    if (activeLyricIndex >= 0 && videoLyricsContainerRef.current) {
      const container = videoLyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        container.scrollTo({ top: activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
      }
    }`
);

// 5. Duplicate the old "isNowPlayingOpen" and rename the old one to "isVideoViewOpen"
// Also create the new audio-focused "isNowPlayingOpen"

fs.writeFileSync('src/components/Player.tsx', playerCode);
console.log("Done part 1");
