const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(
  '<p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">When active, no listening history will be sent to any server or saved locally on your device.</p>',
  '<p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">Turn off all tracking and just listen to songs without taking any phone storage. No history, no queues, no playlists saved.</p>'
);

fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Settings text patched");
