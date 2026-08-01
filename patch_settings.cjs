const fs = require('fs');

let content = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

content = content.replace(
  'onOpenSyncModal?: () => void;',
  'onOpenSyncModal?: () => void;\n  activeDevices?: string[];'
);

content = content.replace(
  'onOpenSyncModal,',
  'onOpenSyncModal,\n  activeDevices = [],'
);

const devicesSection = `
        {/* Active Devices Section */}
        {userProfile && (
          <div className="bg-[var(--surface-elevated)]/30 border border-[var(--border-subtle)] rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-[var(--accent)]/10 text-[var(--accent)] rounded-2xl flex items-center justify-center shrink-0">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[var(--text-primary)] font-bold text-lg md:text-xl tracking-tight">Active Devices</h3>
                <p className="text-sm text-[var(--text-secondary)] mt-1">Devices syncing this account</p>
              </div>
            </div>
            
            <div className="space-y-3 mt-4">
              {activeDevices.length > 0 ? activeDevices.map((device, idx) => (
                <div key={idx} className="flex items-center gap-3 bg-[var(--surface-raised)] p-3 rounded-xl border border-[var(--border-subtle)]">
                   <div className="w-2 h-2 rounded-full bg-[var(--accent)]"></div>
                   <span className="text-[var(--text-primary)] text-sm font-medium">{device}</span>
                </div>
              )) : (
                <p className="text-[var(--text-muted)] text-sm">No active devices found.</p>
              )}
            </div>
          </div>
        )}
`;

content = content.replace(
  '{/* Local Storage Stats */}',
  devicesSection + '\n\n        {/* Local Storage Stats */}'
);

fs.writeFileSync('src/components/SettingsView.tsx', content);
