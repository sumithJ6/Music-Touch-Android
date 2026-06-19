import fs from 'fs';
const file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

const replacement = `    showToast(\`Opening secure downloader for "\${track.name}"...\`);

    const ytUrl = \`https://www.youtube.com/watch?v=\${track.videoId}\`;
    window.open(\`https://cobalt.tools/?url=\${encodeURIComponent(ytUrl)}\`, '_blank');
    
    showToast(\`Added to Downloads log!\`);
  };`;

content = content.replace(/showToast\(`Downloading"\$\{track\.name\}"\.\.\.`\);(?:.|\n)*?Failed to download"\$\{track\.name\}"(?:.|\n)*?\}\);(?:.|\n)*?\};\s*$/, replacement);

content = content.replace(/showToast\(`Downloading"\$\{track\.name\}"\.\.\.`\);[\s\S]*?Failed to download(.*?)catch(.*?)^\s*\};\s*$/m, replacement);

fs.writeFileSync(file, content);
