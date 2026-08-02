const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// 1. Mobile expanding now playing -> remove it.
// On line 580:
code = code.replace(
  /<div className="relative shrink-0 cursor-pointer group w-11 h-11 sm:w-13 sm:h-13" onClick=\{\(\) => \{ setIsNowPlayingOpen\(true\); setIsVideoViewOpen\(false\); \}\}>/g,
  '<div className="relative shrink-0 cursor-pointer group w-11 h-11 sm:w-13 sm:h-13 md:cursor-pointer" onClick={() => { if(window.innerWidth >= 768) { setIsNowPlayingOpen(true); setIsVideoViewOpen(false); } }}>'
);
// On line 591:
code = code.replace(
  /<div className="flex-1 min-w-0 cursor-pointer" onClick=\{\(\) => \{ setIsNowPlayingOpen\(true\); setIsVideoViewOpen\(false\); \}\}>/g,
  '<div className="flex-1 min-w-0 md:cursor-pointer" onClick={() => { if(window.innerWidth >= 768) { setIsNowPlayingOpen(true); setIsVideoViewOpen(false); } }}>'
);

// 2. EQ and FX different pop up for mobile
const eqWrapper = `{showPremiumDesk && (
        <>
          <div className="fixed md:hidden inset-0 z-[100] bg-black/60 backdrop-blur-sm" onClick={() => setShowPremiumDesk(false)}></div>
          <div className="border-t border-[var(--surface-raised)] mt-2 pt-3 grid grid-cols-1 md:grid-cols-3 gap-3.5 px-1 pb-1 select-none animate-in slide-in-from-bottom duration-200 fixed md:static inset-x-0 bottom-0 z-[110] md:z-auto bg-[var(--surface-base)] md:bg-transparent rounded-t-3xl md:rounded-none p-6 md:p-1 max-h-[85vh] overflow-y-auto md:overflow-visible">
            <div className="flex md:hidden items-center justify-between mb-4 col-span-1">
              <h3 className="font-bold text-lg text-[var(--text-primary)]">Equalizer & FX</h3>
              <button onClick={() => setShowPremiumDesk(false)} className="w-8 h-8 flex items-center justify-center bg-[var(--surface-raised)] rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
`;

code = code.replace(
  /\{showPremiumDesk && \(\s*<div className="border-t border-\[var\(--surface-raised\)\] mt-2 pt-3 grid grid-cols-1 md:grid-cols-3 gap-3\.5 px-1 pb-1 select-none animate-in slide-in-from-bottom duration-200">/,
  eqWrapper
);

// We need to add </> at the end of the showPremiumDesk block
// Line ~1013
code = code.replace(
  /          <\/div>\s*<\/div>\s*\)\}\s*<\/div>\s*<\/div>\s*\{\/\* FULL SCREEN AUDIO NOW PLAYING OVERLAY \*\/\}/,
  `          </div>
          </div>
        </>
      )}
      </div>
    </div>
    {/* FULL SCREEN AUDIO NOW PLAYING OVERLAY */}`
);

fs.writeFileSync('src/components/Player.tsx', code);
