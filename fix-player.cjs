const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Find the createPortal start
const startIndex = code.indexOf('createPortal(');
if (startIndex === -1) {
  console.log("createPortal not found");
  process.exit(1);
}

// Just revert the whole file using git if we can... wait we don't have git.
// But we have the original file content from before the patch? No.
// Let's just manually construct the JSX.

let lines = code.split('\n');
let newLines = [];
let insidePortal = false;
let divCount = 0;

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  
  if (line.includes('createPortal(')) {
     insidePortal = true;
     divCount = 0;
  }
  
  if (insidePortal) {
     const openDivs = (line.match(/<div/g) || []).length;
     const closeDivs = (line.match(/<\/div>/g) || []).length;
     divCount += openDivs;
     divCount -= closeDivs;
     
     if (line.includes('document.body)}')) {
        // Here we need to close exactly the number of remaining divs + the createPortal syntax.
        // Wait, the divCount tells us how many divs are still open!
        console.log(`At document.body, unclosed divs: ${divCount}`);
     }
  }
}
