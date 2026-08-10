const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

if (!code.includes('Compass')) {
  code = code.replace(/import \{/, "import { Compass, ");
  fs.writeFileSync('src/components/SettingsView.tsx', code);
}
