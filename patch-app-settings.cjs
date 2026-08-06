const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /setPrivacyMode=\{setPrivacyMode\}/,
  "setPrivacyMode={setPrivacyMode}\n               userProfile={userProfile}\n               onSaveProfile={setUserProfile}\n               onOpenAuthModal={() => setShowAuthModal(true)}\n               onOpenSyncModal={() => setShowSyncModal(true)}\n               onOpenPrivateServer={() => setViewMode('private')}"
);

fs.writeFileSync('src/App.tsx', code);
console.log("App Settings props patched");
