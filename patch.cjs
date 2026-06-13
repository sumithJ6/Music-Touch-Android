const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content
    .replace(/zinc-855/g, 'zinc-800')
    .replace(/zinc-850/g, 'zinc-800')
    .replace(/blue-450/g, 'blue-400')
    .replace(/zinc-750/g, 'zinc-700')
    .replace(/zinc-350/g, 'zinc-300')
    .replace(/zinc-550/g, 'zinc-500')
    .replace(/zinc-555/g, 'zinc-500')
    .replace(/red-550/g, 'red-500')
    .replace(/zinc-150/g, 'zinc-200')
    .replace(/zinc-450/g, 'zinc-400');
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Replaced in ${filePath}`);
}

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      replaceInFile(fullPath);
    }
  }
}

processDir('./src');
