const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

content = content.replace(
  'const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);',
  'const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);\n  const [activeDevices, setActiveDevices] = useState<string[]>([]);'
);

content = content.replace(
  'if (syncedData.downloadedSongs) {',
  'if (syncedData.activeDevices) setActiveDevices(syncedData.activeDevices);\n    if (syncedData.downloadedSongs) {'
);

content = content.replace(
  'isOffline={isOffline}',
  'isOffline={isOffline}\n              activeDevices={activeDevices}'
);

fs.writeFileSync('src/App.tsx', content);
