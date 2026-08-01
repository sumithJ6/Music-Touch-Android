const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

code = code.replace(/userProfile\?: { username: string; pin: string } \| null;/, "userProfile?: any | null;\n onSaveProfile?: (profile: any) => void;");
code = code.replace(/activeDevices = \[\],/, "activeDevices = [],\n onSaveProfile,");

const newCode = `
 const [isEditingProfile, setIsEditingProfile] = React.useState(false);
 const [editName, setEditName] = React.useState('');
 const [editOldPin, setEditOldPin] = React.useState('');
 const [editNewPin, setEditNewPin] = React.useState('');
 const [isUpdating, setIsUpdating] = React.useState(false);

 React.useEffect(() => {
   if (userProfile && isEditingProfile) {
     setEditName(userProfile.fullName || '');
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
 };

 const handleDeleteAccount = async () => {
   if (!userProfile) return;
   const p = prompt("Are you sure you want to delete your account? This action cannot be undone. Enter your 4-digit PIN to confirm:");
   if (!p) return;
   if (p !== userProfile.pin) {
     showToast("Incorrect PIN. Account deletion cancelled.");
     return;
   }
   if (!confirm("FINAL WARNING: All your data will be permanently deleted. Continue?")) return;
   
   setIsUpdating(true);
   try {
     const res = await fetch('/api/auth/delete', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ username: userProfile.username, pin: userProfile.pin })
     });
     if (res.ok) {
       showToast("Account deleted successfully.");
       if (onSaveProfile) onSaveProfile(null);
     } else {
       const data = await res.json();
       showToast(data.error || 'Failed to delete account');
     }
   } catch (err) {
     showToast('Network error');
   } finally {
     setIsUpdating(false);
   }
 };
`;

code = code.replace(/const handleQualityChange =/, newCode + '\n const handleQualityChange =');

const profileSection = `
        {/* Account Profile Management */}
        {userProfile && (
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 mb-8">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[var(--accent)]" />
              Account Settings
            </h3>
            
            {!isEditingProfile ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Username</p>
                    <p className="text-sm font-bold text-[var(--text-primary)]">@{userProfile.username}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Full Name</p>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{userProfile.fullName || 'Anonymous User'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button onClick={() => setIsEditingProfile(true)} className="px-4 py-2 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] transition">
                    Edit Profile & PIN
                  </button>
                  <button onClick={handleDeleteAccount} className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold hover:bg-red-500/20 transition ml-auto">
                    Delete Account
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdateProfile} className="space-y-4 border-t border-[var(--border-str)] pt-4 mt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)]">Full Name</label>
                  <input type="text" value={editName} onChange={e => setEditName(e.target.value)} placeholder="Anonymous User" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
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
                  <button type="submit" disabled={isUpdating || (editOldPin || editNewPin) && (editOldPin.length !== 4 || editNewPin.length !== 4)} className="flex-1 py-2.5 bg-[var(--accent)] rounded-xl text-xs font-bold text-[var(--text-on-accent)] disabled:opacity-50 transition">
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
`;

code = code.replace('{/* Privacy & Data Settings */}', profileSection + '\n        {/* Privacy & Data Settings */}');

fs.writeFileSync('src/components/SettingsView.tsx', code);
