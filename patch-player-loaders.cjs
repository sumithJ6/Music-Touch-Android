const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

if (!code.includes('import { LoadingState }')) {
  code = code.replace(/(import .*?;)/, "$1\nimport { LoadingState } from './LoadingState';");
}

code = code.replace(
  /<div className="h-full flex items-center justify-center text-\[var\(--text-muted\)\]"><Loader2 className="w-6 h-6 animate-spin" \/><\/div>/g,
  '<LoadingState className="h-full" />'
);

fs.writeFileSync('src/components/Player.tsx', code);
