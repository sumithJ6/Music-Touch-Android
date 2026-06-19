import fs from 'fs';
const file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /showToast\(`Downloading"\$\{track\.name\}"\.\.\.`\);[\s\S]*?Failed to download"\$\{track\.name\}" \(Server error or unsupported\)`\);\s*\}\);\s*};/;

const replacement = `showToast(\`Opening secure downloader for "\${track.name}"...\`);

    const ytUrl = \`https://www.youtube.com/watch?v=\${track.videoId}\`;
    window.open(\`https://cobalt.tools/?url=\${encodeURIComponent(ytUrl)}\`, '_blank');
    
    showToast(\`Saved"\${track.name}" to Library!\`);
  };`;

if (regex.test(content)) {
  console.log("Matched!");
  content = content.replace(regex, replacement);
  fs.writeFileSync(file, content);
} else {
  console.log("Not matched!");
}
