const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

content = content.replace(
  '<div className="flex items-center gap-1.5 bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-[10px] px-3 py-1.5 rounded-full font-mono select-none font-bold mr-2 lg:mr-4"',
  '<div className="hidden sm:flex items-center gap-1.5 bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-[10px] px-3 py-1.5 rounded-full font-mono select-none font-bold mr-2 lg:mr-4"'
);

content = content.replace(
  'className="absolute inset-x-0 bottom-0 w-full h-[120%] pointer-events-none opacity-20 -z-10 translate-y-1/4 mix-blend-screen"',
  'className="absolute inset-x-0 bottom-0 w-full h-[120%] pointer-events-none opacity-80 -z-10 translate-y-1/4 mix-blend-screen"'
);

fs.writeFileSync('src/components/Player.tsx', content);
