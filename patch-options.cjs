const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

code = code.replace(
  /onAddToQueue=\{onToggleQueue \? \(\) => \{ onToggleQueue\(\); setIsOptionsModalOpen\(false\); \} : undefined\}/g,
  ""
);

fs.writeFileSync('src/components/Player.tsx', code);
