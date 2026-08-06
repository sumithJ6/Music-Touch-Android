const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

code = code.replace(/onOpenAuthModal\?: \(\) => void;\\n  privacyMode\?: boolean;/g, 'onOpenAuthModal?: () => void;\n  privacyMode?: boolean;');
code = code.replace(/onOpenAuthModal,\\n  privacyMode = false,/g, 'onOpenAuthModal,\n  privacyMode = false,');

fs.writeFileSync('src/components/Sidebar.tsx', code);
console.log("Sidebar syntax fixed");
