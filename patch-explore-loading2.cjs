const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

const regex = /\{isLoading \? \(\s*<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 px-2 md:px-0">\s*\{\[\.\.\.Array\(10\)\]\.map\(\(_, i\) => \(\s*<div key=\{i\}>\s*<div className="relative aspect-square mb-3 rounded-xl skeleton shadow-sm-tone"><\/div>\s*<div className="h-3.5 skeleton rounded-md w-3\/4 mb-2"><\/div>\s*<div className="h-2.5 skeleton rounded-md w-1\/2"><\/div>\s*<\/div>\s*\)\)\}\s*<\/div>\s*\) : exploreData\.length > 0 \? \(/;

code = code.replace(regex, '{isLoading ? (\n<LoadingState className="py-24" />\n) : exploreData.length > 0 ? (');

fs.writeFileSync('src/components/ExploreView.tsx', code);
