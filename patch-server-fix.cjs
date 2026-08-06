const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/\\n  app\.listen/g, '\n  app.listen');

fs.writeFileSync('server.ts', code);
console.log("Server syntax fixed");
