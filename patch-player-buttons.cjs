const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

code = code.replace(/w-8 h-8 sm:w-10 sm:h-10/g, 'min-w-[44px] min-h-[44px] w-12 h-12');
code = code.replace(/w-10 h-10 sm:w-12 sm:h-12/g, 'min-w-[48px] min-h-[48px] w-14 h-14');

fs.writeFileSync('src/components/Player.tsx', code);
