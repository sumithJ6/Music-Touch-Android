const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk(path.join(__dirname, 'src'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let initial = content;

  // Replace line-clamp-2 leading-tight with truncate
  content = content.replace(/line-clamp-2 leading-tight/g, 'truncate');
  
  if (content !== initial) {
    fs.writeFileSync(file, content);
    console.log('Fixed', file);
  }
});
