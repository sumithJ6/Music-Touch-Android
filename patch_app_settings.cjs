const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const targetSettings = `<SettingsView
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
               sleepSecondsLeft={sleepSecondsLeft}`;

const replacementSettings = `<SettingsView
               onOpenPrivateServer={() => setViewMode('private')}
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
               sleepSecondsLeft={sleepSecondsLeft}`;

appCode = appCode.replace(targetSettings, replacementSettings);
fs.writeFileSync('src/App.tsx', appCode);

