const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

const newLanding = `  // default 'landing' view
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans overflow-x-hidden relative">
      {/* Premium Background Effects */}
      <div className="absolute top-0 left-0 w-full h-[100vh] bg-gradient-to-b from-[var(--accent)]/5 via-[var(--surface-base)] to-transparent pointer-events-none" />
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-[var(--accent)]/10 blur-[120px] rounded-full pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none animate-pulse" style={{ animationDuration: '10s', animationDelay: '2s' }} />

      <TopBar />
      
      <div className="flex-1 flex flex-col items-center p-6 pt-16 sm:pt-28 z-10 w-full">
        {/* Hero Section */}
        <div className="text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-6xl mx-auto w-full">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--surface-raised)] border border-[var(--border-str)] text-[var(--text-secondary)] text-xs font-bold mb-8 shadow-sm hover:border-[var(--accent)]/50 transition-colors cursor-default">
            <span className="flex h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse"></span>
            <span>Now with Cross-Device Sync</span>
          </div>
          
          <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black tracking-tighter text-[var(--text-primary)] mb-8 font-display leading-[1.05] text-balance">
            Your Personal <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-br from-[var(--accent)] to-blue-500 pb-2">Music Arena.</span>
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl text-[var(--text-secondary)] max-w-3xl mx-auto mb-14 leading-relaxed text-balance">
            Listen to any track, cache it offline for seamless playback, and synchronize your playlists across devices with absolute privacy.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 w-full max-w-xl mx-auto">
            <button 
              onClick={() => setRoute('signup')}
              className="group w-full sm:w-auto px-8 py-4 bg-[var(--accent)] text-[var(--text-on-accent)] font-bold text-lg rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-[var(--accent)]/25 flex items-center justify-center gap-2"
            >
              Create Free Account 
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            
            <button 
              onClick={() => onEnterApp()}
              className="group w-full sm:w-auto px-8 py-4 bg-[var(--surface-raised)] border border-[var(--border-str)] text-[var(--text-primary)] font-bold text-lg rounded-2xl hover:scale-[1.02] active:scale-95 hover:bg-[var(--surface-elevated)] hover:border-[var(--text-muted)] transition-all flex items-center justify-center gap-2"
            >
              <User className="w-5 h-5 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors" />
              Anonymous Mode
            </button>
          </div>
          
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
            <ShieldCheck className="w-4 h-4 text-emerald-500/70" />
            <span>Anonymous mode keeps your data local only.</span>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto w-full mt-32 mb-16 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300 fill-mode-both">
          {[
            { icon: Music, title: "Unlimited Music", desc: "Search and play any track, album, or artist instantly. Your entire music world in one place.", color: "text-[var(--accent)]", bg: "bg-[var(--accent)]/10" },
            { icon: RefreshCw, title: "Device Sync", desc: "Create an account to securely sync your playlists and history across all your devices in real-time.", color: "text-blue-400", bg: "bg-blue-500/10" },
            { icon: Lock, title: "Total Privacy", desc: "Built with privacy in mind. Cache your music locally and optionally sync securely without trackers.", color: "text-emerald-400", bg: "bg-emerald-500/10" }
          ].map((feat, i) => (
            <div key={i} className="group bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-[2rem] hover:border-[var(--accent)]/40 hover:shadow-2xl hover:shadow-[var(--accent)]/5 transition-all duration-300 cursor-default flex flex-col items-start relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[var(--accent)]/5 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <div className={\`w-14 h-14 rounded-2xl \${feat.bg} \${feat.color} flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-300 shadow-inner\`}>
                <feat.icon className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-4">{feat.title}</h3>
              <p className="text-[var(--text-secondary)] leading-relaxed text-balance">{feat.desc}</p>
            </div>
          ))}
        </div>

        {/* Public Servers Section */}
        <div className="w-full max-w-6xl mx-auto mt-16 mb-24 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-500 fill-mode-both">
          <div className="bg-gradient-to-br from-[var(--surface-raised)] to-[var(--surface-base)] border border-[var(--border-str)] p-8 sm:p-12 rounded-[2.5rem] relative overflow-hidden">
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-[var(--accent)]/10 blur-[100px] rounded-full pointer-events-none" />
            
            <div className="max-w-2xl mb-10 relative z-10">
              <h3 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] mb-4 flex items-center gap-3">
                <Globe className="w-8 h-8 text-[var(--accent)]" />
                Global Edge Network
              </h3>
              <p className="text-lg text-[var(--text-secondary)] leading-relaxed text-balance">
                Experiencing a slow connection? Connect to a public community node closer to your region for a blazing-fast, buffer-free experience.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
              {[
                { name: 'Global Primary', url: 'https://musictouchserver1.onrender.com', region: 'Global' },
                { name: 'Asia South', url: 'https://musictouchindia.onrender.com', region: 'India' },
                { name: 'US East/West', url: 'https://musictouchusa.onrender.com', region: 'USA' },
                { name: 'Asia Pacific', url: 'https://musictouchsingapore.onrender.com', region: 'Singapore' },
                { name: 'Europe Central', url: 'https://musictoucheurope.onrender.com', region: 'Europe' },
              ].map((server, i) => (
                <button
                  key={server.url}
                  onClick={() => window.location.href = server.url}
                  className="p-5 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-2xl hover:border-[var(--accent)] hover:shadow-lg hover:shadow-[var(--accent)]/10 transition-all flex flex-col gap-3 items-start text-left group cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="flex items-center gap-2.5 font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)] animate-pulse" />
                      {server.name}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--text-muted)] bg-[var(--surface-base)] px-2 py-1 rounded-md border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/30 transition-colors">
                      {server.region}
                    </span>
                  </div>
                  <span className="text-sm text-[var(--text-muted)] font-mono truncate w-full flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                    <RefreshCw className="w-3 h-3" />
                    {server.url.replace('https://', '')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );`;

let startIdx = code.indexOf('// default \'landing\' view');
if (startIdx !== -1) {
  code = code.substring(0, startIdx) + newLanding + '\n}';
  fs.writeFileSync('src/components/LandingPages.tsx', code);
}
