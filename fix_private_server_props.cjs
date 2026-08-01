const fs = require('fs');
let content = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

content = content.replace(
  'onSaveProfile: (profile: { username: string; pin: string } | null) => void;',
  'onSaveProfile: (profile: { username: string; pin: string } | null) => void;\n  onSyncComplete?: (data: any) => void;'
);

content = content.replace(
  'onSaveProfile,\n  userAiConfig',
  'onSaveProfile,\n  onSyncComplete,\n  userAiConfig'
);

fs.writeFileSync('src/components/PrivateServerView.tsx', content);

