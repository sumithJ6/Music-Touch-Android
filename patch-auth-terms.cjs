const fs = require('fs');
let code = fs.readFileSync('src/components/AuthModal.tsx', 'utf-8');

const docModal = `
  const [docView, setDocView] = useState<'none' | 'terms' | 'privacy'>('none');

  if (docView !== 'none') {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-[var(--surface-base)] w-full max-w-2xl rounded-2xl border border-[var(--border-str)] shadow-2xl flex flex-col max-h-[85vh]">
          <div className="flex items-center justify-between p-4 border-b border-[var(--border-str)]">
            <h2 className="font-bold text-[var(--text-primary)]">
              {docView === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
            </h2>
            <button onClick={() => setDocView('none')} className="p-2 hover:bg-[var(--surface-raised)] rounded-full transition">
              <X className="w-5 h-5 text-[var(--text-muted)]" />
            </button>
          </div>
          <div className="p-6 overflow-y-auto space-y-4 text-sm text-[var(--text-secondary)]">
            {docView === 'terms' ? (
              <>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">1. Acceptance of Terms</h3>
                <p>By accessing and using this application, you accept and agree to be bound by the terms and provision of this agreement. This application is designed for personal, educational, and non-commercial use only.</p>
                
                <h3 className="text-lg font-bold text-[var(--text-primary)]">2. Educational & Personal Use</h3>
                <p>This software is provided "as-is" for educational purposes to demonstrate modern web technologies. You agree not to use it for any illegal, commercial, or unauthorized purpose.</p>
                
                <h3 className="text-lg font-bold text-[var(--text-primary)]">3. User Accounts</h3>
                <p>When you create an account, you must provide a username and a PIN. You are responsible for maintaining the confidentiality of your PIN. Your local data (playlists, history, cached files) may be synchronized securely using our internal database, but we do not guarantee permanent storage.</p>

                <h3 className="text-lg font-bold text-[var(--text-primary)]">4. Intellectual Property</h3>
                <p>All trademarks, service marks, and company names are the property of their respective owners. This app does not claim ownership over the APIs or third-party content accessed through it.</p>
                
                <h3 className="text-lg font-bold text-[var(--text-primary)]">5. Modification of Terms</h3>
                <p>We reserve the right to modify these terms at any time. Continued use of the application constitutes acceptance of those changes.</p>
              </>
            ) : (
              <>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">1. Data Collection & Usage</h3>
                <p>We value your privacy. We collect only the information necessary to provide you with the application's core functionality, such as your username, PIN, and usage data (e.g., listening history, downloaded tracks, and playlists).</p>
                
                <h3 className="text-lg font-bold text-[var(--text-primary)]">2. No Third-Party Affiliation</h3>
                <p><strong>IMPORTANT DISCLAIMER:</strong> We are strictly NOT affiliated, associated, authorized, endorsed by, or in any way officially connected with YouTube, Google, Spotify, Apple, or any other third-party services. All data sourced is for personal, non-commercial use.</p>
                
                <h3 className="text-lg font-bold text-[var(--text-primary)]">3. Data Security</h3>
                <p>Your PIN is used to securely encrypt or sync your private data across devices. We implement reasonable security measures, but no system can be 100% secure. You use this application at your own risk.</p>

                <h3 className="text-lg font-bold text-[var(--text-primary)]">4. Local Storage & Syncing</h3>
                <p>The application primarily stores your preferences, cached music, and history locally on your device (using IndexedDB and LocalStorage). If you create an account, your settings and keys may be synced to the database solely for your convenience.</p>
                
                <h3 className="text-lg font-bold text-[var(--text-primary)]">5. Account Deletion</h3>
                <p>You have the right to request deletion of your account and all associated data at any time from the Settings panel.</p>
              </>
            )}
          </div>
          <div className="p-4 border-t border-[var(--border-str)] bg-[var(--surface-raised)] flex justify-end">
            <button onClick={() => setDocView('none')} className="px-5 py-2.5 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-xl font-bold text-sm hover:bg-[var(--accent-hover)] transition">
              I Understand
            </button>
          </div>
        </div>
      </div>
    );
  }
`;

code = code.replace("if (!isOpen) return null;", docModal + "\n  if (!isOpen) return null;");
code = code.replace(/<strong>Terms of Service<\/strong>/g, '<strong className="cursor-pointer text-[var(--accent)] hover:underline" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDocView(\'terms\'); }}>Terms of Service</strong>');
code = code.replace(/<strong>Privacy Policy<\/strong>/g, '<strong className="cursor-pointer text-[var(--accent)] hover:underline" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDocView(\'privacy\'); }}>Privacy Policy</strong>');

fs.writeFileSync('src/components/AuthModal.tsx', code);
