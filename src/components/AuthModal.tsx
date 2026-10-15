import React, { useState, useEffect } from 'react';
import { User, Key, Check, X, UserPlus, LogIn, LogOut, ShieldCheck, AlertCircle, RefreshCw, Smartphone, Sparkles, Hash, Music, Search, Trash2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: any | null;
  onSaveProfile: (profile: any | null) => void;
  onSyncComplete?: (data: any) => void;
  showToast: (msg: string) => void;
  onOpenSyncModal?: () => void;
}

function getDeviceName() {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Device';
  if (/android/i.test(ua)) return 'Android Device';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux PC';
  return 'Web Browser';
}

export function AuthModal({
  isOpen,
  onClose,
  userProfile,
  onSaveProfile,
  onSyncComplete,
  showToast,
  onOpenSyncModal,
}: AuthModalProps) {
  const [tab, setTab] = useState<'signup' | 'signin'>('signup');
  const [signUpStep, setSignUpStep] = useState<1 | 2 | 3>(1);

  // Sign Up form state
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPin, setRegPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [showPinInfo, setShowPinInfo] = useState(false);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const [artistSearchQuery, setArtistSearchQuery] = useState('');
  const [artistSearchResults, setArtistSearchResults] = useState<any[]>([]);
  const [isSearchingArtists, setIsSearchingArtists] = useState(false);
  const [selectedArtists, setSelectedArtists] = useState<{name: string, thumbnail?: string}[]>([]);

  const artistSuggestions = [
    { name: 'The Weeknd', thumbnail: 'https://yt3.googleusercontent.com/v_OzJE2N_N8yNfWn41-xG4jX1u0a_60XJtI6g22Y-vN1qUeO9L5X7Lz0VlB3hU8Fw7L3Q_wQ=w120-h120-l90-rj' },
    { name: 'Taylor Swift', thumbnail: 'https://yt3.googleusercontent.com/FjBbnG0x4eT7yY_qVzZ9o2b0X8Y8p9hD_fGfP5-L_pM7Z5Z7_aH6b0Rz2b0Vz6H7V0Z8Z7H0=w120-h120-l90-rj' },
    { name: 'Drake', thumbnail: 'https://yt3.googleusercontent.com/WV_HoovDmMfzKf5H0G4wRau3G728nJ1UXVb2vL0JeMZG59A3uX_ZgQ8BlpI7m9x_QbYXQR2UovgIEAE9=w120-h120-l90-rj' },
    { name: 'Bad Bunny', thumbnail: 'https://yt3.googleusercontent.com/7w27Q3rL7p9W4B0T4Y4Q2_O4z4Q6_T0Q7Q2Q4V4_Q6R6R9Q8Q2Q6Q0Q2Q9R4Q6Q0Q2Q9R4Q6=w120-h120-l90-rj' }
  ];

  useEffect(() => {
    if (!artistSearchQuery.trim()) {
      setArtistSearchResults([]);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      setIsSearchingArtists(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(artistSearchQuery)}&type=artists`);
        if (res.ok) {
          const data = await res.json();
          setArtistSearchResults(data || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsSearchingArtists(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [artistSearchQuery]);

  // Sign In form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  
  const [docView, setDocView] = useState<'none' | 'terms' | 'privacy'>('none');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePinInput, setDeletePinInput] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
                <p>We value your privacy. We collect only the information necessary to provide you with the application's core functionality, such as your username, PIN, and usage data (e.g., listening history, and playlists).</p>
                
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

  if (!isOpen) return null;

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = regUsername.trim();
    if (!cleanName) {
      setError('Please enter a username.');
      return;
    }
    if (cleanName.length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }
    if (cleanName.length > 18) {
      setError('Username must be 18 characters or less.');
      return;
    }
    if (regPin.length !== 4) {
      setError('PIN must be exactly 4 digits.');
      return;
    }
    if (regPin !== confirmPin) {
      setError('PINs do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    const artistsList = selectedArtists.map(a => a.name);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username: cleanName, 
          pin: regPin, 
          fullName: regFullName.trim(), 
          followedArtists: artistsList 
        }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create account.');
      }

      const newProfile = data.userProfile || { username: cleanName, pin: regPin, fullName: regFullName.trim(), followedArtists: artistsList, registrationNumber: 'MT-OFFLINE' };
      onSaveProfile(newProfile);
      showToast(data.message || `Account created! Welcome @${newProfile.username}`);
      setRegUsername('');
      setRegFullName('');
      setSelectedArtists([]);
      setArtistSearchQuery('');
      setRegPin('');
      setConfirmPin('');
      onClose();
    } catch (err: any) {
      // Fallback to local save if network unavailable
      if (err.message && !err.message.includes('taken')) {
        const fallbackProfile = { username: cleanName, pin: regPin, fullName: regFullName.trim(), followedArtists: artistsList, registrationNumber: 'MT-OFFLINE' };
        onSaveProfile(fallbackProfile);
        showToast(`Account created! Welcome @${fallbackProfile.username}`);
        onClose();
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = loginUsername.trim();
    if (!cleanName) {
      setError('Please enter your username.');
      return;
    }
    if (loginPin.length !== 4) {
      setError('PIN must be exactly 4 digits.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanName, pin: loginPin, deviceName: getDeviceName() }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed.');
      }

      const signedProfile = data.userProfile || { username: cleanName, pin: loginPin };
      if (signedProfile.followedArtists && Array.isArray(signedProfile.followedArtists) && signedProfile.followedArtists.length > 0) {
        const existingFollowed = JSON.parse(localStorage.getItem('followedArtists') || '[]');
        const mergedFollowed = [...existingFollowed];
        for (const art of signedProfile.followedArtists) {
          const item = typeof art === 'string' ? { id: art, name: art, thumbnails: [] } : art;
          if (!mergedFollowed.some((e: any) => e.name.toLowerCase() === item.name.toLowerCase())) {
            mergedFollowed.push(item);
          }
        }
        localStorage.setItem('followedArtists', JSON.stringify(mergedFollowed));
        window.dispatchEvent(new Event('followedArtistsUpdated'));
      }
      onSaveProfile(signedProfile);
      if (data.syncData && onSyncComplete) {
        onSyncComplete({ userProfile: signedProfile, ...data.syncData });
      }
      showToast(data.message || `Signed in as @${signedProfile.username}`);
      setLoginUsername('');
      setLoginPin('');
      onClose();
    } catch (err: any) {
      // Fallback to offline check if matches local profile
      if (userProfile && userProfile.username.toLowerCase() === cleanName.toLowerCase()) {
        if (userProfile.pin === loginPin) {
          showToast(`Welcome back, @${userProfile.username}!`);
          onClose();
          return;
        } else {
          setError('Incorrect 4-digit Account PIN.');
        }
      } else {
        setError(err.message || 'Sign in failed. Check username and PIN.');
      }
    } finally {
      setLoading(false);
    }
  };

  
  const handleDeleteAccountInModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    if (!deletePinInput || deletePinInput !== userProfile.pin) {
      setDeleteError("Incorrect 4-digit PIN. Please enter your account PIN to confirm.");
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/auth/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: userProfile.username, pin: deletePinInput })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && data.error) {
        setDeleteError(data.error);
        setIsDeleting(false);
        return;
      }
    } catch (err) {
      console.warn("Delete account network warning", err);
    }
    localStorage.removeItem("userProfile");
    localStorage.removeItem("followedArtists");
    localStorage.removeItem("user_activity_log");
    window.dispatchEvent(new Event("followedArtistsUpdated"));
    onSaveProfile(null);
    setShowDeleteConfirm(false);
    setIsDeleting(false);
    showToast("Account deleted successfully.");
    onClose();
  };

  const handleSignOut = () => {
    onSaveProfile(null);
    showToast('Signed out of Music Touch account.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative text-left my-auto space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[var(--surface-raised)] hover:bg-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/20 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] shrink-0">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight">
              {userProfile ? 'Account Profile' : 'Music Touch Account'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {userProfile ? 'Manage your registered account details' : 'Sign up or sign in to sync your playlists and servers'}
            </p>
          </div>
        </div>

        {/* ALREADY SIGNED IN VIEW */}
        {userProfile ? (
          <div className="space-y-5">
            <div className="bg-[var(--surface-raised)]/90 border border-[var(--border-str)] rounded-2xl p-5 flex items-center gap-4 shadow-inner">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent)] text-[var(--text-primary)] font-extrabold text-2xl flex items-center justify-center shadow-lg shrink-0">
                {userProfile.username[0]?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-[10px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                  Signed-In Active Account
                </div>
                {userProfile.fullName && (
                  <h4 className="text-sm font-bold text-[var(--text-primary)] truncate mt-1">
                    {userProfile.fullName}
                  </h4>
                )}
                <h4 className="text-lg font-bold text-[var(--text-primary)] truncate">
                  @{userProfile.username}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] font-mono">
                  PIN: •••• (4-digit security code)
                </p>
                {userProfile.registrationNumber && (
                  <p className="text-[10px] text-[var(--text-muted)] font-mono mt-1">
                    Reg No: {userProfile.registrationNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {onOpenSyncModal && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenSyncModal();
                  }}
                  className="w-full py-3 px-4 bg-[var(--surface-raised)] hover:bg-[var(--border-str)] border border-[var(--border-str)] text-[var(--text-primary)] hover:text-[var(--text-primary)] text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-[var(--accent)]" />
                  <span>Sync Account to Another Device (PIN / JSON)</span>
                </button>
              )}

              
            {userProfile.followedArtists && userProfile.followedArtists.length > 0 && (
              <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-4 space-y-2">
                <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Followed Artists ({userProfile.followedArtists.length})
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {userProfile.followedArtists.map((a: any, i: number) => {
                    const name = typeof a === 'string' ? a : a.name;
                    return (
                      <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-str)] text-[10px] font-bold text-[var(--text-primary)]">
                        <User className="w-3 h-3 text-[var(--accent)]" /> {name}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
            <button
              onClick={() => { setShowDeleteConfirm(true); setDeletePinInput(''); setDeleteError(null); }}
              className="w-full py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Account Permanently</span>
            </button>
            <button
                onClick={handleSignOut}
                className="w-full py-3 px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Account</span>
              </button>
            </div>
          </div>
        ) : (
          /* NOT SIGNED IN: SIGN UP / SIGN IN FORM */
          <div className="space-y-5">
            {/* Tab Selector */}
            <div className="grid grid-cols-2 bg-[var(--surface-raised)] p-1 rounded-2xl border border-[var(--border-str)] text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setError(null);
                }}
                className={`py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 ${
                  tab === 'signup'
                    ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-md'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Sign Up (New)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setError(null);
                }}
                className={`py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 ${
                  tab === 'signin'
                    ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-md'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In (Existing)</span>
              </button>
            </div>

            {/* Inline Error Message */}
            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* TAB 1: SIGN UP */}
            {tab === 'signup' ? (
              <form onSubmit={(e) => { e.preventDefault(); if(signUpStep === 3) handleSignUpSubmit(e); else setSignUpStep(s => (s + 1) as 2|3); }} className="space-y-4">
                
                {signUpStep === 1 && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <Hash className="w-3.5 h-3.5 text-[var(--accent)]" />
                        Username (2 - 18 Characters)
                      </label>
                      <input
                        type="text"
                        maxLength={18}
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="e.g. MusicLover99"
                        className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                        required
                        autoFocus
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                          4-Digit PIN
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={regPin}
                          onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                          onFocus={() => { if (!localStorage.getItem('hasSeenPinInfo')) setShowPinInfo(true); }}
                          placeholder="••••"
                          className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                          Confirm PIN
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={confirmPin}
                          onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                          placeholder="••••"
                          className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                          required
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-3 pt-2">
                      <label className="flex items-start gap-2.5 cursor-pointer group">
                        <div className="relative flex items-center justify-center mt-0.5">
                          <input type="checkbox" className="peer sr-only" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} required />
                          <div className="w-4 h-4 rounded border border-[var(--border-str)] bg-[var(--surface-raised)] peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] transition"></div>
                          <Check className="w-3 h-3 text-[var(--text-on-accent)] absolute pointer-events-none opacity-0 peer-checked:opacity-100 transition" />
                        </div>
                        <span className="text-[10px] text-[var(--text-secondary)] leading-tight flex-1 group-hover:text-[var(--text-primary)] transition">
                          I agree to the <strong className="cursor-pointer text-[var(--accent)] hover:underline" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDocView('terms'); }}>Terms of Service</strong>. This app is for personal, educational use only.
                        </span>
                      </label>
                      <label className="flex items-start gap-2.5 cursor-pointer group">
                        <div className="relative flex items-center justify-center mt-0.5">
                          <input type="checkbox" className="peer sr-only" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} required />
                          <div className="w-4 h-4 rounded border border-[var(--border-str)] bg-[var(--surface-raised)] peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] transition"></div>
                          <Check className="w-3 h-3 text-[var(--text-on-accent)] absolute pointer-events-none opacity-0 peer-checked:opacity-100 transition" />
                        </div>
                        <span className="text-[10px] text-[var(--text-secondary)] leading-tight flex-1 group-hover:text-[var(--text-primary)] transition">
                          I agree to the <strong className="cursor-pointer text-[var(--accent)] hover:underline" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDocView('privacy'); }}>Privacy Policy</strong>. <em>Important: We are strictly NOT affiliated with YouTube, Google, Spotify, or any other third-party services.</em>
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={!regUsername.trim() || regPin.length !== 4 || confirmPin.length !== 4 || !termsAccepted || !privacyAccepted}
                      className="w-full py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2 mt-4"
                    >
                      Continue
                    </button>
                  </div>
                )}

                {signUpStep === 2 && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                        Full Name (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={50}
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                        autoFocus
                      />
                    </div>
                    
                    <p className="text-[11px] text-[var(--text-muted)] leading-relaxed pt-1">
                      Add a full name to personalize your profile, or leave it blank to stay anonymous.
                    </p>
                    
                    <div className="flex items-center gap-3 mt-4">
                      <button
                        type="button"
                        onClick={() => setSignUpStep(1)}
                        className="py-3.5 px-4 bg-[var(--surface-raised)] border border-[var(--border-str)] text-[var(--text-primary)] hover:bg-[var(--border-str)] font-bold text-xs rounded-xl transition cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
                      >
                        Next Step
                      </button>
                    </div>
                  </div>
                )}

                {signUpStep === 3 && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-[var(--accent)]" />
                        Follow Artists (Optional)
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          value={artistSearchQuery}
                          onChange={(e) => setArtistSearchQuery(e.target.value)}
                          placeholder="Search artists to follow..."
                          className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl pl-10 pr-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                          autoFocus
                        />
                      </div>
                      
                      {selectedArtists.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {selectedArtists.map((artist) => (
                            <div key={artist.name} className="flex items-center gap-1.5 bg-[var(--surface-elevated)] border border-[var(--border-str)] px-2 py-1 rounded-full">
                              {artist.thumbnail ? (
                                <img src={artist.thumbnail} alt="" className="w-4 h-4 rounded-full object-cover bg-[var(--surface-base)]" />
                              ) : (
                                <User className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                              )}
                              <span className="text-[10px] font-bold text-[var(--text-primary)]">{artist.name}</span>
                              <button
                                type="button"
                                onClick={() => setSelectedArtists(selectedArtists.filter(a => a.name !== artist.name))}
                                className="w-4 h-4 flex items-center justify-center hover:bg-[var(--surface-base)] rounded-full transition"
                              >
                                <X className="w-3 h-3 text-[var(--text-muted)] hover:text-[var(--text-primary)]" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {!artistSearchQuery.trim() ? (
                      <div className="space-y-3 pt-2">
                        <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider pl-1">Top Suggestions</p>
                        <div className="grid grid-cols-2 gap-2">
                          {artistSuggestions.map(artist => (
                            <div key={artist.name} className="flex items-center justify-between p-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-str)]">
                              <div className="flex items-center gap-2.5 overflow-hidden">
                                <img src={artist.thumbnail} alt={artist.name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                                <span className="text-xs font-bold text-[var(--text-primary)] truncate">{artist.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!selectedArtists.some(a => a.name === artist.name)) {
                                    setSelectedArtists([...selectedArtists, artist]);
                                  } else {
                                    setSelectedArtists(selectedArtists.filter(a => a.name !== artist.name));
                                  }
                                }}
                                className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold transition border ${
                                  selectedArtists.some(a => a.name === artist.name)
                                    ? 'bg-[var(--surface-base)] text-[var(--text-primary)] border-[var(--border-str)]'
                                    : 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)] hover:bg-[var(--accent-hover)]'
                                }`}
                              >
                                {selectedArtists.some(a => a.name === artist.name) ? 'Following' : 'Follow'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-2">
                        <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider pl-1">
                          {isSearchingArtists ? 'Searching...' : 'Search Results'}
                        </p>
                        
                        {!isSearchingArtists && artistSearchResults.length === 0 && (
                          <p className="text-xs text-[var(--text-muted)] pl-1">No artists found.</p>
                        )}
                        
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {artistSearchResults.map((artist, idx) => {
                            const isFollowing = selectedArtists.some(a => a.name === artist.name);
                            const thumbUrl = artist.thumbnails?.[0]?.url;
                            return (
                              <div key={`${artist.artistId}-${idx}`} className="flex items-center justify-between p-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-str)]">
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                  {thumbUrl ? (
                                    <img src={thumbUrl} alt={artist.name} className="w-8 h-8 rounded-full object-cover shrink-0 bg-[var(--surface-base)]" />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-[var(--surface-base)] flex items-center justify-center shrink-0">
                                      <User className="w-4 h-4 text-[var(--text-muted)]" />
                                    </div>
                                  )}
                                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">{artist.name}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isFollowing) {
                                      setSelectedArtists([...selectedArtists, { name: artist.name, thumbnail: thumbUrl }]);
                                    } else {
                                      setSelectedArtists(selectedArtists.filter(a => a.name !== artist.name));
                                    }
                                  }}
                                  className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold transition border ${
                                    isFollowing
                                      ? 'bg-[var(--surface-base)] text-[var(--text-primary)] border-[var(--border-str)]'
                                      : 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)] hover:bg-[var(--accent-hover)]'
                                  }`}
                                >
                                  {isFollowing ? 'Following' : 'Follow'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => setSignUpStep(2)}
                        className="py-3.5 px-4 bg-[var(--surface-raised)] border border-[var(--border-str)] text-[var(--text-primary)] hover:bg-[var(--border-str)] font-bold text-xs rounded-xl transition cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            Creating Account...
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            Create Account
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            ) : (
              /* TAB 2: SIGN IN */
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                    Username
                  </label>
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Enter registered username..."
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                    4-Digit Account PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !loginUsername.trim() || loginPin.length !== 4}
                  className="w-full py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Verifying Credentials...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      Sign In to Account
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

      </div>
    
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-[var(--surface-base)] border border-red-500/30 w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">Confirm Deletion</h3>
                  <p className="text-xs text-[var(--text-secondary)]">Delete @{userProfile?.username}</p>
                </div>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                This will permanently delete your account, saved preferences, and sync data.
              </p>
              <form onSubmit={handleDeleteAccountInModal} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-[var(--text-primary)] block mb-1">
                    Enter your 4-digit PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    value={deletePinInput}
                    onChange={e => {
                      setDeletePinInput(e.target.value.replace(/\D/g, ''));
                      setDeleteError(null);
                    }}
                    placeholder="••••"
                    className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2 text-center font-mono tracking-widest text-base text-[var(--text-primary)] outline-none focus:border-red-500"
                    autoFocus
                  />
                </div>
                {deleteError && (
                  <p className="text-xs text-red-400 font-medium">{deleteError}</p>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 py-2 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl text-xs font-bold text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isDeleting || deletePinInput.length !== 4}
                    className="flex-1 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/20"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
</div>
  );
}
