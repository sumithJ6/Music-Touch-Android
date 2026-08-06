const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /(<Sidebar[\s\S]*?setAiEnabled=\{setAiEnabled\})[\s\S]*?(onOpenSyncModal=\{\(\) => setIsSyncModalOpen\(true\)\})/m;
code = code.replace(regex, "$1\n         $2");

fs.writeFileSync('src/App.tsx', code);
