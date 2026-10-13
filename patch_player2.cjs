const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(/setSeekTo\(initialPosition\)\;/g, "setSeekTo(initialPosition);\n         setTimeout(() => setSeekTo(undefined), 500);");
code = code.replace(/setSeekTo\(0\)\;/g, "setSeekTo(0);\n      setTimeout(() => setSeekTo(undefined), 500);");

fs.writeFileSync('src/components/Player.tsx', code);
