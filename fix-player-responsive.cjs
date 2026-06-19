const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Fix player container responsivenes
content = content.replace(
  'className="fixed bottom-2 md:bottom-4 left-1/2 -translate-x-1/2 w-[98%] sm:w-[94%] max-w-5xl bg-[var(--surface-raised)]/95 backdrop-blur-2xl border border-[var(--border-subtle)] rounded-2xl shadow-lg-tone z-[60] flex flex-col p-2 sm:p-3 transition duration-300 hover:border-[var(--border-str)] hover:shadow-xl-tone overflow-hidden"',
  'className="fixed bottom-0 md:bottom-4 left-0 md:left-1/2 md:-translate-x-1/2 w-full md:w-[96%] max-w-5xl bg-[var(--surface-raised)]/95 backdrop-blur-3xl md:border border-[var(--border-subtle)] border-t rounded-t-3xl md:rounded-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-[60] flex flex-col p-3 sm:p-3 pt-4 sm:pt-3 transition duration-300 overflow-hidden"'
);

// Fix visualizer canvas styling to make it look like part of the UI
content = content.replace(
  'className="absolute inset-x-0 bottom-0 w-full h-[60%] pointer-events-none opacity-40 -z-10 blur-[4px]"',
  'className="absolute inset-0 w-full h-full pointer-events-none opacity-50 -z-10 mix-blend-screen"'
);

// We need to update the resize observer of the canvas
content = content.replace(
  'canvas.width = canvas.offsetWidth;',
  'canvas.width = canvas.offsetWidth * window.devicePixelRatio;'
);
content = content.replace(
  'canvas.height = canvas.offsetHeight;',
  'canvas.height = canvas.offsetHeight * window.devicePixelRatio;'
);
content = content.replace(
  /ctx\.clearRect\(0, 0, width, height\);/g,
  `ctx.save();
          ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
          ctx.clearRect(0, 0, width, height);`
);
content = content.replace(
  /requestAnimationFrame\(renderFrame\);/g,
  `ctx.restore();
          requestAnimationFrame(renderFrame);`
);

fs.writeFileSync('src/components/Player.tsx', content);
