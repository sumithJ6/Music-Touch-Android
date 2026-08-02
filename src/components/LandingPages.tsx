import React, { useState } from 'react';
import {  User, Key, Check, ShieldCheck, Music, AlertCircle, RefreshCw, X, ChevronRight, UserPlus, LogIn, FileText, Lock, Sparkles , Globe } from 'lucide-react';

interface LandingPagesProps {
  onEnterApp: () => void;
  onSaveProfile: (profile: any | null) => void;
  showToast: (msg: string) => void;
}

export function LandingPages({ onEnterApp, onSaveProfile, showToast }: LandingPagesProps) {
  const [route, setRoute] = useState<'landing' | 'signup' | 'login' | 'terms' | 'privacy'>('landing');

  // We can borrow state logic from AuthModal
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPin, setRegPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (regPin !== confirmPin) {
      setError("PINs do not match.");
      return;
    }
    if (!termsAccepted || !privacyAccepted) {
      setError("You must accept the Terms and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: regUsername,
          pin: regPin,
          fullName: regFullName,
          followedArtists: [] // Skip artist selection for now to simplify
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || "Account created!");
        onSaveProfile(data.userProfile);
        onEnterApp();
      } else {
        setError(data.error || 'Failed to create account.');
      }
    } catch (err) {
      setError('Network error. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername,
          pin: loginPin
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Logged in successfully!");
        onSaveProfile(data.userProfile);
        onEnterApp();
      } else {
        setError(data.error || 'Invalid credentials.');
      }
    } catch (err) {
      setError('Network error. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

    const TopBar = () => (
    <div className="flex items-center justify-between p-6 sm:px-12 w-full max-w-7xl mx-auto z-50">
      <div className="flex items-center gap-2.5 cursor-pointer group" onClick={() => setRoute('landing')}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent)] to-blue-500 flex items-center justify-center shadow-lg shadow-[var(--accent)]/20 group-hover:scale-105 transition-transform">
          <Music className="w-5 h-5 text-white" />
        </div>
        <span className="font-display font-black text-2xl tracking-tight text-[var(--text-primary)]">Music Touch</span>
      </div>
      <div className="flex items-center gap-4 sm:gap-6">
        {route !== 'login' && <button onClick={() => setRoute('login')} className="text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition">Log In</button>}
        {route !== 'signup' && <button onClick={() => setRoute('signup')} className="text-sm font-bold px-5 py-2.5 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-xl hover:bg-[var(--accent-hover)] transition shadow-md shadow-[var(--accent)]/20">Sign Up</button>}
      </div>
    </div>
  );

  if (route === 'terms') {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans">
        <TopBar />
        <div className="max-w-2xl mx-auto w-full p-6 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <button onClick={() => setRoute('signup')} className="mb-6 text-sm font-bold text-[var(--text-secondary)] flex items-center gap-1 hover:text-[var(--text-primary)] transition">
            <ChevronRight className="w-4 h-4 rotate-180" /> Back to Sign Up
          </button>
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-3xl p-8 space-y-6">
            <h1 className="text-3xl font-black text-[var(--text-primary)] flex items-center gap-3">
              <FileText className="w-8 h-8 text-[var(--accent)]" />
              Terms of Service
            </h1>
            <div className="space-y-4 text-[var(--text-secondary)] leading-relaxed">
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">1. Acceptance of Terms</h3>
              <p>By accessing and using this application, you accept and agree to be bound by the terms and provision of this agreement. This application is designed for personal, educational, and non-commercial use only.</p>
              
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">2. Educational & Personal Use</h3>
              <p>This software is provided "as-is" for educational purposes to demonstrate modern web technologies. You agree not to use it for any illegal, commercial, or unauthorized purpose.</p>
              
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">3. User Accounts</h3>
              <p>When you create an account, you must provide a username and a PIN. You are responsible for maintaining the confidentiality of your PIN. Your local data (playlists, history, cached files) may be synchronized securely using our internal database, but we do not guarantee permanent storage.</p>

              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">4. Intellectual Property</h3>
              <p>All trademarks, service marks, and company names are the property of their respective owners. This app does not claim ownership over the APIs or third-party content accessed through it.</p>
              
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">5. Modification of Terms</h3>
              <p>We reserve the right to modify these terms at any time. Continued use of the application constitutes acceptance of those changes.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (route === 'privacy') {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans">
        <TopBar />
        <div className="max-w-2xl mx-auto w-full p-6 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <button onClick={() => setRoute('signup')} className="mb-6 text-sm font-bold text-[var(--text-secondary)] flex items-center gap-1 hover:text-[var(--text-primary)] transition">
            <ChevronRight className="w-4 h-4 rotate-180" /> Back to Sign Up
          </button>
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-3xl p-8 space-y-6">
            <h1 className="text-3xl font-black text-[var(--text-primary)] flex items-center gap-3">
              <Lock className="w-8 h-8 text-[var(--accent)]" />
              Privacy Policy
            </h1>
            <div className="space-y-4 text-[var(--text-secondary)] leading-relaxed">
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">1. Data Collection & Usage</h3>
              <p>We value your privacy. We collect only the information necessary to provide you with the application's core functionality, such as your username, PIN, and usage data (e.g., listening history, downloaded tracks, and playlists).</p>
              
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">2. No Third-Party Affiliation</h3>
              <p><strong>IMPORTANT DISCLAIMER:</strong> We are strictly NOT affiliated, associated, authorized, endorsed by, or in any way officially connected with YouTube, Google, Spotify, Apple, or any other third-party services. All data sourced is for personal, non-commercial use.</p>
              
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">3. Data Security</h3>
              <p>Your PIN is used to securely encrypt or sync your private data across devices. We implement reasonable security measures, but no system can be 100% secure. You use this application at your own risk.</p>

              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">4. Local Storage & Syncing</h3>
              <p>The application primarily stores your preferences, cached music, and history locally on your device (using IndexedDB and LocalStorage). If you create an account, your settings and keys may be synced to the database solely for your convenience.</p>
              
              <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">5. Account Deletion</h3>
              <p>You have the right to request deletion of your account and all associated data at any time from the Settings panel.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (route === 'login') {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans">
        <TopBar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 animate-in fade-in duration-700">
          <div className="max-w-md w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-3xl p-8 shadow-2xl">
            <h2 className="text-2xl font-black text-[var(--text-primary)] mb-2 text-center">Welcome Back</h2>
            <p className="text-sm text-[var(--text-secondary)] text-center mb-8">Sign in to sync your music and playlists.</p>
            
            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <p className="text-sm text-red-400 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleSignInSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <User className="w-4 h-4 text-[var(--accent)]" />
                  Username
                </label>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Enter username..."
                  className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-[var(--accent)]" />
                  4-Digit Account PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-3.5 text-center text-2xl font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading || !loginUsername.trim() || loginPin.length !== 4}
                className="w-full py-4 mt-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (route === 'signup') {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans">
        <TopBar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 animate-in fade-in duration-700">
          <div className="max-w-md w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-3xl p-8 shadow-2xl">
            <h2 className="text-2xl font-black text-[var(--text-primary)] mb-2 text-center">Create Account</h2>
            <p className="text-sm text-[var(--text-secondary)] text-center mb-8">Join to sync your data across devices securely.</p>
            
            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <p className="text-sm text-red-400 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleSignUpSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Full Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Choose Username
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value.replace(/\s/g, ''))}
                  placeholder="e.g. MusicLover99"
                  className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                  required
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
                    placeholder="••••"
                    className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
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
                    className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3">
                <label className="flex items-start gap-2.5 cursor-pointer group">
                  <div className="relative flex items-center justify-center mt-0.5">
                    <input type="checkbox" className="peer sr-only" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} required />
                    <div className="w-4 h-4 rounded border border-[var(--border-str)] bg-[var(--surface-elevated)] peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] transition"></div>
                    <Check className="w-3 h-3 text-[var(--text-on-accent)] absolute pointer-events-none opacity-0 peer-checked:opacity-100 transition" />
                  </div>
                  <span className="text-xs text-[var(--text-secondary)] leading-tight flex-1 group-hover:text-[var(--text-primary)] transition">
                    I agree to the <strong className="text-[var(--accent)] hover:underline" onClick={(e) => { e.preventDefault(); setRoute('terms'); }}>Terms of Service</strong>. This app is for personal, educational use only.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer group">
                  <div className="relative flex items-center justify-center mt-0.5">
                    <input type="checkbox" className="peer sr-only" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} required />
                    <div className="w-4 h-4 rounded border border-[var(--border-str)] bg-[var(--surface-elevated)] peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] transition"></div>
                    <Check className="w-3 h-3 text-[var(--text-on-accent)] absolute pointer-events-none opacity-0 peer-checked:opacity-100 transition" />
                  </div>
                  <span className="text-xs text-[var(--text-secondary)] leading-tight flex-1 group-hover:text-[var(--text-primary)] transition">
                    I agree to the <strong className="text-[var(--accent)] hover:underline" onClick={(e) => { e.preventDefault(); setRoute('privacy'); }}>Privacy Policy</strong>.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 mt-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

    // default 'landing' view
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-base)] flex flex-col font-sans overflow-x-hidden relative">
      <div className="absolute top-0 left-0 w-full h-[80vh] bg-gradient-to-b from-[var(--accent)]/10 to-transparent pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-[var(--accent)]/15 blur-[150px] rounded-full pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none animate-pulse" style={{ animationDelay: '2s' }} />

      <TopBar />
      
      <div className="flex-1 flex flex-col items-center p-6 pt-16 sm:pt-24 z-10">
        <div className="text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold mb-8">
            <Sparkles className="w-4 h-4" />
            <span>Now with Device Sync</span>
          </div>
          <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tighter text-[var(--text-primary)] mb-6 font-display leading-[1.1]">
            Your Personal <br className="hidden sm:block" />
            <span className="text-[var(--accent)] bg-clip-text text-transparent bg-gradient-to-r from-[var(--accent)] to-blue-500">Music Arena.</span>
          </h1>
          <p className="text-lg sm:text-xl md:text-2xl text-[var(--text-secondary)] max-w-3xl mx-auto mb-12 leading-relaxed">
            Listen to any track, cache it offline for seamless playback, and synchronize your playlists across devices with absolute privacy.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-xl mx-auto">
            <button 
              onClick={() => setRoute('signup')}
              className="w-full sm:w-auto px-8 py-4 bg-[var(--accent)] text-[var(--text-on-accent)] font-bold text-lg rounded-2xl hover:scale-105 hover:bg-[var(--accent-hover)] transition-all shadow-xl shadow-[var(--accent)]/25 flex items-center justify-center gap-2"
            >
              Create Free Account <ChevronRight className="w-5 h-5" />
            </button>
            
            <button 
              onClick={() => onEnterApp()}
              className="w-full sm:w-auto px-8 py-4 bg-[var(--surface-raised)] border border-[var(--border-str)] text-[var(--text-primary)] font-bold text-lg rounded-2xl hover:scale-105 hover:bg-[var(--surface-elevated)] transition-all flex items-center justify-center gap-2"
            >
              Anonymous Mode <User className="w-5 h-5" />
            </button>
          </div>
          
          <p className="mt-6 text-sm text-[var(--text-muted)] flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Anonymous mode keeps your data local only.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-24 mb-16 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300 fill-mode-both">
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl hover:border-[var(--accent)]/50 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center mb-6">
              <Music className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">Unlimited Music</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">Search and play any track, album, or artist instantly. Your entire music world in one place.</p>
          </div>
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl hover:border-[var(--accent)]/50 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-6">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">Device Sync</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">Create an account to securely sync your playlists and history across all your devices.</p>
          </div>
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl hover:border-[var(--accent)]/50 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-6">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">Total Privacy</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">Built with privacy in mind. Cache your music locally and optionally sync securely.</p>
          </div>
        </div>
        {/* Public Servers Section */}
        <div className="w-full max-w-5xl mx-auto mt-8 mb-24 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-500 fill-mode-both">
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-8 rounded-3xl">
            <h3 className="text-2xl font-black text-[var(--text-primary)] mb-6 flex items-center gap-2">
              <Globe className="w-6 h-6 text-[var(--accent)]" />
              Public Servers
            </h3>
            <p className="text-[var(--text-secondary)] mb-6 leading-relaxed">
              Experiencing a slow connection or playback buffering? Connect to a public server closer to your region for a faster and smoother experience.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { name: 'Server 1 (Global)', url: 'https://musictouchserver1.onrender.com' },
                { name: 'Server 2 (India)', url: 'https://musictouchindia.onrender.com' },
                { name: 'Server 3 (USA)', url: 'https://musictouchusa.onrender.com' },
                { name: 'Server 4 (Singapore)', url: 'https://musictouchsingapore.onrender.com' },
                { name: 'Server 5 (Europe)', url: 'https://musictoucheurope.onrender.com' },
              ].map(server => (
                <button
                  key={server.url}
                  onClick={() => window.location.href = server.url}
                  className="p-4 bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 transition-colors flex flex-col gap-2 items-start text-left group cursor-pointer"
                >
                  <span className="flex items-center gap-2 font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                    {server.name}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] font-mono truncate w-full">{server.url.replace('https://', '')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
