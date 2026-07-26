const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `const [blobUrl, setBlobUrl] = useState<string | null>(null);`,
  `const [blobUrl, setBlobUrl] = useState<string | null>(null);\n  const [showVideoWarning, setShowVideoWarning] = useState(false);`
);

code = code.replace(
  `alert("Warning: The player should not be started from the app, only from the video. Please wait 30 to 50 seconds as the video may buffer before entering video mode.");\n              setIsNowPlayingOpen(true);`,
  `setShowVideoWarning(true);\n              setIsNowPlayingOpen(true);\n              setTimeout(() => setShowVideoWarning(false), 8000);`
);

code = code.replace(
  `{/* Hidden ReactPlayer inside player */}`,
  `{showVideoWarning && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-zinc-900 border border-zinc-700 p-6 rounded-2xl z-[99999] max-w-sm text-center shadow-2xl animate-in fade-in zoom-in duration-300">
          <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Video Mode</h3>
          <p className="text-sm text-zinc-300 mb-4">
            Please wait 30 to 50 seconds as the video may buffer before entering video mode. The player shouldn't be started from here, only from the video itself.
          </p>
          <button onClick={() => setShowVideoWarning(false)} className="bg-white text-black font-semibold px-6 py-2 rounded-full w-full hover:bg-zinc-200 transition">Understood</button>
        </div>
      )}\n      {/* Hidden ReactPlayer inside player */}`
);

fs.writeFileSync('src/components/Player.tsx', code);
