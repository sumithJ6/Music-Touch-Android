const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

code = code.replace(
  /activeDevices\?: string\[\];\n\}/,
  "activeDevices?: string[];\n  onOpenPrivateServer?: () => void;\n}"
);

code = code.replace(
  /activeDevices = \[\],\n  onSaveProfile,\n\}: SettingsViewProps\)/,
  "activeDevices = [],\n  onSaveProfile,\n  onOpenPrivateServer,\n}: SettingsViewProps)"
);

const newPrivateServerSection = `
        {/* Mobile Private Server Link */}
        {onOpenPrivateServer && (
          <div className="pt-6 border-t border-[var(--border-subtle)] md:hidden">
            <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-[var(--accent)]" />
              Private Server Access
            </h3>
            <button
              onClick={onOpenPrivateServer}
              className="w-full flex items-center justify-between bg-[var(--surface-raised)] hover:bg-[var(--border-str)] text-[var(--text-primary)] p-4 rounded-xl transition cursor-pointer border border-[var(--border-str)] hover:border-[var(--accent)]"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--accent)]/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-sm">Manage Private Server</p>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">Stream without restrictions</p>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-[var(--surface-base)] flex items-center justify-center">
                <span className="text-[var(--text-secondary)]">→</span>
              </div>
            </button>
          </div>
        )}

        {/* Private Server Request */}
`;

code = code.replace(
  /\{\/\* Private Server Request \*\/\}/,
  newPrivateServerSection
);

fs.writeFileSync('src/components/SettingsView.tsx', code);
