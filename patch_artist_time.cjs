const fs = require('fs');

let content = fs.readFileSync('src/utils.ts', 'utf-8');

const regex = /if \(typeof a === "object" && a\.name\) return a\.name;/g;
content = content.replace(regex, `if (typeof a === "object" && a.name) {
      if (/^\\d+:\\d+$/.test(a.name)) return ""; // skip time string
      return a.name;
    }`);

const regex2 = /if \(typeof artist === "object"\) \{/g;
content = content.replace(regex2, `if (typeof artist === "object") {
    if (artist.name && /^\\d+:\\d+$/.test(artist.name)) return "Unknown Artist";`);
    
content = content.replace(/if \(typeof artist === "string"\) return artist;/g, `if (typeof artist === "string") {
    if (/^\\d+:\\d+$/.test(artist)) return "Unknown Artist";
    return artist;
  }`);

fs.writeFileSync('src/utils.ts', content);
