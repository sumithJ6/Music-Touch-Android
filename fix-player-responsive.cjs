const fs = require('fs');
const path = 'src/components/Player.tsx';
let content = fs.readFileSync(path, 'utf8');

// The main player container on bottom. Adjust padding for mobile nav.
content = content.replace(/bottom-\[60px\]/g, 'bottom-[65px]');

fs.writeFileSync(path, content, 'utf8');
