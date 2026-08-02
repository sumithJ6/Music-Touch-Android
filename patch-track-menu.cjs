const fs = require('fs');
let code = fs.readFileSync('src/components/TrackActionsMenu.tsx', 'utf-8');

code = code.replace(/w-8 h-8/g, 'min-w-[44px] min-h-[44px] w-11 h-11');

fs.writeFileSync('src/components/TrackActionsMenu.tsx', code);
