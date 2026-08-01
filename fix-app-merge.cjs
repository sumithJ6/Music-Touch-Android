const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

code = code.replace(/const handleAuthComplete = \(profile: any\) => \{/, 
`const handleAuthComplete = (profile: any) => {
    if (!profile) {
      handleSaveUserProfile(profile);
      return;
    }`);

fs.writeFileSync('src/App.tsx', code);
