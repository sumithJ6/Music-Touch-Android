const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

// Add state to SettingsView
const stateCode = "export function SettingsView({ aiEnabled, setAiEnabled, sleepSecondsLeft, sleepTimerOption, handleSetSleepTimer, onClearHistory, onClearPlaylists, showToast, activityLog, privacyMode, setPrivacyMode }: SettingsViewProps) {\\n  const [showCustomTimerInput, setShowCustomTimerInput] = React.useState(false);\\n  const [customTimerValue, setCustomTimerValue] = React.useState('');";

code = code.replace(/export function SettingsView\(\{[\s\S]*?\}\: SettingsViewProps\) \{/, stateCode);

// Add input UI
const timerGrid = `<div className="grid grid-cols-5 gap-3"> {[0, 15, 30, 60, -1].map((mins) => ( <button key={mins} onClick={() => { if (mins === -1) { setShowCustomTimerInput(true); return; } setShowCustomTimerInput(false); handleSetSleepTimer(mins); if (mins === 0) showToast("Sleep timer turned off"); else showToast(\`Sleep timer set for \${mins} minutes\`); }} className={\`py-3 text-sm rounded-xl font-bold border transition text-center cursor-pointer \${ (mins === 0 && sleepSecondsLeft === null && !showCustomTimerInput) || (mins > 0 && sleepTimerOption === mins && !showCustomTimerInput) || (mins === -1 && (showCustomTimerInput || (sleepTimerOption !== 0 && ![15,30,60].includes(sleepTimerOption)))) ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md-tone' : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] focus-ring' }\`} > {mins === 0 ? 'Off' : mins === -1 ? (sleepTimerOption !== 0 && ![15,30,60].includes(sleepTimerOption) && !showCustomTimerInput ? \`\${sleepTimerOption}m\` : 'Custom') : \`\${mins}m\`} </button> ))} </div> {showCustomTimerInput && <div className="mt-4 flex gap-2 items-center"> <input type="number" min="1" max="1440" placeholder="Minutes" value={customTimerValue} onChange={(e) => setCustomTimerValue(e.target.value)} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-xl px-4 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] flex-1" /> <button onClick={() => { const val = parseInt(customTimerValue); if (!isNaN(val) && val > 0) { handleSetSleepTimer(val); showToast(\`Sleep timer set for \${val} minutes\`); setShowCustomTimerInput(false); } else { showToast("Enter a valid number"); } }} className="px-4 py-2 bg-[var(--accent)] text-[var(--text-primary)] rounded-xl text-sm font-bold">Set</button> </div>}`;

code = code.replace(/<div className="grid grid-cols-5 gap-3">[\s\S]*?<\/button> \)\)} <\/div>/, timerGrid);

fs.writeFileSync('src/components/SettingsView.tsx', code);
console.log("Settings custom timer patched");
