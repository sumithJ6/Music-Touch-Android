const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Extract the hooks
const syncHookMatch = content.match(/useEffect\(\(\) => \{\n    if \(userProfile && !appInitLoading\) \{\n      const syncToServer = async[\s\S]*?\}, \[playlists, history, downloadedSongs, userAiConfig, userProfile, appInitLoading\]\);\n/);
const pollHookMatch = content.match(/useEffect\(\(\) => \{\n    if \(userProfile && !appInitLoading\) \{\n      const interval = setInterval[\s\S]*?\}, \[userProfile, appInitLoading, playlists\.length, history\.length, downloadedSongs\.length, activeDevices\.length\]\);\n/);
const mountHookMatch = content.match(/useEffect\(\(\) => \{\n    if \(userProfile && appInitLoading\) \{\n      const pullSync = async[\s\S]*?\}, \[userProfile, appInitLoading\]\);\n/);

if (syncHookMatch && pollHookMatch && mountHookMatch) {
  // Remove them from current position
  content = content.replace(syncHookMatch[0], '');
  content = content.replace(pollHookMatch[0], '');
  content = content.replace(mountHookMatch[0], '');

  // Insert them after // Initialize states from localStorage
  // Actually, they need to be after `activeDevices` is declared. Let's insert them after `const handleSyncComplete = ... };`
  const target = /const handleSyncComplete = \(syncedData: any\) => \{[\s\S]*?\};\n/;
  const targetMatch = content.match(target);
  if (targetMatch) {
    content = content.replace(targetMatch[0], targetMatch[0] + '\n' + syncHookMatch[0] + '\n' + pollHookMatch[0] + '\n' + mountHookMatch[0] + '\n');
  }
}

fs.writeFileSync('src/App.tsx', content);
