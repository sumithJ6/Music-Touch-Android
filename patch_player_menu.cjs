const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `className="absolute bottom-full right-0 mb-2 w-48 bg-zinc-950/98 backdrop-blur-xl border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[999] rounded-xl py-2 flex flex-col md:hidden animate-in fade-in slide-in-from-bottom-2 duration-100"`,
  `className="fixed bottom-[80px] right-4 w-48 bg-zinc-950/98 backdrop-blur-xl border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[9999] rounded-xl py-2 flex flex-col md:hidden animate-in fade-in slide-in-from-bottom-2 duration-100"`
);

fs.writeFileSync('src/components/Player.tsx', code);
