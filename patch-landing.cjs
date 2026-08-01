const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

const newLanding = `  // default 'landing' view
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans overflow-x-hidden relative">
      <div className="absolute top-0 left-0 w-full h-[80vh] bg-gradient-to-b from-[var(--accent)]/10 to-transparent pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-[var(--accent)]/15 blur-[150px] rounded-full pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none animate-pulse" style={{ animationDelay: '2s' }} />

      <TopBar />
      
      <div className="flex-1 flex flex-col items-center p-6 pt-16 sm:pt-24 z-10">
        <div className="text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold mb-8">
            <Sparkles className="w-4 h-4" />
            <span>Now with Device Sync</span>
          </div>
          <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tighter text-[var(--text-primary)] mb-6 font-display leading-[1.1]">
            Your Personal <br className="hidden sm:block" />
            <span className="text-[var(--accent)] bg-clip-text text-transparent bg-gradient-to-r from-[var(--accent)] to-blue-500">Music Arena.</span>
          </h1>
          <p className="text-lg sm:text-xl md:text-2xl text-[var(--text-secondary)] max-w-3xl mx-auto mb-12 leading-relaxed">
            Listen to any track, cache it offline for seamless playback, and synchronize your playlists across devices with absolute privacy.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-xl mx-auto">
            <button 
              onClick={() => setRoute('signup')}
              className="w-full sm:w-auto px-8 py-4 bg-[var(--accent)] text-[var(--text-on-accent)] font-bold text-lg rounded-2xl hover:scale-105 hover:bg-[var(--accent-hover)] transition-all shadow-xl shadow-[var(--accent)]/25 flex items-center justify-center gap-2"
            >
              Create Free Account <ChevronRight className="w-5 h-5" />
            </button>
            
            <button 
              onClick={() => onEnterApp()}
              className="w-full sm:w-auto px-8 py-4 bg-[var(--surface-raised)] border border-[var(--border-str)] text-[var(--text-primary)] font-bold text-lg rounded-2xl hover:scale-105 hover:bg-[var(--surface-elevated)] transition-all flex items-center justify-center gap-2"
            >
              Anonymous Mode <User className="w-5 h-5" />
            </button>
          </div>
          
          <p className="mt-6 text-sm text-[var(--text-muted)] flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Anonymous mode keeps your data local only.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-24 mb-16 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300 fill-mode-both">
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl hover:border-[var(--accent)]/50 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center mb-6">
              <Music className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">Unlimited Music</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">Search and play any track, album, or artist instantly. Your entire music world in one place.</p>
          </div>
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl hover:border-[var(--accent)]/50 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-6">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">Device Sync</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">Create an account to securely sync your playlists and history across all your devices.</p>
          </div>
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl hover:border-[var(--accent)]/50 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-6">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">Total Privacy</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">Built with privacy in mind. Cache your music locally and optionally sync securely.</p>
          </div>
        </div>
      </div>
    </div>
  );`;

let startIdx = code.indexOf('// default \'landing\' view');
if (startIdx !== -1) {
  code = code.substring(0, startIdx) + newLanding;
  fs.writeFileSync('src/components/LandingPages.tsx', code);
}
