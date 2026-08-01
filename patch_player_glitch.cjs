const fs = require('fs');

let content = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Change the hidden ReactPlayer wrapper
content = content.replace(
  'className={isVideoViewOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}',
  'className={isVideoViewOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "fixed -top-[2000px] -left-[2000px] w-[10px] h-[10px] opacity-0 pointer-events-none"}'
);

// Remove backdrop blur on mobile for the video overlay
content = content.replace(
  'className="flex-1 bg-[var(--surface-base)]/80 backdrop-blur-md flex flex-col relative pointer-events-auto"',
  'className="flex-1 bg-[var(--surface-base)]/95 md:bg-[var(--surface-base)]/80 md:backdrop-blur-md flex flex-col relative pointer-events-auto"'
);

// Reduce blur-[100px] to blur-3xl for performance
content = content.replace(
  'className="absolute inset-0 bg-[var(--accent)]/5 blur-[100px] -z-10"',
  'className="absolute inset-0 bg-[var(--accent)]/5 blur-[100px] md:blur-3xl -z-10"'
);

fs.writeFileSync('src/components/Player.tsx', content);
