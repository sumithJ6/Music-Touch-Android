const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

code = code.replace(/<Settings className="w-6 h-6 text-\[var\(--accent\)\]" \/>\s*Settings\s*<\/h2>/, `<Settings className="w-6 h-6 text-[var(--accent)]" />
            Arena Configuration
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6 mt-[-1.5rem] select-none">Your Personal Music Arena. Your rules, your privacy.</p>`);

// Also fix any blue-950/20 in SettingsView
code = code.replace(/bg-blue-950\/20/g, 'bg-[var(--accent)]/10');

fs.writeFileSync('src/components/SettingsView.tsx', code);
