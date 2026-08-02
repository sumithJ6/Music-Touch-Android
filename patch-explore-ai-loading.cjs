const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

const regex = /\{isAiLoading && activityLog\.length >= 3 && \(\s*<div className="mb-10 px-2 md:px-0">\s*<h3 className="text-xl font-bold tracking-tight text-\[var\(--text-primary\)\] mb-4">\s*Listen Now\s*<\/h3>\s*<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">\s*\{\[\.\.\.Array\(5\)\]\.map\(\(_, i\) => \(\s*<div key=\{`ai-skel-\$\{i\}`\}>\s*<div className="relative aspect-square mb-3 rounded-xl skeleton shadow-sm-tone"><\/div>\s*<div className="h-3\.5 skeleton rounded-md w-3\/4 mb-2"><\/div>\s*<div className="h-2\.5 skeleton rounded-md w-1\/2"><\/div>\s*<\/div>\s*\)\)\}\s*<\/div>\s*<\/div>\s*\)\}/;

code = code.replace(regex, '{isAiLoading && activityLog.length >= 3 && (\n<div className="mb-10 px-2 md:px-0">\n<h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)] mb-4">Listen Now</h3>\n<LoadingState className="py-12" />\n</div>\n)}');

fs.writeFileSync('src/components/ExploreView.tsx', code);
