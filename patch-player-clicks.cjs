const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

if (!code.includes("import { logAction }")) {
  code = "import { logAction } from '../tracking';\n" + code;
}

// Replace button clicks with logged clicks
code = code.replace(/onClick=\{onPlayPause\}/g, "onClick={() => { logAction('click', 'play_pause'); onPlayPause(); }}");
code = code.replace(/onClick=\{onNext\}/g, "onClick={() => { logAction('click', 'next_track'); onNext && onNext(); }}");
code = code.replace(/onClick=\{onPrevious\}/g, "onClick={() => { logAction('click', 'prev_track'); onPrevious && onPrevious(); }}");
code = code.replace(/onClick=\{onToggleQueue\}/g, "onClick={() => { logAction('click', 'toggle_queue'); onToggleQueue && onToggleQueue(); }}");

fs.writeFileSync('src/components/Player.tsx', code);
console.log("Player.tsx click tracking added");
