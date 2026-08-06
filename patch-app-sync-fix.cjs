const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/\\n  const handleSaveProfile/g, '\n  const handleSaveProfile');
code = code.replace(/\\n      \{isAuthModalOpen && \(/g, '\n      {isAuthModalOpen && (');

fs.writeFileSync('src/App.tsx', code);
console.log("App sync modal fix applied");
