const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("const [privacyMode")) {
  const insertStateAfter = "const [history, setHistory] = useState<PlayActivityInfo[]>([]);";
  code = code.replace(insertStateAfter, insertStateAfter + "\n  const [privacyMode, setPrivacyMode] = useState(false);");
}

const historyMatch = `// Add to history
    setHistory(prev => {
      const newItem: ActivityLogItem = { song: track, playedDuration: 0, totalDuration: track.duration, skipped: false, timestamp: Date.now() };
      return [newItem, ...prev].slice(0, 50);
    });`;

const newHistoryLogic = `// Add to history
    if (!privacyMode) {
      setHistory(prev => {
        const newItem: ActivityLogItem = { song: track, playedDuration: 0, totalDuration: track.duration, skipped: false, timestamp: Date.now() };
        return [newItem, ...prev].slice(0, 50);
      });
    }`;

code = code.replace(historyMatch, newHistoryLogic);

const settingsMatch = /<SettingsView[\s\S]*?activityLog=\{\[\]\}\s*\/>/;
const newSettingsRender = `<SettingsView 
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
               sleepSecondsLeft={null}
               sleepTimerOption={0}
               handleSetSleepTimer={() => {}}
               onClearHistory={() => setHistory([])}
               onClearPlaylists={() => setPlaylists([])}
               showToast={showToast}
               activityLog={history}
               privacyMode={privacyMode}
               setPrivacyMode={setPrivacyMode}
             />`;
             
code = code.replace(settingsMatch, newSettingsRender);

fs.writeFileSync('src/App.tsx', code);
console.log("App privacy patched");
