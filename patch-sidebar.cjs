const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf-8');

code = code.replace(/<div className="w-8 h-8 rounded-xl bg-\[var\(--accent\)\] flex items-center justify-center text-\[var\(--text-on-accent\)\] font-bold shadow-md shadow-\[var\(--accent\)\]\/30 shrink-0">\s*M\s*<\/div>/, `<div className="w-8 h-8 rounded-xl bg-[var(--accent)] flex items-center justify-center text-[var(--text-on-accent)] font-bold shadow-md shadow-[var(--accent)]/30 shrink-0 relative overflow-hidden">
            <Disc className="w-5 h-5 animate-[spin_12s_linear_infinite]" />
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent to-black/20" />
            <div className="absolute inset-1.5 border border-white/20 rounded-full" />
            <div className="absolute w-2 h-2 bg-[var(--text-on-accent)] rounded-full shadow-inner" />
          </div>`);

code = code.replace(/title: 'Discover',/g, "title: 'Arena',");
code = code.replace(/label: 'Browse',/g, "label: 'Explore',");
code = code.replace(/title: 'Your Music',/g, "title: 'Your Collection',");

fs.writeFileSync('src/components/Sidebar.tsx', code);
