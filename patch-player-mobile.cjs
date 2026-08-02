const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

code = code.replace(/bottom-\[80px\] md:bottom-4/g, 'bottom-[calc(80px+env(safe-area-inset-bottom))] md:bottom-4');

fs.writeFileSync('src/components/Player.tsx', code);
