const fs = require('fs');

let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

const targetStr = `            Arena Configuration
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6 mt-[-1.5rem] select-none">Your Personal Music Arena. Your rules, your privacy.</p>`;

const replacement = `            Arena Configuration
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6 mt-[-1.5rem] select-none">Your Personal Music Arena. Your rules, your privacy.</p>

          {/* Mobile Only: Private Server Button */}
          <div className="md:hidden bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 mb-8">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              System & Server
            </h3>
            <div className="flex items-center justify-between">
               <div>
                  <p className="text-xs text-[var(--text-secondary)]">Manage your private server connection</p>
               </div>
               <button
                  onClick={onOpenPrivateServer}
                  className="px-4 py-2 bg-[var(--accent)] text-[var(--text-on-accent)] font-bold text-xs rounded-xl hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
               >
                 Private Server
               </button>
            </div>
          </div>
`;

code = code.replace(targetStr, replacement);
fs.writeFileSync('src/components/SettingsView.tsx', code);
