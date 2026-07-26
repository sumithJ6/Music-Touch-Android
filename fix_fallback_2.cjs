const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf8');

const oldFallback = `            // 2. Try exact title match
            if (!bestMatch) {
               bestMatch = searchRes.find(a => a.name.toLowerCase() === title.toLowerCase());
            }
            
            // 3. Fallback to first
            if (!bestMatch && searchRes.length > 0) {
               bestMatch = searchRes[0];
            }`;

const newFallback = `            // 2. Try partial title match but exact artist match
            if (!bestMatch && artist) {
               bestMatch = searchRes.find(a => 
                   a.artist.name.toLowerCase() === artist.toLowerCase() &&
                   (title.toLowerCase().includes(a.name.toLowerCase()) || a.name.toLowerCase().includes(title.toLowerCase()))
               );
            }
            
            // 3. Try exact title match
            if (!bestMatch) {
               bestMatch = searchRes.find(a => a.name.toLowerCase() === title.toLowerCase());
            }
            
            // 4. Fallback to first
            if (!bestMatch && searchRes.length > 0) {
               bestMatch = searchRes[0];
            }`;

serverCode = serverCode.replace(oldFallback, newFallback);
fs.writeFileSync('server.ts', serverCode);

