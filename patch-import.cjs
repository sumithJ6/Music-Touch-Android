const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
if (!code.includes('import { Disc, History }')) {
  code = "import { Disc, History } from 'lucide-react';\n" + code;
  fs.writeFileSync('src/App.tsx', code);
}
