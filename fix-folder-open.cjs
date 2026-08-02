const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

if (!code.includes("import { FolderOpen")) {
  code = code.replace(
    /import \{ /g,
    "import { FolderOpen, "
  );
}

fs.writeFileSync('src/App.tsx', code);
