const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

const newTopBar = `  const TopBar = () => (
    <div className="flex items-center justify-between p-6 sm:px-12 w-full max-w-7xl mx-auto z-50">
      <div className="flex items-center gap-2.5 cursor-pointer group" onClick={() => setRoute('landing')}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent)] to-blue-500 flex items-center justify-center shadow-lg shadow-[var(--accent)]/20 group-hover:scale-105 transition-transform">
          <Music className="w-5 h-5 text-white" />
        </div>
        <span className="font-display font-black text-2xl tracking-tight text-[var(--text-primary)]">Music Touch</span>
      </div>
      <div className="flex items-center gap-4 sm:gap-6">
        {route !== 'login' && <button onClick={() => setRoute('login')} className="text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition">Log In</button>}
        {route !== 'signup' && <button onClick={() => setRoute('signup')} className="text-sm font-bold px-5 py-2.5 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-xl hover:bg-[var(--accent-hover)] transition shadow-md shadow-[var(--accent)]/20">Sign Up</button>}
      </div>
    </div>
  );`;

code = code.replace(/const TopBar = \(\) => \([\s\S]*?<\/div>\s*\);/, newTopBar);
fs.writeFileSync('src/components/LandingPages.tsx', code);
