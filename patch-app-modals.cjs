const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/setShowAuthModal\(true\)/g, "setIsAuthModalOpen(true)");
code = code.replace(/setShowSyncModal\(true\)/g, "setIsSyncModalOpen(true)");

fs.writeFileSync('src/App.tsx', code);
console.log("App Settings modals patched");
