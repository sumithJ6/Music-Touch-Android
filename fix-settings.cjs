const fs = require('fs');
let content = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

content = content.replace(/\\'/g, "'");

fs.writeFileSync('src/components/SettingsView.tsx', content);
