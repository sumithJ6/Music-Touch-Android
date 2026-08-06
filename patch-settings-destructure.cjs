const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(
  /export function SettingsView\(\{[\s\S]*?\}\: SettingsViewProps\) \{/,
  'export function SettingsView({ aiEnabled, setAiEnabled, sleepSecondsLeft, sleepTimerOption, handleSetSleepTimer, onClearHistory, onClearPlaylists, onClearCache, showToast, activityLog, privacyMode, setPrivacyMode, userProfile, onSaveProfile, onOpenAuthModal, onOpenSyncModal, activeDevices, onOpenPrivateServer }: SettingsViewProps) {'
);

fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Settings destructuring fixed");
