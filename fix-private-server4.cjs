const fs = require('fs');

let fileStr = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');
fileStr = fileStr.replace(/export interface UserServerRequestItem \{[^]*?\}\n/, '');
fs.writeFileSync('src/components/PrivateServerView.tsx', fileStr);
