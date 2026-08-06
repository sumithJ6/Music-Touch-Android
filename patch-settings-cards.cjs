const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(/<div className="flex items-start justify-between gap-4 border-t border-\[var\(--border-subtle\)\] pt-6">/g, '<div className="flex items-start justify-between gap-4 bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">');
code = code.replace(/<div className="pt-6 border-t border-\[var\(--border-subtle\)\]">/g, '<div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">');
code = code.replace(/<div className="flex items-start justify-between gap-4">/g, '<div className="flex items-start justify-between gap-4 bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">');

// We should fix the first few replacements to not break other things if they aren't settings blocks
fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Settings converted to cards");
