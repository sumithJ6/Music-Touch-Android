const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  /<div className="h-20 bg-\[var\(--surface-raised\)\] border-t border-\[var\(--border-str\)\] flex items-center px-4 justify-between relative z-\[40\]">/,
  '<div className="h-16 md:h-20 bg-[var(--surface-raised)]/95 backdrop-blur-lg md:bg-[var(--surface-raised)] border border-[var(--border-str)] md:border-l-0 md:border-r-0 md:border-b-0 flex items-center px-2 md:px-4 justify-between fixed md:relative bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-auto left-2 right-2 md:left-auto md:right-auto z-[45] rounded-xl md:rounded-none shadow-2xl md:shadow-none">'
);

fs.writeFileSync('src/components/Player.tsx', code);
console.log("Player patched");
