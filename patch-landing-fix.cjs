const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

if (!code.trim().endsWith('}')) {
  code += '\n}\n';
  fs.writeFileSync('src/components/LandingPages.tsx', code);
}
