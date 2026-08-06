const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

const regex = /<div className="grid grid-cols-4 gap-3">[\s\S]*?<\/div>\s*<\/div>\s*\{\/\* Streaming Quality \*\/\}/;

const newCode = `<div className="grid grid-cols-5 gap-3"> {[0, 15, 30, 60, -1].map((mins) => ( <button key={mins} onClick={() => { if (mins === -1) { const custom = prompt("Enter custom sleep timer in minutes:"); const val = parseInt(custom || ""); if (!isNaN(val) && val > 0) { handleSetSleepTimer(val); showToast(\`Sleep timer set for \${val} minutes\`); } return; } handleSetSleepTimer(mins); if (mins === 0) showToast("Sleep timer turned off"); else showToast(\`Sleep timer set for \${mins} minutes\`); }} className={\`py-3 text-sm rounded-xl font-bold border transition text-center cursor-pointer \${ (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins) || (mins === -1 && sleepTimerOption !== 0 && ![15,30,60].includes(sleepTimerOption)) ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md-tone' : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] focus-ring' }\`} > {mins === 0 ? 'Off' : mins === -1 ? (sleepTimerOption !== 0 && ![15,30,60].includes(sleepTimerOption) ? \`\${sleepTimerOption}m\` : 'Custom') : \`\${mins}m\`} </button> ))} </div> </div> {/* Streaming Quality */}`;

code = code.replace(regex, newCode);
fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Sleep timer patched");
