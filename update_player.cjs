const fs = require('fs');
let body = fs.readFileSync('src/components/Player.tsx', 'utf8');

// 1. Add missing imports
body = body.replace(
  "import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic, Clock, Repeat, Music, Sliders, Heart } from 'lucide-react';",
  "import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic, Clock, Repeat, Music, Sliders, Heart, MoreVertical, Download } from 'lucide-react';"
);

// 2. Add state for the mobile menu
body = body.replace(
  'const [seeking, setSeeking] = useState(false);',
  'const [seeking, setSeeking] = useState(false);\n  const [showMobileMenu, setShowMobileMenu] = useState(false);\n  const [showDownloadToast, setShowDownloadToast] = useState(false);'
);

// We need a wrapper for right column to add the menu.
const oldRightCol = `  {onToggleQueue && (
  <button 
  onClick={onToggleQueue}
  className={\`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \${isQueueVisible ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}\`}
  title="Show Play Queue"
  >
  <ListMusic className="w-5 h-5" />
  </button>
  )}`;

const newRightCol = `  {onToggleQueue && (
  <button 
  onClick={onToggleQueue}
  className={\`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \${isQueueVisible ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}\`}
  title="Show Play Queue"
  >
  <ListMusic className="w-5 h-5" />
  </button>
  )}

  <div className="relative flex items-center shrink-0">
     <button 
       onClick={() => setShowMobileMenu(!showMobileMenu)}
       className="w-10 h-10 flex md:hidden items-center justify-center text-zinc-400 hover:text-white transition rounded-xl focus-ring"
     >
       <MoreVertical className="w-5 h-5" />
     </button>
     
     {showMobileMenu && (
       <div className="absolute bottom-full right-0 mb-2 w-48 bg-zinc-950/98 backdrop-blur-xl border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[999] rounded-xl py-2 flex flex-col md:hidden">
         <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition" onClick={() => { setLoop(!loop); setShowMobileMenu(false); }}>
           <Repeat className={\`w-4 h-4 \${loop ? 'text-[var(--accent)]' : ''}\`} />
           <span>{loop ? 'Repeat: On' : 'Repeat: Off'}</span>
         </button>
         <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition" onClick={() => { setShowPremiumDesk(!showPremiumDesk); setShowMobileMenu(false); }}>
           <Sliders className="w-4 h-4" />
           <span>Premium Desk</span>
         </button>
       </div>
     )}
  </div>`;

body = body.replace(oldRightCol, newRightCol);

fs.writeFileSync('src/components/Player.tsx', body);
console.log('Mobile menu added to player');
