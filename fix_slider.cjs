const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const regex = /className="w-full h-1 bg-zinc-800 group-hover:h-1\.5 rounded-full appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all block outline-none" style=\{\{ WebkitAppearance: 'none' \}\}/m;
const replacement = `className="w-full h-1 group-hover:h-1.5 rounded-full appearance-none cursor-pointer progress-slider transition-all block outline-none" style={{ background: \`linear-gradient(to right, var(--accent) \${(duration > 0 ? played / duration : 0) * 100}%, rgba(255,255,255,0.1) \${(duration > 0 ? played / duration : 0) * 100}%)\` }}`;

code = code.replace(regex, replacement);

const audioViewSliderRegex = /className="flex-1 h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-white block outline-none" style=\{\{ WebkitAppearance: 'none' \}\}/m;
const audioViewSliderReplacement = `className="flex-1 h-2 rounded-full appearance-none cursor-pointer progress-slider block outline-none" style={{ background: \`linear-gradient(to right, #ffffff \${(duration > 0 ? played / duration : 0) * 100}%, rgba(255,255,255,0.2) \${(duration > 0 ? played / duration : 0) * 100}%)\` }}`;

code = code.replace(audioViewSliderRegex, audioViewSliderReplacement);

fs.writeFileSync('src/components/Player.tsx', code);
