const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

code = code.replace(/pb-\[100px\] md:pb-\[90px\]/g, 'pb-[180px] md:pb-[100px]');

fs.writeFileSync('src/App.tsx', code);
