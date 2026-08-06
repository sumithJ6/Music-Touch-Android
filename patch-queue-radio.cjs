const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/<QueueList/g, "<QueueList\\n               onStartRadio={handleStartRadio}\\n               onMoreLikeThis={handleMoreLikeThis}");

fs.writeFileSync('src/App.tsx', code);
console.log("App.tsx QueueList radio props patched");
