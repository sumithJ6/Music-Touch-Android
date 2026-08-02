const fs = require('fs');
let code = fs.readFileSync('src/components/AuthModal.tsx', 'utf-8');

// Add state for sync success and pin info
const states = `
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [showPinInfo, setShowPinInfo] = useState(false);
`;

code = code.replace(
  /const \[confirmPin, setConfirmPin\] = useState\(''\);/g,
  "const [confirmPin, setConfirmPin] = useState('');" + states
);

// Add the explanation screen JSX inside the modal
const pinInfoJSX = `
            {/* PIN Info Overlay */}
            {showPinInfo && (
              <div className="absolute inset-0 z-50 bg-[var(--surface-base)] flex flex-col p-6 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-[var(--accent)]" />
                    How PIN Sync Works
                  </h3>
                  <button onClick={() => { setShowPinInfo(false); localStorage.setItem('hasSeenPinInfo', 'true'); }} className="p-2 hover:bg-[var(--surface-raised)] rounded-full transition">
                    <X className="w-5 h-5 text-[var(--text-secondary)]" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-4 text-[var(--text-secondary)] text-sm">
                  <p>Unlike traditional accounts, we <strong>do not store passwords</strong> on our servers.</p>
                  <p>Your 4-Digit PIN acts as a local encryption key and sync code.</p>
                  <ul className="list-disc pl-4 space-y-2">
                    <li>It protects your profile locally on this device.</li>
                    <li>It allows your devices to merge data (playlists, history) when you sign in on another browser.</li>
                    <li>Because it's just a PIN and not tied to an email, your identity remains completely anonymous and private.</li>
                  </ul>
                  <p className="font-bold text-[var(--text-primary)] mt-4">Keep your PIN safe! If you lose it, your data cannot be recovered.</p>
                </div>
                <button
                  onClick={() => { setShowPinInfo(false); localStorage.setItem('hasSeenPinInfo', 'true'); }}
                  className="w-full bg-[var(--accent)] text-[var(--text-on-accent)] font-bold py-3 rounded-xl hover:-translate-y-px transition active:translate-y-0"
                >
                  I Understand
                </button>
              </div>
            )}
`;

code = code.replace(
  /\{!\(docView === 'terms' \|\| docView === 'privacy'\) && \(/g,
  pinInfoJSX + '\n            {!(docView === "terms" || docView === "privacy") && ('
);

// Update focus on pin input
code = code.replace(
  /onChange=\{\(e\) => setRegPin\(e\.target\.value\.replace\(\/\\D\/g, ''\)\)\}/g,
  "onChange={(e) => setRegPin(e.target.value.replace(/\\D/g, ''))}\n                          onFocus={() => { if (!localStorage.getItem('hasSeenPinInfo')) setShowPinInfo(true); }}"
);

// Add visual confirmation on successful login/sync
code = code.replace(
  /onSyncComplete\(syncData\);\n\s*showToast\('Data synchronized '\);/g,
  "onSyncComplete(syncData);\n        showToast('Data synchronized ');\n        setSyncSuccess(true);\n        setTimeout(() => { setSyncSuccess(false); onClose(); }, 2000);\n        return;"
);

// Just in case it wasn't replaced, let's also hook into the normal handleSignInSubmit success path
code = code.replace(
  /onSaveProfile\(profileToSave\);\n\s*showToast\(`Welcome back, @\$\{profileToSave\.username\}`\);\n\s*onClose\(\);/g,
  "onSaveProfile(profileToSave);\n        showToast(`Welcome back, @${profileToSave.username}`);\n        setSyncSuccess(true);\n        setTimeout(() => { setSyncSuccess(false); onClose(); }, 1500);"
);

// Add the success UI
const successUI = `
      {syncSuccess && (
        <div className="absolute inset-0 z-50 bg-[var(--surface-base)]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-4 border border-emerald-500/30 animate-bounce">
            <Check className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-[var(--text-primary)]">Sync Successful!</h2>
          <p className="text-[var(--text-secondary)] mt-2 text-center">Your profile and data are now linked.</p>
        </div>
      )}
`;

code = code.replace(
  /\{docView !== 'none' \? \(/g,
  successUI + '\n        {docView !== "none" ? ('
);

fs.writeFileSync('src/components/AuthModal.tsx', code);
