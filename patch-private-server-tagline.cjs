const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

// For NO ACCOUNT state
code = code.replace(/<p className="text-xs text-\[var\(--text-secondary\)\]">Log in or create an account to access Private AI Server<\/p>/, '<p className="text-xs text-[var(--text-secondary)]">Your Personal Music Arena. Log in to claim your private instance.</p>');

// For UNLOCKED state
code = code.replace(/<p className="text-xs text-\[var\(--text-secondary\)\]">Linked to account @\{userProfile.username\}<\/p>/, '<p className="text-xs text-[var(--text-secondary)]">Your Personal Music Arena. Linked to @{userProfile.username}</p>');

fs.writeFileSync('src/components/PrivateServerView.tsx', code);
