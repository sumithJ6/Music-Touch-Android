const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("getArtistName")) {
   // actually it's there but maybe not imported
}

if (!code.includes("import { getArtistName")) {
    if (code.includes("import { cleanSongTitle }")) {
        code = code.replace("import { cleanSongTitle }", "import { getArtistName, cleanSongTitle }");
    } else {
        code = "import { getArtistName } from './utils';\n" + code;
    }
    fs.writeFileSync('src/App.tsx', code);
    console.log("Imported getArtistName");
}
