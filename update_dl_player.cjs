const fs = require('fs');
let body = fs.readFileSync('src/components/Player.tsx', 'utf8');

body = body.replace(
  '<button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition" onClick={() => { setShowPremiumDesk(!showPremiumDesk); setShowMobileMenu(false); }}>\n           <Sliders className="w-4 h-4" />\n           <span>Premium Desk</span>\n         </button>',
  `<button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition" onClick={() => { setShowPremiumDesk(!showPremiumDesk); setShowMobileMenu(false); }}>
           <Sliders className="w-4 h-4" />
           <span>Premium Desk</span>
         </button>
         <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition" onClick={() => { 
            setShowMobileMenu(false);
            if (currentTrack && onDownloadOffline) {
              onDownloadOffline(currentTrack);
            }
          }}>
           <Download className="w-4 h-4" />
           <span>Download Track</span>
         </button>`
);

fs.writeFileSync('src/components/Player.tsx', body);
