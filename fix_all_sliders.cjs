const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const volumeSliderRegex = /className="w-16 md:w-20 h-1 bg-\[var\(--border-str\)\] rounded-lg appearance-none cursor-pointer focus-ring"/m;
const volumeSliderReplacement = `className="w-16 md:w-20 h-1 rounded-lg appearance-none cursor-pointer progress-slider focus-ring" style={{ background: \`linear-gradient(to right, var(--accent) \${(isMuted ? 0 : volume) * 100}%, var(--border-str) \${(isMuted ? 0 : volume) * 100}%)\` }}`;

code = code.replace(volumeSliderRegex, volumeSliderReplacement);

fs.writeFileSync('src/components/Player.tsx', code);
