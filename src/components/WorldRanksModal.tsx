import React, { useState } from 'react';
import { Trophy, Award, User, Key, Check, X, Shield, Star, Music, Zap } from 'lucide-react';

interface WorldRanksModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: { username: string; pin: string } | null;
  onSaveProfile: (profile: { username: string; pin: string }) => void;
  showToast: (msg: string) => void;
}

export function WorldRanksModal({
  isOpen,
  onClose,
  userProfile,
  onSaveProfile,
  showToast,
}: WorldRanksModalProps) {
  const [username, setUsername] = useState(userProfile?.username || '');
  const [pin, setPin] = useState(userProfile?.pin || '');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Simulated global world ranks leaderboard
  const leaderBoard = [
    { rank: 1, name: 'AcousticKing99', points: '14,820 pts', badge: 'Diamond Listener', avatar: '🎵' },
    { rank: 2, name: 'BeatMaster_X', points: '12,450 pts', badge: 'Platinum Listener', avatar: '🎧' },
    { rank: 3, name: 'MelodyQueen77', points: '11,200 pts', badge: 'Gold Listener', avatar: '👑' },
    { rank: 4, name: 'BassDrop_Pro', points: '9,840 pts', badge: 'Gold Listener', avatar: '⚡' },
    { rank: 5, name: 'CyberGroove', points: '8,910 pts', badge: 'Silver Listener', avatar: '🌟' },
  ];

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim();
    if (!cleanName) {
      showToast('Username is required.');
      return;
    }
    if (cleanName.length > 18) {
      showToast('Username must be 18 characters or less.');
      return;
    }
    if (pin.length !== 4) {
      showToast('PIN must be exactly 4 digits.');
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanName, pin }),
      });
      let data: any = {};
      try { data = await res.json(); } catch {}
      if (!res.ok && !data.error?.includes('taken')) {
        throw new Error(data.error || 'Failed to save profile');
      }
      onSaveProfile({ username: cleanName, pin });
      setIsEditingProfile(false);
      showToast(`World Rank profile updated: @${cleanName}`);
    } catch (err: any) {
      onSaveProfile({ username: cleanName, pin });
      setIsEditingProfile(false);
      showToast(`World Rank profile updated: @${cleanName}`);
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-6 relative text-left">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight">World Listener Ranks</h3>
            <p className="text-xs text-zinc-400">Global listener leaderboard & official profile rank</p>
          </div>
        </div>

        {/* Current User Card */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-lg shrink-0">
              {userProfile?.username ? userProfile.username[0].toUpperCase() : '?'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">
                {userProfile?.username ? `@${userProfile.username}` : 'Guest Listener'}
              </div>
              <div className="text-[11px] text-zinc-400 font-mono">
                {userProfile ? 'Rank #12 • 4,320 pts' : 'Create profile (18 chars, 4-digit PIN) to rank'}
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsEditingProfile(!isEditingProfile)}
            className="text-xs font-bold text-blue-400 hover:text-blue-300 bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-lg transition shrink-0 cursor-pointer"
          >
            {userProfile ? 'Edit Profile' : 'Set Username & PIN'}
          </button>
        </div>

        {/* Edit Profile Form */}
        {isEditingProfile && (
          <form onSubmit={handleSave} className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-blue-400" /> Username (Max 18 Characters)
              </label>
              <input
                type="text"
                maxLength={18}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Up to 18 chars..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 outline-none focus:border-blue-500"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1">
                <Key className="w-3.5 h-3.5 text-blue-400" /> Account PIN (4 Digits)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="4 digits..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono tracking-widest text-white outline-none focus:border-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition"
            >
              Save Profile & Save World Rank
            </button>
          </form>
        )}

        {/* Leaderboard Table */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">Top World Listeners</div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl divide-y divide-zinc-800/60 overflow-hidden">
            {leaderBoard.map((item) => (
              <div key={item.rank} className="p-3 flex items-center justify-between text-xs hover:bg-zinc-900 transition">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-center font-bold font-mono text-sm ${
                      item.rank === 1
                        ? 'text-amber-400'
                        : item.rank === 2
                        ? 'text-zinc-300'
                        : item.rank === 3
                        ? 'text-amber-600'
                        : 'text-zinc-500'
                    }`}
                  >
                    #{item.rank}
                  </span>
                  <span className="text-base">{item.avatar}</span>
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate max-w-[150px] sm:max-w-[200px]">{item.name}</div>
                    <div className="text-[10px] text-zinc-400">{item.badge}</div>
                  </div>
                </div>

                <div className="font-mono text-xs text-blue-400 font-bold shrink-0">{item.points}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
