const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /<div className="relative mb-6">[\s\S]*?<div className="w-24 h-24 bg-\[var\(--surface-elevated\)\] rounded-3xl overflow-hidden shadow-lg-tone flex items-center justify-center border border-\[var\(--border-str\)\]">[\s\S]*?<img src="\/logo\.png"[\s\S]*?className="w-full h-full object-cover" \/>[\s\S]*?<Music className="w-10 h-10 text-\[var\(--accent\)\] hidden" \/>[\s\S]*?<\/div>[\s\S]*?<\/div>/,
  ''
);

code = code.replace(
  /<h1 className="text-2xl font-black text-white tracking-tight leading-none mb-2">Music Touch<\/h1>/,
  '<h1 className="text-3xl font-bold text-white tracking-tight leading-none mb-2">Music Touch</h1>'
);

// also remove the AppLogo import if it exists
code = code.replace(/import \{ AppLogo \} from '\.\/components\/AppLogo';\n/, '');

fs.writeFileSync('src/App.tsx', code);
