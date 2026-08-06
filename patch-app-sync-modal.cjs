const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const getLocalStateData = `
  const getLocalStateData = () => {
    return {
      queue,
      history,
      playlists,
      userProfile,
      privacyMode,
      aiEnabled,
      sleepTimerOption
    };
  };

  const handleSyncComplete = (data: any) => {
    if (data.queue) setQueue(data.queue);
    if (data.history) setHistory(data.history);
    if (data.playlists) setPlaylists(data.playlists);
    if (data.userProfile !== undefined) setUserProfile(data.userProfile);
    if (data.privacyMode !== undefined) setPrivacyMode(data.privacyMode);
    if (data.aiEnabled !== undefined) setAiEnabled(data.aiEnabled);
    if (data.sleepTimerOption !== undefined) setSleepTimerOption(data.sleepTimerOption);
    
    showToast("Device sync completed successfully!");
    setIsSyncModalOpen(false);
  };
`;

code = code.replace(/const handleSaveProfile =/, getLocalStateData + "\\n  const handleSaveProfile =");

const renderModal = `
      {isSyncModalOpen && (
        <DeviceSyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          userProfile={userProfile}
          onSyncComplete={handleSyncComplete}
          showToast={showToast}
          getLocalStateData={getLocalStateData}
        />
      )}
`;

code = code.replace(/\{isAuthModalOpen && \(/, renderModal + "\\n      {isAuthModalOpen && (");

fs.writeFileSync('src/App.tsx', code);
console.log("App sync modal patched");
