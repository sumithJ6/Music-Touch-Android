const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

if (!code.includes('import { LoadingState }')) {
  code = code.replace(/(import .*?;)/, "$1\nimport { LoadingState } from './LoadingState';");
}

code = code.replace(
  /\{isLoading \? \(\s*<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 px-2 md:px-0">\s*\{\[\.\.\.Array\(10\)\]\.map\(\(_, i\) => \(\s*<div key=\{i\} className="bg-\[var\(--surface-raised\)\] animate-pulse rounded-2xl aspect-\[4\/5\]"><\/div>\s*\)\)\}\s*<\/div>\s*\) : exploreData\.length > 0 \? \(/g,
  '{isLoading ? (\n<LoadingState className="py-24" />\n) : exploreData.length > 0 ? ('
);

fs.writeFileSync('src/components/ExploreView.tsx', code);
