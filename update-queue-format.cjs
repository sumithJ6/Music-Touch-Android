const fs = require('fs');
let content = fs.readFileSync('src/components/QueueList.tsx', 'utf8');

content = content.replace(
  /const formatTime = \(seconds\?: number\) => \{\n\s*if \(\!seconds\) return '--:--';\n\s*const m = Math\.floor\(seconds \/ 60\);\n\s*const s = seconds % 60;\n\s*return `\$\{m\}:\$\{s\.toString\(\)\.padStart\(2, '0'\)\}`;\n\s*\};/,
  `const formatTime = (seconds?: number) => {
    if (!seconds || Number.isNaN(seconds)) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return \`\${m}:\${s.toString().padStart(2, '0')}\`;
  };`
);

fs.writeFileSync('src/components/QueueList.tsx', content);
