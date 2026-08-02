const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

if (!code.includes('Globe')) {
  code = code.replace(/import \{([^}]+)\} from 'lucide-react';/, "import { $1, Globe } from 'lucide-react';");
}

const serversSection = `        {/* Public Servers Section */}
        <div className="w-full max-w-5xl mx-auto mt-8 mb-24 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-500 fill-mode-both">
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl">
            <h3 className="text-2xl font-black text-[var(--text-primary)] mb-6 flex items-center gap-2">
              <Globe className="w-6 h-6 text-[var(--accent)]" />
              Public Servers
            </h3>
            <p className="text-[var(--text-secondary)] mb-6 leading-relaxed">
              Experiencing a slow connection or playback buffering? Connect to a public server closer to your region for a faster and smoother experience.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { name: 'Server 1 (Global)', url: 'https://musictouchserver1.onrender.com' },
                { name: 'Server 2 (India)', url: 'https://musictouchindia.onrender.com' },
                { name: 'Server 3 (USA)', url: 'https://musictouchusa.onrender.com' },
                { name: 'Server 4 (Singapore)', url: 'https://musictouchsingapore.onrender.com' },
                { name: 'Server 5 (Europe)', url: 'https://musictoucheurope.onrender.com' },
              ].map(server => (
                <button
                  key={server.url}
                  onClick={() => window.location.href = server.url}
                  className="p-4 bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 transition-colors flex flex-col gap-2 items-start text-left group cursor-pointer"
                >
                  <span className="flex items-center gap-2 font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                    {server.name}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] font-mono truncate w-full">{server.url.replace('https://', '')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>`;

// Insert it right after the feature grid
const targetStr = '</div>\n      </div>\n    </div>\n  );\n}';
if (code.includes(targetStr)) {
  code = code.replace(targetStr, '</div>\n' + serversSection + '\n      </div>\n    </div>\n  );\n}');
  fs.writeFileSync('src/components/LandingPages.tsx', code);
}
