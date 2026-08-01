const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

const newCode = ` const [isEditingProfile, setIsEditingProfile] = React.useState(false);
 const [editName, setEditName] = React.useState('');
 const [editUsername, setEditUsername] = React.useState('');
 const [editOldPin, setEditOldPin] = React.useState('');
 const [editNewPin, setEditNewPin] = React.useState('');
 const [isUpdating, setIsUpdating] = React.useState(false);

 React.useEffect(() => {
   if (userProfile && isEditingProfile) {
     setEditName(userProfile.fullName || '');
     setEditUsername(userProfile.username || '');
     setEditOldPin('');
     setEditNewPin('');
   }
 }, [userProfile, isEditingProfile]);

 const handleUpdateProfile = async (e: React.FormEvent) => {
   e.preventDefault();
   if (!userProfile) return;
   setIsUpdating(true);
   try {
     const payload: any = { username: userProfile.username, pin: userProfile.pin };
     if (editName.trim() !== (userProfile.fullName || '')) {
       payload.newName = editName.trim();
     }
     if (editUsername.trim() !== userProfile.username) {
       payload.newUsername = editUsername.trim();
     }
     if (editOldPin && editNewPin) {
       payload.oldPin = editOldPin;
       payload.newPin = editNewPin;
     }
     const res = await fetch('/api/auth/update', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(payload)
     });
     const data = await res.json();
     if (res.ok) {
       showToast(data.message);
       if (onSaveProfile) {
         onSaveProfile(data.userProfile);
       }
       setIsEditingProfile(false);
     } else {
       showToast(data.error || 'Failed to update profile');
     }
   } catch (err) {
     showToast('Network error');
   } finally {
     setIsUpdating(false);
   }
 };`;

let startIdx = code.indexOf('const [isEditingProfile');
let endIdx = code.indexOf('const handleDeleteAccount =');
if(startIdx !== -1 && endIdx !== -1) {
    code = code.substring(0, startIdx) + newCode + '\n\n ' + code.substring(endIdx);
}

const formCode = `<form onSubmit={handleUpdateProfile} className="space-y-4 border-t border-[var(--border-str)] pt-4 mt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[var(--text-primary)]">Username</label>
                    <input type="text" value={editUsername} onChange={e => setEditUsername(e.target.value.replace(/\\s/g, ''))} placeholder="Username" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[var(--text-primary)]">Full Name</label>
                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)} placeholder="Anonymous User" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)]">Change PIN (Optional)</label>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="password" maxLength={4} inputMode="numeric" value={editOldPin} onChange={e => setEditOldPin(e.target.value.replace(/\\D/g, ''))} placeholder="Old PIN" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-center font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                    <input type="password" maxLength={4} inputMode="numeric" value={editNewPin} onChange={e => setEditNewPin(e.target.value.replace(/\\D/g, ''))} placeholder="New PIN" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-center font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button type="button" onClick={() => setIsEditingProfile(false)} className="px-4 py-2.5 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl text-xs font-bold text-[var(--text-primary)] transition">Cancel</button>
                  <button type="submit" disabled={isUpdating || (editOldPin || editNewPin) && (editOldPin.length !== 4 || editNewPin.length !== 4) || editUsername.length < 2} className="flex-1 py-2.5 bg-[var(--accent)] rounded-xl text-xs font-bold text-[var(--text-on-accent)] disabled:opacity-50 transition">
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>`;

let formStart = code.indexOf('<form onSubmit={handleUpdateProfile}');
let formEnd = code.indexOf('</form>');
if (formStart !== -1 && formEnd !== -1) {
    code = code.substring(0, formStart) + formCode + code.substring(formEnd + 7);
}

fs.writeFileSync('src/components/SettingsView.tsx', code);
