const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `<h2 className="text-2xl md:text-4xl font-extrabold text-white text-center max-w-lg mb-2">{cleanSongTitle(currentTrack.name)}</h2>`,
  ``
);
code = code.replace(
  `<p className="text-zinc-400 text-sm md:text-lg text-center">{artistName}</p>`,
  ``
);

fs.writeFileSync('src/components/Player.tsx', code);
