const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `className="flex-1 h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-white block outline-none" style={{ WebkitAppearance: 'none' }}`,
  `className="flex-1 h-2 rounded-full appearance-none cursor-pointer progress-slider block outline-none" style={{ background: \`linear-gradient(to right, #ffffff \${(duration > 0 ? played / duration : 0) * 100}%, rgba(255,255,255,0.2) \${(duration > 0 ? played / duration : 0) * 100}%)\` }}`
);

fs.writeFileSync('src/components/Player.tsx', code);
