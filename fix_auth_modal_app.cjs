const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

content = content.replace(
  'onSaveProfile={handleSaveUserProfile}',
  'onSaveProfile={handleSaveUserProfile}\n  onSyncComplete={handleSyncComplete}'
);

fs.writeFileSync('src/App.tsx', content);
