const fs = require('fs');
let content = fs.readFileSync('src/components/AuthModal.tsx', 'utf-8');

content = content.replace(
  'onSaveProfile: (profile: { username: string; pin: string } | null) => void;',
  'onSaveProfile: (profile: { username: string; pin: string } | null) => void;\n  onSyncComplete?: (data: any) => void;'
);

content = content.replace(
  'onSaveProfile,\n  showToast',
  'onSaveProfile,\n  onSyncComplete,\n  showToast'
);

content = content.replace(
  'if (data.syncData) {',
  `onSaveProfile(signedProfile);
      if (data.syncData && onSyncComplete) {`
);

fs.writeFileSync('src/components/AuthModal.tsx', content);

// Now in App.tsx, we pass onSyncComplete={handleSyncComplete} to AuthModal
let appContent = fs.readFileSync('src/App.tsx', 'utf-8');
appContent = appContent.replace(
  'onSaveProfile={handleSaveUserProfile}',
  'onSaveProfile={handleSaveUserProfile} onSyncComplete={handleSyncComplete}'
);

fs.writeFileSync('src/App.tsx', appContent);
