const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const videoBtn = `
        <button 
          onClick={() => setIsNowPlayingOpen(!isNowPlayingOpen)}
          className={\`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \${isNowPlayingOpen ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}\`}
          title="Toggle Video Screen"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>
        </button>
`;

code = code.replace(
  /<ListMusic className="w-5 h-5" \/>\s*<\/button>\s*\)}/m,
  (match) => match + '\n' + videoBtn
);

fs.writeFileSync('src/components/Player.tsx', code);
