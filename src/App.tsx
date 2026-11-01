import React, { useState, useEffect, useCallback, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import Sidebar from './components/Sidebar';
import SearchBar from './components/SearchBar';
import QueueList from './components/QueueList';
import Player from './components/Player';
import PlaylistsView from './components/PlaylistsView';
import ShareDialog from './components/ShareDialog';
import ExploreView from './components/ExploreView';
import ArtistView from './components/ArtistView';
import AlbumView from './components/AlbumView';
import SearchView from './components/SearchView';
import AuthModal from './components/AuthModal';
import DeviceSyncModal from './components/DeviceSyncModal';
import SettingsView from './components/SettingsView';
import { getApiUrl } from './config';
import {
  hydrateStorage,
  saveStorageItem,
  clearAllAppStorage,
  saveExitPlaybackSnapshot,
  getExitPlaybackSnapshot,
  normalizeTrack,
  normalizePlaylist
} from './services/storage';
import { stopHoverPreview, setMainPlayerPlaying } from './services/hoverPreview';
import {
  ListMusic,
  Heart,
  Library,
  Compass,
  Search,
  User as UserIcon,
  LogOut,
  Smartphone,
  Settings,
  Shield
} from 'lucide-react';

export interface ActivityEntry {
  id: string;
  title: string;
  artist: string;
  album?: string;
  artworkUrl?: string;
  previewUrl?: string;
  timestamp: number;
  playedDuration: number;
  totalDuration: number;
  skipped: boolean;
}

export default function App() {
  // Theme Mode: 'light' = Almost White & Emerald Green (Default), 'dark' = Dark Black & Orange
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('musictouch_theme_mode');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    try {
      localStorage.setItem('musictouch_theme_mode', themeMode);
    } catch {}
  }, [themeMode]);

  const [activeTab, setActiveTab] = useState('explore');
  const [currentTrack, setCurrentTrack] = useState<any>(null);
  const [initialPlaybackPosition, setInitialPlaybackPosition] = useState<number>(0);
  const [queue, setQueue] = useState<any[]>([]);
  const [likedSongs, setLikedSongs] = useState<any[]>([]);
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [userHistory, setUserHistory] = useState<ActivityEntry[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  const [sharePlaylist, setSharePlaylist] = useState<any>(null);
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false);

  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('music_token'));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [privacyMode, setPrivacyMode] = useState<boolean>(() => {
    return localStorage.getItem('musictouch_privacy_mode') === 'true';
  });

  const lastBackPressRef = useRef<number>(0);
  const activeTrackTimingRef = useRef<{
    track: any;
    startedAt: number;
    playedSeconds: number;
    duration: number;
  } | null>(null);

  const currentTrackRef = useRef<any>(null);
  const playbackPosRef = useRef<number>(0);
  const queueRef = useRef<any[]>([]);

  useEffect(() => { currentTrackRef.current = currentTrack; }, [currentTrack]);
  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => {
    setMainPlayerPlaying(Boolean(currentTrack && isPlaying));
  }, [currentTrack, isPlaying]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    let mounted = true;
    hydrateStorage().then((data) => {
      if (!mounted) return;
      setLikedSongs(data.likedSongs);
      setPlaylists(data.playlists);
      setUserHistory(data.history);
      setQueue(data.queue);

      if (data.lastTrack) {
        setCurrentTrack(data.lastTrack);
        setInitialPlaybackPosition(data.lastPosition || 0);
        playbackPosRef.current = data.lastPosition || 0;
        setIsPlaying(false);
      } else {
        const syncSnap = getExitPlaybackSnapshot();
        if (syncSnap.lastTrack) {
          setCurrentTrack(syncSnap.lastTrack);
          setInitialPlaybackPosition(syncSnap.lastPosition || 0);
          playbackPosRef.current = syncSnap.lastPosition || 0;
          setIsPlaying(false);
        }
      }
      setStorageReady(true);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const persistCurrentState = () => {
      if (currentTrackRef.current) {
        saveExitPlaybackSnapshot(
          currentTrackRef.current,
          playbackPosRef.current,
          queueRef.current
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistCurrentState();
      }
    };

    const handleBeforeUnload = () => {
      persistCurrentState();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    const capStateListener = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        persistCurrentState();
      }
    });

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      capStateListener.then(h => h.remove()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (showSettingsModal) {
        setShowSettingsModal(false);
        return;
      }
      if (showAuthModal) {
        setShowAuthModal(false);
        return;
      }
      if (showSyncModal) {
        setShowSyncModal(false);
        return;
      }
      if (sharePlaylist) {
        setSharePlaylist(null);
        return;
      }
      if (isPlayerExpanded) {
        setIsPlayerExpanded(false);
        return;
      }
      if (activeTab !== 'explore') {
        setActiveTab('explore');
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        saveExitPlaybackSnapshot(currentTrackRef.current, playbackPosRef.current, queueRef.current);
        CapApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        showToast('Tap back once more if you really want to abandon your music');
      }
    });

    return () => {
      listenerPromise.then(handle => handle.remove()).catch(() => {});
    };
  }, [
    showSettingsModal,
    showAuthModal,
    showSyncModal,
    sharePlaylist,
    isPlayerExpanded,
    activeTab,
    showToast
  ]);

  useEffect(() => {
    if (token) {
      fetch(getApiUrl('/api/auth/me'), {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => (res.ok ? res.json() : Promise.reject('Invalid session')))
        .then(data => {
          setUser(data.user);
          if (data.user.likedSongs?.length) setLikedSongs(data.user.likedSongs.map(normalizeTrack).filter(Boolean));
          if (data.user.playlists?.length) setPlaylists(data.user.playlists.map(normalizePlaylist).filter(Boolean));
          if (data.user.history?.length) setUserHistory(data.user.history.map(normalizeTrack).filter(Boolean));
        })
        .catch(() => {
          setToken(null);
          setUser(null);
          localStorage.removeItem('music_token');
        });
    }
  }, [token]);

  useEffect(() => {
    if (!storageReady) return;
    saveStorageItem('likedSongs', likedSongs);
    saveStorageItem('playlists', playlists);
    saveStorageItem('history', userHistory);
    saveStorageItem('queue', queue);

    if (token && user) {
      fetch(getApiUrl('/api/user/sync'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ likedSongs, playlists, history: userHistory })
      }).catch(() => {});
    }
  }, [likedSongs, playlists, userHistory, queue, token, user, storageReady]);

  useEffect(() => {
    if (!storageReady || !currentTrack) return;
    saveStorageItem('lastTrack', currentTrack);
  }, [currentTrack, storageReady]);

  const handleTogglePrivacyMode = (enabled: boolean) => {
    setPrivacyMode(enabled);
    localStorage.setItem('musictouch_privacy_mode', String(enabled));
    showToast(
      enabled
        ? 'Guilty Pleasure Mode On — Your questionable song choices are now off the record'
        : 'Guilty Pleasure Mode Off — Back to judging your music taste as usual'
    );
  };

  const commitActiveTrackActivity = useCallback(
    (forceCheckSkip = true) => {
      if (privacyMode || !activeTrackTimingRef.current) return;
      const { track, playedSeconds, duration } = activeTrackTimingRef.current;
      if (!track || playedSeconds < 2) return;

      const totalDur = duration > 0 ? duration : 180;
      const ratio = playedSeconds / totalDur;
      const skipped = forceCheckSkip ? playedSeconds < 30 && ratio < 0.4 : false;

      setUserHistory(prev => {
        const existingIdx = prev.findIndex(item => item.id === track.id);
        const entry: ActivityEntry = {
          id: track.id,
          title: track.title,
          artist: track.artist,
          album: track.album,
          artworkUrl: track.artworkUrl,
          previewUrl: track.previewUrl,
          timestamp: Date.now(),
          playedDuration: Math.round(playedSeconds),
          totalDuration: Math.round(totalDur),
          skipped
        };

        if (existingIdx === 0) {
          const updated = [...prev];
          updated[0] = {
            ...updated[0],
            playedDuration: Math.max(updated[0].playedDuration || 0, entry.playedDuration),
            totalDuration: entry.totalDuration,
            skipped: entry.skipped,
            timestamp: Date.now()
          };
          return updated;
        }

        const filtered = prev.filter(item => item.id !== track.id);
        return [entry, ...filtered].slice(0, 60);
      });
    },
    [privacyMode]
  );

  const handlePositionChange = useCallback(
    (playedSeconds: number, duration: number) => {
      playbackPosRef.current = playedSeconds;
      if (storageReady) {
        saveStorageItem('lastPosition', playedSeconds);
        try {
          localStorage.setItem('last_playback_position', String(playedSeconds));
        } catch {}
      }

      if (!activeTrackTimingRef.current && currentTrack) {
        activeTrackTimingRef.current = {
          track: currentTrack,
          startedAt: Date.now(),
          playedSeconds,
          duration
        };
      } else if (activeTrackTimingRef.current) {
        activeTrackTimingRef.current.playedSeconds = Math.max(
          activeTrackTimingRef.current.playedSeconds,
          playedSeconds
        );
        if (duration > 0) {
          activeTrackTimingRef.current.duration = duration;
        }
      }

      if (!privacyMode && currentTrack && playedSeconds >= 2) {
        const totalDur = duration > 0 ? duration : 180;
        setUserHistory(prev => {
          const existingIdx = prev.findIndex(item => item.id === currentTrack.id);
          if (existingIdx === 0) {
            const currentEntry = prev[0];
            if (Math.abs((currentEntry.playedDuration || 0) - Math.round(playedSeconds)) < 2) {
              return prev;
            }
            const updated = [...prev];
            updated[0] = {
              ...currentEntry,
              playedDuration: Math.max(currentEntry.playedDuration || 0, Math.round(playedSeconds)),
              totalDuration: Math.round(totalDur),
              skipped: false
            };
            return updated;
          }
          return prev;
        });
      }
    },
    [storageReady, currentTrack, privacyMode]
  );

  const handleLoginSuccess = (newToken: string, userData: any) => {
    localStorage.setItem('music_token', newToken);
    setToken(newToken);
    setUser(userData);
    if (userData.likedSongs?.length) setLikedSongs(userData.likedSongs.map(normalizeTrack).filter(Boolean));
    if (userData.playlists?.length) setPlaylists(userData.playlists.map(normalizePlaylist).filter(Boolean));
    if (userData.history?.length) setUserHistory(userData.history.map(normalizeTrack).filter(Boolean));
    showToast(`Look who's back: ${userData.username}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('music_token');
    setToken(null);
    setUser(null);
    showToast('Signed out. Your secret playlists are still safe here.');
  };

  const handleSyncSuccess = (data: { likedSongs: any[]; playlists: any[]; history: any[] }) => {
    const newLikes = [...likedSongs];
    (data.likedSongs || []).map(normalizeTrack).filter(Boolean).forEach(song => {
      if (!newLikes.some(s => s.id === song.id)) newLikes.push(song);
    });
    setLikedSongs(newLikes);

    const newPlaylists = [...playlists];
    (data.playlists || []).map(normalizePlaylist).filter(Boolean).forEach(pl => {
      if (!newPlaylists.some(p => p.id === pl.id)) newPlaylists.push(pl);
    });
    setPlaylists(newPlaylists);

    const newHistory = [...userHistory];
    (data.history || []).map(normalizeTrack).filter(Boolean).forEach(h => {
      if (!newHistory.some(item => item.id === h.id)) newHistory.push(h);
    });
    setUserHistory(newHistory.slice(0, 60));
    showToast('Boom. Everything moved over without losing a single beat.');
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedData = params.get('playlist');
    if (sharedData) {
      try {
        const decoded = JSON.parse(atob(sharedData));
        if (decoded && decoded.name && Array.isArray(decoded.tracks)) {
          const cleanPl = normalizePlaylist({ ...decoded, id: Date.now().toString() });
          if (cleanPl) {
            setPlaylists(prev => {
              if (prev.some(p => p.id === decoded.id)) return prev;
              return [...prev, cleanPl];
            });
            setActiveTab('playlists');
          }
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch {}
    }
  }, []);

  const populateAiQueueForTrack = useCallback(async (seedTrack: any) => {
    try {
      const cleanSeed = normalizeTrack(seedTrack) || seedTrack;
      const res = await fetch(getApiUrl('/api/ai/recommendations'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seedTrack: cleanSeed,
          artists: [cleanSeed.artist, ...likedSongs.slice(0, 5).map(s => s.artist)].filter(Boolean),
          tracks: [cleanSeed.title, ...userHistory.slice(0, 5).map(h => h.title)].filter(Boolean),
          genres: [cleanSeed.genre].filter(Boolean),
          likedSongs: likedSongs.slice(0, 15),
          history: userHistory.slice(0, 20)
        })
      });

      if (res.ok) {
        const data = await res.json();
        const rawRecs = Array.isArray(data.recommendations)
          ? data.recommendations
          : Array.isArray(data.songs)
          ? data.songs
          : [];
        const cleanRecs = rawRecs.map(normalizeTrack).filter(Boolean);
        if (cleanRecs.length > 0) {
          const filtered = cleanRecs.filter((t: any) => t.id !== cleanSeed.id);
          setQueue(prev => {
            if (prev.length <= 1) {
              return [cleanSeed, ...filtered];
            }
            const existingIds = new Set(prev.map(item => item.id));
            const uniqueNew = filtered.filter((t: any) => !existingIds.has(t.id));
            return [...prev, ...uniqueNew.slice(0, 12)];
          });
          return;
        }
      }

      const fallbackRes = await fetch(getApiUrl(`/api/recommendations?artist=${encodeURIComponent(cleanSeed.artist)}&track=${encodeURIComponent(cleanSeed.title)}`));
      const fallbackData = await fallbackRes.json();
      if (Array.isArray(fallbackData) && fallbackData.length > 0) {
        const cleanFallback = fallbackData.map(normalizeTrack).filter(Boolean);
        setQueue(prev => (prev.length <= 1 ? [cleanSeed, ...cleanFallback] : prev));
      }
    } catch {}
  }, [likedSongs, userHistory]);

  const handlePlayTrack = (rawTrack: any, customQueue?: any[]) => {
    stopHoverPreview();
    const track = normalizeTrack(rawTrack) || rawTrack;
    if (!track) return;

    if (activeTrackTimingRef.current && activeTrackTimingRef.current.track?.id !== track.id) {
      commitActiveTrackActivity(true);
    }

    setInitialPlaybackPosition(0);
    playbackPosRef.current = 0;
    setCurrentTrack(track);
    setIsPlaying(true);

    const durSec =
      track.duration && track.duration > 1000
        ? Math.round(track.duration / 1000)
        : track.duration || 180;

    activeTrackTimingRef.current = {
      track,
      startedAt: Date.now(),
      playedSeconds: 0,
      duration: durSec
    };

    if (!privacyMode) {
      setUserHistory(prev => {
        const filtered = prev.filter(item => item.id !== track.id);
        const initialEntry: ActivityEntry = {
          id: track.id,
          title: track.title,
          artist: track.artist,
          album: track.album,
          artworkUrl: track.artworkUrl,
          previewUrl: track.previewUrl,
          timestamp: Date.now(),
          playedDuration: 0,
          totalDuration: durSec,
          skipped: false
        };
        return [initialEntry, ...filtered].slice(0, 60);
      });
    }

    if (customQueue && customQueue.length > 0) {
      const cleanQueue = customQueue.map(normalizeTrack).filter(Boolean);
      setQueue(cleanQueue.length > 0 ? cleanQueue : [track]);
    } else {
      const isTrackInQueue = queue.some(t => t.id === track.id);
      if (!isTrackInQueue) {
        setQueue([track]);
        populateAiQueueForTrack(track);
      } else if (queue.length <= 2) {
        populateAiQueueForTrack(track);
      }
    }
  };

  const handleReplaceQueueWithMix = (mixTracks: any[]) => {
    stopHoverPreview();
    const cleanMix = (mixTracks || []).map(normalizeTrack).filter(Boolean);
    if (cleanMix.length === 0) return;

    if (activeTrackTimingRef.current && activeTrackTimingRef.current.track?.id !== cleanMix[0].id) {
      commitActiveTrackActivity(true);
    }

    const firstTrack = cleanMix[0];
    setInitialPlaybackPosition(0);
    playbackPosRef.current = 0;
    setQueue([...cleanMix]);
    setCurrentTrack(firstTrack);
    setIsPlaying(true);

    const durSec =
      firstTrack.duration && firstTrack.duration > 1000
        ? Math.round(firstTrack.duration / 1000)
        : firstTrack.duration || 180;

    activeTrackTimingRef.current = {
      track: firstTrack,
      startedAt: Date.now(),
      playedSeconds: 0,
      duration: durSec
    };

    showToast(`Cleared the old queue and loaded ${cleanMix.length} fresh tracks`);
  };

  const handleAddToQueue = (rawTrack: any) => {
    const track = normalizeTrack(rawTrack) || rawTrack;
    if (!track) return;
    if (!currentTrack) {
      handlePlayTrack(track);
    } else {
      setQueue(prev => {
        if (prev.some(t => t.id === track.id)) return prev;
        return [...prev, track];
      });
      showToast(`Tossed "${track.title}" into your queue`);
    }
  };

  const handleRemoveFromQueue = (index: number) => {
    setQueue(prev => prev.filter((_, i) => i !== index));
  };

  const handleReorderQueue = (startIndex: number, endIndex: number) => {
    setQueue(prev => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      return result;
    });
  };

  const handleNext = () => {
    if (!currentTrack || queue.length === 0) return;
    commitActiveTrackActivity(true);

    const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
    if (currentIndex !== -1 && currentIndex < queue.length - 1) {
      const nextTrack = queue[currentIndex + 1];
      setInitialPlaybackPosition(0);
      playbackPosRef.current = 0;
      setCurrentTrack(nextTrack);
      setIsPlaying(true);
      activeTrackTimingRef.current = {
        track: nextTrack,
        startedAt: Date.now(),
        playedSeconds: 0,
        duration: nextTrack.duration ? Math.round(nextTrack.duration / 1000) : 180
      };

      if (queue.length - (currentIndex + 1) <= 2) {
        populateAiQueueForTrack(nextTrack);
      }
    } else if (queue.length > 0) {
      const nextTrack = queue[0];
      setInitialPlaybackPosition(0);
      playbackPosRef.current = 0;
      setCurrentTrack(nextTrack);
      setIsPlaying(true);
      populateAiQueueForTrack(nextTrack);
    } else {
      setIsPlaying(false);
    }
  };

  const handlePrev = () => {
    if (!currentTrack || queue.length === 0) return;
    commitActiveTrackActivity(true);

    const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
    if (currentIndex > 0) {
      const prevTrack = queue[currentIndex - 1];
      setInitialPlaybackPosition(0);
      playbackPosRef.current = 0;
      setCurrentTrack(prevTrack);
      setIsPlaying(true);
      activeTrackTimingRef.current = {
        track: prevTrack,
        startedAt: Date.now(),
        playedSeconds: 0,
        duration: prevTrack.duration ? Math.round(prevTrack.duration / 1000) : 180
      };
    } else {
      const lastTrack = queue[queue.length - 1];
      setInitialPlaybackPosition(0);
      playbackPosRef.current = 0;
      setCurrentTrack(lastTrack);
      setIsPlaying(true);
    }
  };

  const handleToggleLike = (track: any) => {
    setLikedSongs(prev => {
      const isLiked = prev.some(t => t.id === track.id);
      if (isLiked) {
        return prev.filter(t => t.id !== track.id);
      } else {
        return [track, ...prev];
      }
    });
  };

  const handleCreatePlaylist = (name: string) => {
    const newPlaylist = {
      id: Date.now().toString(),
      name,
      tracks: currentTrack ? [currentTrack] : []
    };
    setPlaylists(prev => [...prev, newPlaylist]);
    showToast(`Created "${name}"`);
  };

  const handleDeletePlaylist = (id: string) => {
    setPlaylists(prev => prev.filter(p => p.id !== id));
  };

  const handleRemoveTrackFromPlaylist = (playlistId: string, trackIndex: number) => {
    setPlaylists(prev =>
      prev.map(p => {
        if (p.id === playlistId) {
          return {
            ...p,
            tracks: p.tracks.filter((_: any, idx: number) => idx !== trackIndex)
          };
        }
        return p;
      })
    );
  };

  const handleSelectArtist = (artistId: string) => {
    setSelectedArtistId(artistId);
    setActiveTab('artist');
  };

  const handleSelectAlbum = (albumId: string) => {
    setSelectedAlbumId(albumId);
    setActiveTab('album');
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      setActiveTab('search');
    } else if (activeTab === 'search') {
      setActiveTab('explore');
    }
  };

  const handleClearActivity = () => {
    setUserHistory([]);
    saveStorageItem('history', []);
    showToast('Evidence wiped. Nobody will ever know you listened to that.');
  };

  const handleClearAllStorage = async () => {
    await clearAllAppStorage();
    setLikedSongs([]);
    setPlaylists([]);
    setUserHistory([]);
    setQueue([]);
    setCurrentTrack(null);
    setIsPlaying(false);
    showToast('Clean slate! Everything has been wiped.');
  };

  const isCurrentLiked = currentTrack ? likedSongs.some(t => t.id === currentTrack.id) : false;

  const mobileNavItems = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'queue', label: 'Queue', icon: ListMusic },
    { id: 'playlists', label: 'Library', icon: Library },
    { id: 'liked', label: 'Liked', icon: Heart }
  ];

  return (
    <div className="flex flex-col h-screen bg-[var(--surface-base)] text-[var(--text-primary)] overflow-hidden font-sans selection:bg-[var(--accent)] selection:text-white transition-colors duration-200">
      {/* Privacy Mode Banner */}
      {privacyMode && (
        <div className="bg-[var(--accent)]/15 border-b border-[var(--accent)]/30 px-4 py-1.5 flex items-center justify-between text-xs z-30">
          <div className="flex items-center space-x-2 text-[var(--accent)] font-mono">
            <Shield className="w-3.5 h-3.5" />
            <span>Guilty Pleasure Mode is ON — Listen to whatever cheesy 2000s pop you want, we aren't taking notes</span>
          </div>
          <button
            onClick={() => handleTogglePrivacyMode(false)}
            className="text-[11px] font-mono underline text-[var(--text-primary)] hover:text-[var(--accent)]"
          >
            Turn Off
          </button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden relative">
        <div className="hidden md:block h-full z-20">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenSync={() => setShowSyncModal(true)}
          />
        </div>

        <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--surface-base)] relative z-10">
          {/* Header */}
          <header className="px-4 md:px-8 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 bg-[var(--surface-base)]/95 backdrop-blur-xl sticky top-0 z-20">
            <div className="flex items-center space-x-2.5 md:hidden shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center shadow-sm">
                <span className="font-bold text-white text-sm tracking-tighter">MT</span>
              </div>
            </div>

            <div className="flex-1 max-w-2xl">
              <SearchBar
                onSearch={handleSearch}
                initialQuery={searchQuery}
                onSelectArtist={handleSelectArtist}
                onSelectAlbum={handleSelectAlbum}
                onPlayTrack={handlePlayTrack}
              />
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setShowSyncModal(true)}
                className="flex items-center space-x-1.5 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] text-[var(--text-primary)] px-3 py-2 rounded-lg text-xs font-medium transition-colors border border-[var(--border-subtle)]"
                title="Move Music to Another Phone or Laptop"
              >
                <Smartphone className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline">Move Devices</span>
              </button>

              <button
                onClick={() => setShowSettingsModal(true)}
                className="p-2 rounded-lg bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors border border-[var(--border-subtle)]"
                title="Controls & Appearance"
              >
                <Settings className="w-4 h-4" />
              </button>

              {user ? (
                <div className="flex items-center space-x-2 bg-[var(--surface-raised)] px-3 py-1.5 rounded-lg border border-[var(--border-subtle)]">
                  <div className="w-5 h-5 rounded-full bg-[var(--accent)] flex items-center justify-center text-white font-bold text-[10px]">
                    {user.username[0].toUpperCase()}
                  </div>
                  <span className="text-xs font-medium text-[var(--text-primary)] hidden sm:inline">
                    {user.username}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="text-[var(--text-secondary)] hover:text-red-500 transition-colors p-0.5"
                    title="Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="flex items-center space-x-1.5 bg-[var(--accent)] hover:opacity-90 text-white font-semibold px-3.5 py-2 rounded-lg text-xs transition-colors shadow-sm"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-36 md:pb-28">
            <div className="max-w-6xl mx-auto">
              {activeTab === 'explore' && (
                <ExploreView
                  onPlayTrack={handlePlayTrack}
                  onReplaceQueueWithMix={handleReplaceQueueWithMix}
                  onAddToQueue={handleAddToQueue}
                  onToggleLike={handleToggleLike}
                  likedSongs={likedSongs}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onSelectAlbum={handleSelectAlbum}
                  onSelectArtist={handleSelectArtist}
                  userHistory={userHistory}
                />
              )}

              {activeTab === 'search' && (
                <SearchView
                  query={searchQuery}
                  onPlayTrack={handlePlayTrack}
                  onAddToQueue={handleAddToQueue}
                  onToggleLike={handleToggleLike}
                  likedSongs={likedSongs}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onSelectArtist={handleSelectArtist}
                  onSelectAlbum={handleSelectAlbum}
                  userHistory={userHistory}
                />
              )}

              {activeTab === 'artist' && selectedArtistId && (
                <ArtistView
                  artistId={selectedArtistId}
                  onBack={() => setActiveTab('explore')}
                  onPlayTrack={handlePlayTrack}
                  onAddToQueue={handleAddToQueue}
                  onToggleLike={handleToggleLike}
                  likedSongs={likedSongs}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onSelectAlbum={handleSelectAlbum}
                />
              )}

              {activeTab === 'album' && selectedAlbumId && (
                <AlbumView
                  albumId={selectedAlbumId}
                  onBack={() => setActiveTab('explore')}
                  onPlayTrack={handlePlayTrack}
                  onAddToQueue={handleAddToQueue}
                  onToggleLike={handleToggleLike}
                  likedSongs={likedSongs}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onSelectArtist={handleSelectArtist}
                />
              )}

              {activeTab === 'queue' && (
                <div>
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="p-2.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-xl border border-[var(--accent)]/20">
                      <ListMusic className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">Up Next</h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Drag songs around if you think you're a better DJ than we are
                      </p>
                    </div>
                  </div>
                  <QueueList
                    queue={queue}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    onPlayTrack={handlePlayTrack}
                    onRemoveFromQueue={handleRemoveFromQueue}
                    onReorderQueue={handleReorderQueue}
                  />
                </div>
              )}

              {activeTab === 'liked' && (
                <div>
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="p-2.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-xl border border-[var(--accent)]/20">
                      <Heart className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">Songs You Actually Liked</h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'} that survived your skip button
                      </p>
                    </div>
                  </div>
                  <QueueList
                    queue={likedSongs}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    onPlayTrack={track => handlePlayTrack(track, likedSongs)}
                    onRemoveFromQueue={index => handleToggleLike(likedSongs[index])}
                  />
                </div>
              )}

              {activeTab === 'playlists' && (
                <div>
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="p-2.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-xl border border-[var(--accent)]/20">
                      <Library className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">Your Playlists</h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        For very specific moods like "Staring Out a Rainy Window"
                      </p>
                    </div>
                  </div>
                  <PlaylistsView
                    playlists={playlists}
                    onCreatePlaylist={handleCreatePlaylist}
                    onDeletePlaylist={handleDeletePlaylist}
                    onSelectPlaylist={playlist => {
                      if (playlist.tracks.length > 0) {
                        handlePlayTrack(playlist.tracks[0], playlist.tracks);
                      }
                    }}
                    onSharePlaylist={playlist => setSharePlaylist(playlist)}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    onPlayTrack={handlePlayTrack}
                    onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
                  />
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Bottom Mobile Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--surface-base)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] z-30 flex justify-around items-center py-2 px-2 pb-safe">
        {mobileNavItems.map(item => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'explore' && (activeTab === 'artist' || activeTab === 'album'));
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center w-16 py-1 rounded-lg transition-colors ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Player */}
      <Player
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onPlayPause={() => setIsPlaying(!isPlaying)}
        onNext={handleNext}
        onPrev={handlePrev}
        onToggleLike={handleToggleLike}
        isLiked={isCurrentLiked}
        onSelectArtist={handleSelectArtist}
        onSelectAlbum={handleSelectAlbum}
        queue={queue}
        onPlayTrack={handlePlayTrack}
        onRemoveFromQueue={handleRemoveFromQueue}
        onReorderQueue={handleReorderQueue}
        initialPosition={initialPlaybackPosition}
        onPositionChange={handlePositionChange}
        isExpanded={isPlayerExpanded}
        onExpandedChange={setIsPlayerExpanded}
      />

      {/* Modals */}
      <ShareDialog
        isOpen={!!sharePlaylist}
        onClose={() => setSharePlaylist(null)}
        playlist={sharePlaylist}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleLoginSuccess}
      />

      <DeviceSyncModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        likedSongs={likedSongs}
        playlists={playlists}
        history={userHistory}
        onSyncSuccess={handleSyncSuccess}
      />

      <SettingsView
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        user={user}
        onOpenAuth={() => {
          setShowSettingsModal(false);
          setShowAuthModal(true);
        }}
        onOpenSync={() => {
          setShowSettingsModal(false);
          setShowSyncModal(true);
        }}
        onLogout={handleLogout}
        activityHistory={userHistory}
        onClearActivity={handleClearActivity}
        onPlayTrack={handlePlayTrack}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        privacyMode={privacyMode}
        onTogglePrivacyMode={handleTogglePrivacyMode}
        onClearAllStorage={handleClearAllStorage}
        likedSongsCount={likedSongs.length}
        playlistsCount={playlists.length}
        onShowToast={showToast}
        themeMode={themeMode}
        onSetThemeMode={setThemeMode}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 md:bottom-24 left-1/2 transform -translate-x-1/2 bg-[var(--surface-elevated)] text-[var(--text-primary)] px-4 py-2.5 rounded-xl shadow-2xl border border-[var(--border-str)] z-50 flex items-center space-x-2 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="w-2 h-2 rounded-full bg-[var(--accent)]" />
          <span className="text-xs font-mono">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
