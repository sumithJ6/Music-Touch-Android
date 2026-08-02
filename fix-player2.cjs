const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Replace 5 divs + document.body with 4 divs + document.body
// Wait, in my previous replacement I added 4 divs, but maybe I replaced 3?
code = code.replace(
  /<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*,\s*document\.body\)\}/,
  "</div>\n</div>\n</div>\n</div>\n), document.body)}"
);

fs.writeFileSync('src/components/Player.tsx', code);
