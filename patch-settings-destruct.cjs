const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

code = code.replace(
  /onSaveProfile,\n\}: SettingsViewProps\)/,
  "onSaveProfile,\n  onOpenPrivateServer,\n}: SettingsViewProps)"
);

fs.writeFileSync('src/components/SettingsView.tsx', code);
