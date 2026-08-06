const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

// Remove YouTube Sign In block
const ytStart = '{/* YouTube Sign In / Cookie sync */}';
const ytEndIdx = code.indexOf('<div className="pt-8 mt-8 border-t border-[var(--border-subtle)]">');
if (ytStart && ytEndIdx !== -1) {
  const ytStartIdx = code.indexOf(ytStart);
  if (ytStartIdx !== -1) {
    code = code.substring(0, ytStartIdx) + code.substring(ytEndIdx);
  }
}

// Convert "Privacy Mode" and "Auto-Play" toggle into pills (like Sleep Timer) to match "organize settings near pills" or similar
const toggleRegex = /<label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">[\s\S]*?<\/label>/g;
// We'll leave the toggles alone if we can't reliably replace them, but we can organize them into a grid of cards instead of just a list.

fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Settings patched");
