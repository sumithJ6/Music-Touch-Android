import fs from 'fs';

const files = [
  'src/components/QueueList.tsx',
  'src/components/TrackList.tsx',
  'src/components/SettingsView.tsx'
];

files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(
      /const formatTime = \(seconds\?: number\) => \{\n\s*if \(\!seconds\) return '--:--';\n\s*const m = Math\.floor\(seconds \/ 60\);\n\s*const s = seconds % 60;\n\s*return\s*.*?;\n\s*\};/,
      `const formatTime = (seconds?: number) => {
    if (!seconds || Number.isNaN(seconds)) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return \`\${m}:\${s.toString().padStart(2, '0')}\`;
  };`
    );
    fs.writeFileSync(file, content);
  }
});
