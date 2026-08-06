const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(/\\n  const \[showCustomTimerInput/g, '\n  const [showCustomTimerInput');
code = code.replace(/\\n  const \[customTimerValue/g, '\n  const [customTimerValue');

fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Settings syntax fixed");
