const fs = require('fs');

let content = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Update right column width
content = content.replace(
  'className="flex items-center justify-end shrink-0 md:w-[25%] lg:min-w-[20%] gap-1"',
  'className="flex items-center justify-end shrink-0 w-auto md:w-[25%] lg:min-w-[20%] gap-1 sm:gap-2"'
);

// Update gap in center column
content = content.replace(
  'className="flex items-center justify-center gap-1 sm:gap-3 md:gap-4 shrink-0 py-1 md:py-0 pt-2.5 md:pt-0"',
  'className="flex items-center justify-center gap-1 sm:gap-2 md:gap-4 shrink-0 py-1 md:py-0 pt-2.5 md:pt-0"'
);

// Update button sizes to be smaller on mobile
content = content.replace(
  /className="text-\[var\(--text-muted\)\] hover:text-\[var\(--text-primary\)\] transition disabled:opacity-20 disabled:pointer-events-none w-10 h-10 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-\[var\(--surface-elevated\)\]"/g,
  'className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition disabled:opacity-20 disabled:pointer-events-none w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-[var(--surface-elevated)]"'
);

content = content.replace(
  /w-12 h-12 flex items-center justify-center rounded-full bg-\[var\(--accent\)\]/g,
  'w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-[var(--accent)]'
);

content = content.replace(
  /className={`w-10 h-10 flex items-center/g,
  'className={`w-8 h-8 sm:w-10 sm:h-10 flex items-center'
);

content = content.replace(
  /className="w-10 h-10 flex md:hidden/g,
  'className="w-8 h-8 sm:w-10 sm:h-10 flex md:hidden'
);

// Fix overlapping in track identifiers
content = content.replace(
  'className="flex items-center flex-1 min-w-0 max-w-[32%] sm:max-w-[35%] md:max-w-[30%]"',
  'className="flex items-center flex-1 min-w-0 max-w-[45%] sm:max-w-[35%] md:max-w-[30%]"'
);

fs.writeFileSync('src/components/Player.tsx', content);
