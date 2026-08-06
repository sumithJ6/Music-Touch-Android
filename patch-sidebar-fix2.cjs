const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

code = code.replace(/\\n\\n  let mobileNavItems = \[/g, '\n\n  let mobileNavItems = [');

fs.writeFileSync('src/components/Sidebar.tsx', code);
console.log("Sidebar syntax fixed 2");
