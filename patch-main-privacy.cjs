const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const insertAfter = '<main className="flex-1 overflow-y-auto p-4 md:p-8 relative">';
const banner = `
          {privacyMode && (
            <div className="mb-6 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-xl p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3 text-[var(--text-primary)]">
                <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                <p className="text-sm font-medium">You are currently in <strong className="text-[var(--accent)]">Private Mode</strong>. Tracking is off.</p>
              </div>
              <button 
                onClick={() => setViewMode('settings')}
                className="text-xs font-bold bg-[var(--surface-elevated)] hover:bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                Turn off in Settings
              </button>
            </div>
          )}
`;

code = code.replace(insertAfter, insertAfter + banner);
fs.writeFileSync('src/App.tsx', code);
console.log("Main privacy banner added");
