const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const syncHookMatch = content.match(/useEffect\(\(\) => \{\n    if \(userProfile && !appInitLoading\) \{\n      const syncToServer = async[\s\S]*?\}, \[playlists, history, downloadedSongs, userAiConfig, userProfile, appInitLoading\]\);\n/);
const pollHookMatch = content.match(/useEffect\(\(\) => \{\n    if \(userProfile && !appInitLoading\) \{\n      const interval = setInterval[\s\S]*?\}, \[userProfile, appInitLoading, playlists\.length, history\.length, downloadedSongs\.length, activeDevices\.length\]\);\n/);
const mountHookMatch = content.match(/useEffect\(\(\) => \{\n    if \(userProfile && appInitLoading\) \{\n      const pullSync = async[\s\S]*?\}, \[userProfile, appInitLoading\]\);\n/);

if (syncHookMatch && pollHookMatch && mountHookMatch) {
  content = content.replace(syncHookMatch[0], '');
  content = content.replace(pollHookMatch[0], '');
  content = content.replace(mountHookMatch[0], '');

  content = content.replace(
    '  return (\n    <>',
    syncHookMatch[0] + '\n' + pollHookMatch[0] + '\n' + mountHookMatch[0] + '\n  return (\n    <>'
  );
  content = content.replace(
    '  return (\n    <div',
    syncHookMatch[0] + '\n' + pollHookMatch[0] + '\n' + mountHookMatch[0] + '\n  return (\n    <div'
  );
  
  fs.writeFileSync('src/App.tsx', content);
}
