const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
if (!code.includes("import { TrackList }")) {
  code = "import { TrackList } from './components/TrackList';\n" + code;
  fs.writeFileSync('src/App.tsx', code);
}
