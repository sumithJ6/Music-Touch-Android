import { Toast } from './components/Toast';
import { getArtistName } from './utils';
import { logAction, getActions } from './tracking';
import { TrackList } from './components/TrackList';
import { Sparkles, Heart, Smartphone, X } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { Player } from './components/Player';
import { QueueList } from './components/QueueList';
import { PlaylistsView } from './components/PlaylistsView';
import { ExploreView } from './components/ExploreView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { AlbumView } from './components/AlbumView';
import { ArtistView } from './components/ArtistView';
import { ShareDialog } from './components/ShareDialog';
import { AdminView } from './components/AdminView';
import { PrivacyPolicyView, TermsView } from './components/LegalViews';
import { DeviceSyncModal } from './components/DeviceSyncModal';
import { AuthModal } from './components/AuthModal';
import { LandingPages } from './components/LandingPages';
import { YTSong, YTPlaylist, ActivityLogItem } from './types';
import { StorageService } from './services/storage';

function normalizeTrackText(str?: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSameTrack(a?: YTSong | null, b?: YTSong | null): boolean {
  if (!a || !b) return false;
  const idA = a.videoId ? String(a.videoId).trim() : '';
  const idB = b.videoId ? String(b.videoId).trim() : '';
  if (idA && idB && idA === idB) return true;

  const nameA = normalizeTrackText(a.name);
  const nameB = normalizeTrackText(b.name);
  const artistA = normalizeTrackText(getArtistName(a.artist));
  const artistB = normalizeTrackText(getArtistName(b.artist));
  if (nameA && nameB && nameA === nameB && artistA && artistB && artistA === artistB) {
    return true;
  }
  return false;
}

function deduplicateHistory(items: ActivityLogItem[], repairLegacy: boolean = false): ActivityLogItem[] {
  if (!Array.isArray(items)) return [];
  const result: ActivityLogItem[] = [];
  let lastSavedPos = 0;
  if (repairLegacy) {
    try {
      lastSavedPos = parseFloat(localStorage.getItem('last_playback_position') || '0') || 0;
    } catch {}
  }

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    if (!item || !item.song || (!item.song.videoId && !item.song.name)) continue;
    const alreadyExists = result.some(existing => isSameTrack(existing.song, item.song));
    if (!alreadyExists) {
      let totalDuration =
        typeof item.totalDuration === 'number' && !isNaN(item.totalDuration) && item.totalDuration > 0
          ? Math.round(item.totalDuration)
          : item.song.duration && item.song.duration > 0
          ? Math.round(item.song.duration)
          : 0;
      let playedDuration =
        typeof item.playedDuration === 'number' && !isNaN(item.playedDuration) && item.playedDuration >= 0
          ? Math.round(item.playedDuration)
          : 0;

      if (repairLegacy) {
        if (totalDuration <= 0) {
          totalDuration = 180;
        }
        if (playedDuration <= 0 && !item.skipped) {
          if (result.length === 0 && lastSavedPos > 0) {
            playedDuration = Math.min(Math.round(lastSavedPos), totalDuration);
          } else if (result.length > 0) {
            playedDuration = totalDuration;
          }
        }
      }

      if (totalDuration > 0 && playedDuration > totalDuration) {
        playedDuration = totalDuration;
      }

      result.push({
        ...item,
        playedDuration,
        totalDuration,
        skipped: Boolean(item.skipped),
      });
    }
    if (result.length >= 50) break;
  }
  return result;
}

export default function App() {
  // Spec #4: Zero-Click Instant Launch directly on `explore` with `enteredApp: true`
  const [enteredApp, setEnteredApp] = useState(true);
  const [userProfile, setUserProfile] = useState<{
    username: string;
    pin?: string;
    fullName?: string;
    sessionToken?: string;
  } | null>(() => {
    try {
      const stored = localStorage.getItem('userProfile');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [shareState, setShareState] = useState<{
    isOpen: boolean;
    type: 'track' | 'album' | 'artist';
    track?: YTSong;
    id?: string;
    name?: string;
    artist?: string;
  }>({ isOpen: false, type: 'track' });
  const [newTrackPlaylistName, setNewTrackPlaylistName] = useState('');
  const [newTrackPlaylistDesc, setNewTrackPlaylistDesc] = useState('');

  const [radioTracks, setRadioTracks] = useState<{ title: string; tracks: YTSong[] } | null>(null);
  const [viewMode, setViewMode] = useState<
    | 'explore'
    | 'search'
    | 'liked'
    | 'queue'
    | 'history'
    | 'playlists'
    | 'settings'
    | 'album'
    | 'artist'
    | 'admin'
    | 'radio'
  >('explore');

  const [currentTrack, setCurrentTrack] = useState<YTSong | null>(() => {
    try {
      const stored = localStorage.getItem('last_played_track');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const currentTrackRef = useRef<YTSong | null>(currentTrack);
  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  const [initialPosition, setInitialPosition] = useState<number>(() => {
    try {
      return parseFloat(localStorage.getItem('last_playback_position') || '0') || 0;
    } catch {
      return 0;
    }
  });

  // Restore in paused state on startup so user can resume from exact timestamp
  const [isPlaying, setIsPlaying] = useState(false);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);

  const [queue, setQueue] = useState<YTSong[]>([]);
  const queueRef = useRef<YTSong[]>(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string>('');
  const [selectedAlbumArtist, setSelectedAlbumArtist] = useState<string>('');
  const [history, setHistory] = useState<ActivityLogItem[]>([]);
  const historyRef = useRef<ActivityLogItem[]>(history);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  const lastPositionRef = useRef<number>(initialPosition > 0 ? initialPosition : 0);
  const accumulatedPlayedRef = useRef<number>(initialPosition > 0 ? initialPosition : 0);
  const activeDurationRef = useRef<number>(currentTrack?.duration || 0);
  const trackCompletedNaturallyRef = useRef<boolean>(false);

  const [likedSongsMeta, setLikedSongsMeta] = useState<{ name: string; description: string }>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('likedSongsMeta') || '{"name":"Liked Songs","description":"Your favorite tracks"}'
      );
    } catch {
      return { name: 'Liked Songs', description: 'Your favorite tracks' };
    }
  });
  const [likedSongs, setLikedSongs] = useState<YTSong[]>([]);
  const [playlists, setPlaylists] = useState<YTPlaylist[]>([]);
  const [storageHydrated, setStorageHydrated] = useState(false);

  const [privacyMode, setPrivacyMode] = useState(false);
  const [createPlaylistTrack, setCreatePlaylistTrack] = useState<YTSong | null>(null);
  const [isQueueVisible, setIsQueueVisible] = useState(false);
  const [volume, setVolume] = useState(1);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);

  const [autoQueueEnabled, setAutoQueueEnabled] = useState<boolean>(() => {
    return localStorage.getItem('auto_queue_enabled') !== 'false';
  });
  const [aiEnabled, setAiEnabled] = useState<boolean>(() => {
    return localStorage.getItem('auto_queue_enabled') !== 'false';
  });

  const handleSetAutoQueue = (enabled: boolean) => {
    setAutoQueueEnabled(enabled);
    setAiEnabled(enabled);
    localStorage.setItem('auto_queue_enabled', String(enabled));
  };

  const [exploreConfig, setExploreConfig] = useState<{
    isBlank: boolean;
    bgUrl: string;
    bgColor: string;
    showRecommendations: boolean;
  }>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('explore_config') ||
          '{"isBlank":false,"bgUrl":"","bgColor":"","showRecommendations":true}'
      );
    } catch {
      return { isBlank: false, bgUrl: '', bgColor: '', showRecommendations: true };
    }
  });

  useEffect(() => {
    localStorage.setItem('explore_config', JSON.stringify(exploreConfig));
  }, [exploreConfig]);

  // Spec #3 & #5: Migrate localStorage -> IndexedDB via LocalForage and hydrate state on startup
  useEffect(() => {
    let active = true;
    (async () => {
      await StorageService.migrateFromLocalStorage();
      const [idbPlaylists, idbLiked, idbHistory, idbQueue, idbLastTrack, idbLastPos] = await Promise.all([
        StorageService.getPlaylists(),
        StorageService.getLikedSongs(),
        StorageService.getHistory(),
        StorageService.getQueue(),
        StorageService.getLastTrack(),
        StorageService.getLastPosition(),
      ]);

      if (!active) return;

      if (idbPlaylists.length > 0) setPlaylists(idbPlaylists);
      if (idbLiked.length > 0) setLikedSongs(idbLiked);
      if (idbHistory.length > 0) setHistory(deduplicateHistory(idbHistory, true));
      if (idbQueue.length > 0) setQueue(idbQueue);

      if (idbLastTrack && !currentTrackRef.current) {
        setCurrentTrack(idbLastTrack);
      }
      if (typeof idbLastPos === 'number' && idbLastPos > 0) {
        setInitialPosition(idbLastPos);
        lastPositionRef.current = idbLastPos;
        accumulatedPlayedRef.current = idbLastPos;
      }

      setStorageHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Persist collections to IndexedDB via StorageService once hydrated
  useEffect(() => {
    if (!storageHydrated || privacyMode) return;
    StorageService.setQueue(queue);
  }, [queue, privacyMode, storageHydrated]);

  useEffect(() => {
    if (!storageHydrated || privacyMode) return;
    StorageService.setHistory(history);
  }, [history, privacyMode, storageHydrated]);

  useEffect(() => {
    if (!storageHydrated || privacyMode) return;
    StorageService.setPlaylists(playlists);
  }, [playlists, privacyMode, storageHydrated]);

  useEffect(() => {
    if (!storageHydrated || privacyMode) return;
    StorageService.setLikedSongs(likedSongs);
  }, [likedSongs, privacyMode, storageHydrated]);

  useEffect(() => {
    if (!storageHydrated || privacyMode) return;
    if (currentTrack) {
      StorageService.setLastTrack(currentTrack);
    }
  }, [currentTrack, privacyMode, storageHydrated]);

  // Spec #5: Persist last_played_track, last_playback_position, and queue on backgrounding / exit
  useEffect(() => {
    const persistPlaybackSnapshot = () => {
      if (privacyMode) return;
      const track = currentTrackRef.current;
      const pos = lastPositionRef.current;
      const q = queueRef.current;
      if (track) {
        StorageService.setLastTrack(track);
      }
      if (typeof pos === 'number' && !isNaN(pos) && pos >= 0) {
        StorageService.setLastPosition(pos);
      }
      if (Array.isArray(q)) {
        StorageService.setQueue(q);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistPlaybackSnapshot();
      }
    };

    window.addEventListener('beforeunload', persistPlaybackSnapshot);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let appStateSub: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        persistPlaybackSnapshot();
      }
    })
      .then(sub => {
        appStateSub = sub;
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('beforeunload', persistPlaybackSnapshot);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      appStateSub?.remove().catch(() => {});
    };
  }, [privacyMode]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActiveTab, setSearchActiveTab] = useState('all');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [selectedArtistName, setSelectedArtistName] = useState<string>('');
  const [viewPlaylistsMode, setViewPlaylistsMode] = useState<'list' | 'detail'>('list');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  // Spec #2: Capacitor Native Hardware Back Button with 4-tier hierarchical stack & 2s double-tap exit
  const backStackStateRef = useRef({
    isAuthModalOpen,
    isSyncModalOpen,
    isShareOpen: shareState.isOpen,
    hasCreatePlaylistModal: Boolean(createPlaylistTrack),
    isNowPlayingOpen,
    isQueueVisible,
    viewMode,
  });

  useEffect(() => {
    backStackStateRef.current = {
      isAuthModalOpen,
      isSyncModalOpen,
      isShareOpen: shareState.isOpen,
      hasCreatePlaylistModal: Boolean(createPlaylistTrack),
      isNowPlayingOpen,
      isQueueVisible,
      viewMode,
    };
  }, [
    isAuthModalOpen,
    isSyncModalOpen,
    shareState.isOpen,
    createPlaylistTrack,
    isNowPlayingOpen,
    isQueueVisible,
    viewMode,
  ]);

  const lastBackTapRef = useRef<number>(0);

  useEffect(() => {
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    CapApp.addListener('backButton', () => {
      const st = backStackStateRef.current;

      // 1. Dismiss any open modal (Auth, Sync, Share, CreatePlaylist)
      if (st.isAuthModalOpen) {
        setIsAuthModalOpen(false);
        return;
      }
      if (st.isSyncModalOpen) {
        setIsSyncModalOpen(false);
        return;
      }
      if (st.isShareOpen) {
        setShareState(prev => ({ ...prev, isOpen: false }));
        return;
      }
      if (st.hasCreatePlaylistModal) {
        setCreatePlaylistTrack(null);
        return;
      }

      // 2. If full-screen Now Playing drawer is open, collapse it to mini-player without pausing playback
      if (st.isNowPlayingOpen) {
        setIsNowPlayingOpen(false);
        return;
      }

      // 3. If Queue side-drawer or a sub-view (Settings, Album, Artist, Search, Queue, Playlists, etc.) is open, return to Explore
      if (st.isQueueVisible) {
        setIsQueueVisible(false);
        return;
      }
      if (st.viewMode !== 'explore') {
        setViewMode('explore');
        return;
      }

      // 4. Already on root Explore tab: require double-tap within 2 seconds to exit
      const now = Date.now();
      if (now - lastBackTapRef.current < 2000) {
        CapApp.exitApp();
      } else {
        lastBackTapRef.current = now;
        showToast('Press back again within 2s to exit MusicTouch');
      }
    })
      .then(handle => {
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      listenerHandle?.remove().catch(() => {});
    };
  }, []);

  const handleToggleLike = (track: YTSong) => {
    setLikedSongs(prev => {
      const isLiked = prev.some(t => t.videoId === track.videoId);
      let next: YTSong[];
      if (isLiked) {
        next = prev.filter(t => t.videoId !== track.videoId);
        showToast('Removed from Liked Songs');
      } else {
        next = [track, ...prev];
        showToast('Added to Liked Songs');
      }
      StorageService.setLikedSongs(next);
      return next;
    });
  };

  useEffect(() => {
    let interval: any;
    if (sleepSecondsLeft !== null && sleepSecondsLeft > 0) {
      interval = setInterval(() => {
        setSleepSecondsLeft(prev => {
          if (prev !== null && prev <= 1) {
            setIsPlaying(false);
            setSleepTimerOption(0);
            return null;
          }
          return prev !== null ? prev - 1 : null;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [sleepSecondsLeft]);

  useEffect(() => {
    if (privacyMode && !['search', 'settings'].includes(viewMode)) {
      setViewMode('search');
    }
  }, [privacyMode, viewMode]);

  const [handedness, setHandedness] = useState<'right' | 'left'>(() => {
    return (localStorage.getItem('app_handedness') as 'right' | 'left') || 'right';
  });

  const handleSetHandedness = (mode: 'right' | 'left') => {
    setHandedness(mode);
    localStorage.setItem('app_handedness', mode);
    showToast(mode === 'left' ? 'Left-handed reachability enabled' : 'Right-handed mode enabled');
  };

  useEffect(() => {
    logAction('tab', viewMode);
  }, [viewMode]);

  // Continuous Auto-Queue (maintains at least 10 upcoming songs when enabled)
  useEffect(() => {
    let active = true;
    const fetchAutoQueue = async () => {
      if (autoQueueEnabled && queue.length < 10 && currentTrack) {
        try {
          let customAi: any = undefined;
          try {
            const savedAi = localStorage.getItem('userAiConfig');
            if (savedAi) customAi = JSON.parse(savedAi);
          } catch {}

          const seedTrack = queue.length > 0 ? queue[queue.length - 1] : currentTrack;
          const seedArtist = getArtistName(seedTrack.artist) || getArtistName(currentTrack.artist) || 'Top Hits';

          const [radioRes, recRes, aiMixRes] = await Promise.all([
            fetch(`/api/radio?track=${encodeURIComponent(seedTrack.name)}&artist=${encodeURIComponent(seedArtist)}`)
              .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
              .catch(() => null),
            aiEnabled
              ? fetch('/api/recommend', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    aiEnabled,
                    customAi,
                    history: history.slice(0, 10),
                    queue: queue.slice(0, 5),
                    currentTrack,
                    recentActions: Array.isArray(getActions()) ? getActions().slice(0, 15) : [],
                  }),
                })
                  .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
                  .catch(() => null)
              : Promise.resolve(null),
            aiEnabled
              ? fetch('/api/ai/recommendations', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    activityLog: history.slice(0, 20),
                    customConfig: customAi,
                  }),
                })
                  .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
                  .catch(() => null)
              : Promise.resolve(null),
          ]);

          if (!active) return;

          const candidatePool: YTSong[] = [];
          if (recRes?.song) candidatePool.push(recRes.song);
          if (Array.isArray(aiMixRes?.songs)) candidatePool.push(...aiMixRes.songs);
          if (Array.isArray(radioRes?.results)) candidatePool.push(...radioRes.results);

          if (candidatePool.length < 12) {
            const expRes = await fetch('/api/explore')
              .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
              .catch(() => null);
            if (Array.isArray(expRes?.results)) {
              candidatePool.push(...expRes.results.filter((t: any) => t.type === 'SONG'));
            }
          }

          if (!active || candidatePool.length === 0) return;

          setQueue(prev => {
            if (prev.length >= 10) return prev;
            const existingIds = new Set(prev.map(q => q.videoId));
            const existingNames = new Set(prev.map(q => q.name.toLowerCase()));
            if (currentTrack) {
              existingIds.add(currentTrack.videoId);
              existingNames.add(currentTrack.name.toLowerCase());
            }

            const additions: YTSong[] = [];
            for (const item of candidatePool) {
              if (!item || !item.videoId || !item.name) continue;
              const normName = item.name.toLowerCase();
              if (existingIds.has(item.videoId) || existingNames.has(normName)) continue;
              existingIds.add(item.videoId);
              existingNames.add(normName);
              additions.push(item);
              if (prev.length + additions.length >= 15) break;
            }

            return additions.length > 0 ? [...prev, ...additions] : prev;
          });
        } catch {}
      }
    };

    const timeout = setTimeout(fetchAutoQueue, 600);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [queue.length, currentTrack, autoQueueEnabled, aiEnabled]);

  useEffect(() => {
    if (searchQuery) logAction('search', searchQuery);
  }, [searchQuery]);

  const handleEnterApp = () => {
    setEnteredApp(true);
    localStorage.setItem('enteredApp', 'true');
  };

  const getLocalStateData = () => {
    return {
      queue,
      history,
      playlists,
      likedSongs,
      userProfile,
      privacyMode,
      aiEnabled: autoQueueEnabled,
      sleepTimerOption,
    };
  };

  const handleSyncComplete = (data: any) => {
    if (data.queue) {
      setQueue(data.queue);
      StorageService.setQueue(data.queue);
    }
    if (data.history) {
      const deduped = deduplicateHistory(data.history, true);
      setHistory(deduped);
      StorageService.setHistory(deduped);
    }
    if (data.playlists) {
      setPlaylists(data.playlists);
      StorageService.setPlaylists(data.playlists);
    }
    if (data.likedSongs) {
      setLikedSongs(data.likedSongs);
      StorageService.setLikedSongs(data.likedSongs);
    }
    if (data.userProfile !== undefined) setUserProfile(data.userProfile);
    if (data.privacyMode !== undefined) setPrivacyMode(data.privacyMode);
    if (data.aiEnabled !== undefined) handleSetAutoQueue(Boolean(data.aiEnabled));
    if (data.sleepTimerOption !== undefined) setSleepTimerOption(data.sleepTimerOption);

    showToast('Device sync completed!');
    setIsSyncModalOpen(false);
  };

  const handleSaveProfile = (profile: any) => {
    if (profile) {
      const { pin, pinHash, ...safeProfile } = profile;
      setUserProfile(safeProfile);
      localStorage.setItem('userProfile', JSON.stringify(safeProfile));
    } else {
      setUserProfile(null);
      localStorage.removeItem('userProfile');
    }
  };

  useEffect(() => {
    const handleOpenShare = (e: Event) => {
      const custom = e as CustomEvent;
      if (custom.detail) {
        setShareState({
          isOpen: true,
          type: custom.detail.type || 'track',
          track: custom.detail.track,
          id: custom.detail.id,
          name: custom.detail.name,
          artist: custom.detail.artist,
        });
      }
    };
    window.addEventListener('openShare', handleOpenShare);
    return () => window.removeEventListener('openShare', handleOpenShare);
  }, []);

  // URL Sync Logic
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const initialView = params.get('view');
    if (initialView) setViewMode(initialView as any);

    const urlArtist = params.get('artist');
    if (urlArtist) {
      setSelectedArtistId(urlArtist);
      setViewMode('artist');
    }

    const urlAlbum = params.get('album');
    if (urlAlbum) {
      setSelectedAlbumId(urlAlbum);
      const urlAlbumTitle = params.get('albumTitle');
      const urlAlbumArtist = params.get('albumArtist');
      if (urlAlbumTitle) setSelectedAlbumTitle(urlAlbumTitle);
      if (urlAlbumArtist) setSelectedAlbumArtist(urlAlbumArtist);
      setViewMode('album');
    }

    const urlSong = params.get('play') || params.get('v');
    if (
      urlSong &&
      (!currentTrackRef.current || String(currentTrackRef.current.videoId).trim() !== String(urlSong).trim())
    ) {
      fetch(`/api/song/${encodeURIComponent(urlSong)}`)
        .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
        .then(data => {
          if (data && !data.error) {
            handlePlayTrack(data);
          }
        })
        .catch(() => {});
    }

    const urlSearch = params.get('q');
    if (urlSearch) {
      setSearchQuery(urlSearch);
      setViewMode('search');
    }

    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search);
      const v = p.get('view') || 'explore';
      setViewMode(v as any);

      const a = p.get('artist');
      if (a) {
        setSelectedArtistId(a);
        setViewMode('artist');
      }

      const al = p.get('album');
      if (al) {
        setSelectedAlbumId(al);
        setViewMode('album');
      }

      const sq = p.get('q');
      if (sq) {
        setSearchQuery(sq);
        setViewMode('search');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (viewMode !== 'explore' && viewMode !== 'artist' && viewMode !== 'album' && viewMode !== 'search') {
      params.set('view', viewMode);
    }

    if (viewMode === 'artist' && selectedArtistId) {
      params.set('artist', selectedArtistId);
    } else if (viewMode === 'album' && selectedAlbumId) {
      params.set('album', selectedAlbumId);
    } else if (viewMode === 'search') {
      params.set('view', 'search');
      if (searchQuery) params.set('q', searchQuery);
    }

    if (currentTrack) {
      params.set('play', currentTrack.videoId);
    }

    const searchString = params.toString();
    const newUrl = searchString ? `${window.location.pathname}?${searchString}` : window.location.pathname;

    if (window.location.search !== `?${searchString}` && !(window.location.search === '' && searchString === '')) {
      window.history.replaceState(null, '', newUrl);
    } else if (params.toString() === '' && window.location.search !== '') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [viewMode, selectedArtistId, selectedAlbumId, currentTrack, searchQuery]);

  const handleCreatePlaylistWithTrack = (t: YTSong) => {
    setCreatePlaylistTrack(t);
  };

  const submitCreatePlaylistWithTrack = (name: string, description?: string) => {
    if (!createPlaylistTrack) return;
    const id = 'local_' + Date.now().toString();
    setPlaylists(prev => [
      ...prev,
      { id, name: name || 'New Playlist', description, songs: [createPlaylistTrack], createdAt: Date.now(), isLocal: true },
    ]);
    showToast(`Playlist "${name}" created with ${createPlaylistTrack.name}`);
    setCreatePlaylistTrack(null);
  };

  const handleCreatePlaylistWithTracks = (name: string, description: string | undefined, tracks: YTSong[]) => {
    const id = 'local_' + Date.now().toString();
    setPlaylists(prev => [...prev, { id, name, description, songs: tracks, createdAt: Date.now(), isLocal: true }]);
    showToast(`Created playlist: ${name}`);
  };

  // Spec #6: Dynamic Activity Tracking & Skip Detection (< 30s or < 40% completion)
  const handlePlayTrack = (track: YTSong, autoQueue: boolean = true, endedNaturally: boolean = false) => {
    if (!track || (!track.videoId && !track.name)) return;

    const previousTrack = currentTrackRef.current;
    const isContinuingSameTrack = Boolean(previousTrack && isSameTrack(previousTrack, track));
    const prevPlayed = Math.round(accumulatedPlayedRef.current);
    const prevTotal = Math.round(activeDurationRef.current || previousTrack?.duration || 0);
    const wasPrevCompleted = endedNaturally || trackCompletedNaturallyRef.current;

    if (!isContinuingSameTrack) {
      if (
        previousTrack &&
        !wasPrevCompleted &&
        prevPlayed > 0 &&
        (prevPlayed < 30 || (prevTotal > 0 && prevPlayed / prevTotal < 0.4))
      ) {
        logAction('skip', {
          name: previousTrack.name,
          artistName: getArtistName(previousTrack.artist),
          videoId: previousTrack.videoId,
        });
      }
      lastPositionRef.current = 0;
      accumulatedPlayedRef.current = 0;
      activeDurationRef.current = track.duration || 0;
      trackCompletedNaturallyRef.current = false;
      setInitialPosition(0);
      StorageService.setLastPosition(0);
    } else if (track.duration && track.duration > 0 && activeDurationRef.current <= 0) {
      activeDurationRef.current = track.duration;
    }

    logAction('play', { name: track.name, artistName: getArtistName(track.artist), videoId: track.videoId });
    setCurrentTrack(track);
    setIsPlaying(true);

    if (autoQueue && autoQueueEnabled && queueRef.current.length < 10) {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      fetch(`/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`)
        .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json') ? r.json() : null))
        .then(data => {
          if (data?.results && data.results.length > 0) {
            setQueue(currentQ => {
              if (currentQ.length >= 10) return currentQ;
              const existingTracks = [...currentQ, track];
              const toAdd = data.results.filter(
                (s: YTSong) => s && s.videoId && !existingTracks.some(ex => isSameTrack(ex, s))
              );
              return [...currentQ, ...toAdd].slice(0, Math.max(currentQ.length, 20));
            });
          }
        })
        .catch(() => {});
    }

    if (!privacyMode) {
      setHistory(prev => {
        const now = Date.now();
        const updatedPrev = prev.map((item, idx) => {
          if (idx === 0 && previousTrack && !isContinuingSameTrack && isSameTrack(item.song, previousTrack)) {
            const finalTotal = item.totalDuration > 0 ? item.totalDuration : prevTotal > 0 ? prevTotal : 180;
            const finalPlayed = wasPrevCompleted
              ? finalTotal
              : Math.min(Math.max(item.playedDuration || 0, prevPlayed), finalTotal);
            const isSkipped =
              !wasPrevCompleted && (finalPlayed < 30 || (finalTotal > 0 && finalPlayed / finalTotal < 0.4));
            return {
              ...item,
              playedDuration: finalPlayed,
              totalDuration: finalTotal,
              skipped: isSkipped,
            };
          }
          return item;
        });

        if (updatedPrev.length > 0 && isSameTrack(updatedPrev[0].song, track)) {
          const resolvedTotal = track.duration || updatedPrev[0].totalDuration || activeDurationRef.current || 0;
          const updatedTop: ActivityLogItem = {
            ...updatedPrev[0],
            song: { ...updatedPrev[0].song, ...track },
            totalDuration: resolvedTotal,
            skipped: false,
            timestamp: now,
          };
          return deduplicateHistory([updatedTop, ...updatedPrev.slice(1)]);
        }

        const existingMatch = updatedPrev.find(item => isSameTrack(item.song, track));
        const newItem: ActivityLogItem = {
          song: track,
          playedDuration: existingMatch ? existingMatch.playedDuration : 0,
          totalDuration: track.duration || existingMatch?.totalDuration || 0,
          skipped: false,
          timestamp: now,
        };
        const filteredPrev = updatedPrev.filter(item => !isSameTrack(item.song, track));
        return deduplicateHistory([newItem, ...filteredPrev]);
      });
    }
  };

  const handlePlayAlbum = (track: YTSong, index?: number, albumSongs?: YTSong[]) => {
    if (!albumSongs || albumSongs.length === 0) {
      handlePlayTrack(track);
      return;
    }
    const idx = typeof index === 'number' ? index : albumSongs.findIndex(s => s.videoId === track.videoId);
    const safeIdx = idx >= 0 ? idx : 0;
    const upcoming = albumSongs.slice(safeIdx + 1);
    setQueue(upcoming);
    handlePlayTrack(track, false);
    showToast(`Playing ${track.name} (${upcoming.length} tracks in queue)`);
  };

  const handleAddToQueue = (track: YTSong) => {
    setQueue(prev => [...prev, track]);
    showToast('Added to queue');
  };

  const handleStartRadio = async (track: YTSong) => {
    showToast('Starting radio for ' + track.name + '...');
    try {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      const res = await fetch(
        `/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`
      );
      const data =
        res.ok && res.headers.get('content-type')?.includes('application/json')
          ? await res.json().catch(() => ({}))
          : {};
      if (data.results && data.results.length > 0) {
        setRadioTracks({ title: `${track.name} Radio`, tracks: data.results });
        setViewMode('radio');
        showToast('Radio generated');
      } else {
        showToast('Could not find radio tracks');
      }
    } catch {
      showToast('Failed to start radio');
    }
  };

  const handleMoreLikeThis = async (track: YTSong) => {
    showToast('Finding similar tracks to ' + track.name + '...');
    try {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      const res = await fetch(
        `/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`
      );
      const data =
        res.ok && res.headers.get('content-type')?.includes('application/json')
          ? await res.json().catch(() => ({}))
          : {};
      if (data.results && data.results.length > 0) {
        setRadioTracks({ title: `More Like ${track.name}`, tracks: data.results });
        setViewMode('radio');
        showToast('Found similar tracks');
      } else {
        showToast('Could not find similar tracks');
      }
    } catch {
      showToast('Failed to find similar tracks');
    }
  };

  const [isFetchingRadio, setIsFetchingRadio] = useState(false);

  const handleNext = async (endedNaturally: boolean = false) => {
    const currentQ = queueRef.current;
    if (currentQ.length > 0) {
      const next = currentQ[0];
      const remaining = currentQ.slice(1);
      setQueue(remaining);
      handlePlayTrack(next, false, endedNaturally);
    } else if (currentTrackRef.current && autoQueueEnabled) {
      const curr = currentTrackRef.current;
      if (isFetchingRadio) return;
      setIsFetchingRadio(true);
      showToast('Auto-queuing similar tracks...');
      try {
        const artistName = Array.isArray(curr.artist) ? curr.artist[0]?.name : curr.artist?.name || 'Unknown Artist';
        const res = await fetch(
          `/api/radio?track=${encodeURIComponent(curr.name)}&artist=${encodeURIComponent(artistName)}`
        );
        const data =
          res.ok && res.headers.get('content-type')?.includes('application/json')
            ? await res.json().catch(() => ({}))
            : {};
        if (data.results && data.results.length > 0) {
          const next = data.results[0];
          setQueue(data.results.slice(1));
          handlePlayTrack(next, false, endedNaturally);
          showToast(`Autoplaying: ${next.name}`);
        } else {
          showToast('End of queue.');
          setIsPlaying(false);
        }
      } catch {
        setIsPlaying(false);
      } finally {
        setIsFetchingRadio(false);
      }
    } else {
      setIsPlaying(false);
    }
  };

  const handleTrackEnded = () => {
    trackCompletedNaturallyRef.current = true;
    const activeTrack = currentTrackRef.current;
    if (activeTrack && !privacyMode) {
      setHistory(prev => {
        if (prev.length === 0 || !isSameTrack(prev[0].song, activeTrack)) return prev;
        const resolvedTotal = Math.round(
          activeDurationRef.current || prev[0].totalDuration || activeTrack.duration || lastPositionRef.current || 180
        );
        const updatedTop: ActivityLogItem = {
          ...prev[0],
          playedDuration: resolvedTotal,
          totalDuration: resolvedTotal,
          skipped: false,
        };
        return [updatedTop, ...prev.slice(1)];
      });
    }
    handleNext(true);
  };

  const handlePrevious = () => {
    if (history.length > 1) {
      const prevTrack = history[1].song;
      if (currentTrack) {
        setQueue(prevQueue => [currentTrack, ...prevQueue]);
      }
      setHistory(prev => prev.slice(2));
      handlePlayTrack(prevTrack, false);
    }
  };

  const handleAlbumClick = (id: string, title?: string, artist?: string) => {
    setSelectedAlbumId(id);
    if (title) setSelectedAlbumTitle(title);
    if (artist) setSelectedAlbumArtist(artist);
    setViewMode('album');
  };

  const handleArtistClick = (id: string, name?: string) => {
    const cleanId = (id || '').trim();
    const cleanName = (name || '').trim();
    if (!cleanId && !cleanName) return;
    const isYoutubeChannelHash = /^UC[a-zA-Z0-9_-]{20,}$/.test(cleanId);
    const resolvedId = isYoutubeChannelHash && cleanName ? cleanName : cleanId || cleanName;
    setSelectedArtistId(resolvedId);
    setSelectedArtistName(cleanName || (!isYoutubeChannelHash ? cleanId : ''));
    setViewMode('artist');
  };

  if (window.location.pathname === '/privacy') {
    return <PrivacyPolicyView />;
  }
  if (window.location.pathname === '/terms') {
    return <TermsView />;
  }

  if (!enteredApp) {
    return (
      <LandingPages onEnterApp={handleEnterApp} onSaveProfile={handleSaveProfile} showToast={showToast} />
    );
  }

  return (
    <div className="flex h-[100dvh] bg-[#121214] text-[var(--text-primary)] font-sans overflow-hidden">
      <Sidebar
        privacyMode={privacyMode}
        viewMode={viewMode}
        setViewMode={setViewMode}
        queueLength={queue.length}
        onOpenSettings={() => setViewMode('settings')}
        sleepSecondsLeft={sleepSecondsLeft}
        sleepTimerOption={sleepTimerOption}
        handleSetSleepTimer={setSleepTimerOption}
        aiEnabled={autoQueueEnabled}
        setAiEnabled={handleSetAutoQueue}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        userProfile={userProfile}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <SearchBar
          currentQuery={searchQuery}
          activeTab={searchActiveTab}
          onSearch={(q, type) => {
            setSearchQuery(q);
            if (type) setSearchActiveTab(type);
            setViewMode('search');
          }}
          isLoading={false}
          onOpenSettings={() => setViewMode('settings')}
          viewMode={viewMode}
          setViewMode={setViewMode}
          userProfile={userProfile}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenSyncModal={() => setIsSyncModalOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-3 sm:p-6 pb-32 md:pb-8 relative">
          {privacyMode && (
            <div className="mb-5 bg-[#18181b] border border-[var(--accent)]/30 rounded-md p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <p className="text-xs font-medium">
                  <strong className="text-[var(--accent)]">Privacy Mode Active</strong> — IndexedDB tracking paused.
                </p>
              </div>
              <button
                onClick={() => setViewMode('settings')}
                className="text-xs font-bold bg-[#222226] border border-white/[0.08] px-2.5 py-1 rounded-sm transition duration-150 cursor-pointer"
              >
                Settings
              </button>
            </div>
          )}

          {viewMode === 'explore' && (
            <ExploreView
              onPlayTrack={handlePlayTrack}
              onPlayMix={(mixTracks, startIndex = 0, mixTitle) => {
                const validTracks = (mixTracks || []).filter(t => t && (t.videoId || t.name));
                if (validTracks.length === 0) return;
                const safeIndex = Math.max(0, Math.min(startIndex, validTracks.length - 1));
                const firstTrack = validTracks[safeIndex];
                const replacementQueue = [
                  ...validTracks.slice(safeIndex + 1),
                  ...validTracks.slice(0, safeIndex),
                ];
                queueRef.current = replacementQueue;
                setQueue(replacementQueue);
                StorageService.setQueue(replacementQueue);
                handlePlayTrack(firstTrack, false);
                showToast(`Playing ${mixTitle || 'Curated Mix'} — loaded all ${validTracks.length} tracks into queue`);
              }}
              onAddToQueue={handleAddToQueue}
              history={history.map(h => h.song)}
              activityLog={history}
              onArtistClick={handleArtistClick}
              config={exploreConfig}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
            />
          )}

          {viewMode === 'search' && (
            <SearchView
              query={searchQuery}
              activeTab={searchActiveTab}
              setActiveTab={setSearchActiveTab}
              onSearch={q => setSearchQuery(q)}
              currentTrackId={currentTrack?.videoId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlay={(track, remaining) => {
                handlePlayTrack(track);
                if (remaining && remaining.length > 0) {
                  setQueue(remaining);
                }
              }}
              onAddToQueue={handleAddToQueue}
              onStartRadio={handleStartRadio}
              onMoreLikeThis={handleMoreLikeThis}
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
              playlists={playlists}
              onAddToPlaylist={(t, pId) => {
                setPlaylists(prev =>
                  prev.map(p => {
                    if (p.id === pId) {
                      return { ...p, songs: [...p.songs, t] };
                    }
                    return p;
                  })
                );
                showToast('Added to playlist');
              }}
              onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
              hasSearched={true}
            />
          )}

          {viewMode === 'playlists' && (
            <PlaylistsView
              currentTrackId={currentTrack?.videoId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onStartRadio={handleStartRadio}
              onMoreLikeThis={handleMoreLikeThis}
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
              playlists={[
                {
                  id: 'liked_songs',
                  name: likedSongsMeta.name,
                  songs: likedSongs,
                  createdAt: 0,
                  isLocal: true,
                  description: likedSongsMeta.description,
                },
                ...playlists,
              ]}
              onPlayPlaylist={p => {
                if (p.songs.length) {
                  setQueue(p.songs.slice(1));
                  handlePlayTrack(p.songs[0], false);
                  showToast(`Playing ${p.name}`);
                }
              }}
              onAddToQueue={handleAddToQueue}
              onCreatePlaylist={(name, description) => {
                setPlaylists(prev => [
                  ...prev,
                  { id: 'local_' + Date.now().toString(), name, description, songs: [], createdAt: Date.now(), isLocal: true },
                ]);
                showToast('Playlist created');
              }}
              onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}
              onDeletePlaylist={id => setPlaylists(prev => prev.filter(p => p.id !== id))}
              onRemoveTrackFromPlaylist={(t, pId) => {
                if (pId === 'liked_songs') {
                  handleToggleLike(t);
                  return;
                }
                setPlaylists(prev =>
                  prev.map(p => {
                    if (p.id === pId) return { ...p, songs: p.songs.filter(s => s.videoId !== t.videoId) };
                    return p;
                  })
                );
              }}
              onPlayTrack={(t, idx, allSongs) => {
                const songList = allSongs || [t];
                const i = typeof idx === 'number' ? idx : songList.findIndex(s => s.videoId === t.videoId);
                setQueue(songList.slice((i >= 0 ? i : 0) + 1));
                handlePlayTrack(t, false);
              }}
              onAddToPlaylist={(t, pId) => {
                if (pId === 'liked_songs') {
                  if (!likedSongs.some(l => l.videoId === t.videoId)) handleToggleLike(t);
                  else showToast('Already in Liked Songs');
                  return;
                }
                setPlaylists(prev =>
                  prev.map(p => {
                    if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                    return p;
                  })
                );
                showToast('Added to playlist');
              }}
              onUpdatePlaylist={(id, updates) => {
                if (id === 'liked_songs') {
                  if (updates.songs) {
                    setLikedSongs(updates.songs);
                    StorageService.setLikedSongs(updates.songs);
                  }
                  if (updates.name || updates.description) {
                    setLikedSongsMeta(prev => {
                      const next = { ...prev, ...updates } as any;
                      localStorage.setItem('likedSongsMeta', JSON.stringify(next));
                      return next;
                    });
                  }
                  return;
                }
                setPlaylists(prev =>
                  prev.map(p => {
                    if (p.id === id) return { ...p, ...updates };
                    return p;
                  })
                );
              }}
              viewPlaylistsMode={viewPlaylistsMode}
              setViewPlaylistsMode={setViewPlaylistsMode}
            />
          )}

          {viewMode === 'settings' && (
            <SettingsView
              exploreConfig={exploreConfig}
              setExploreConfig={setExploreConfig}
              aiEnabled={autoQueueEnabled}
              setAiEnabled={handleSetAutoQueue}
              autoQueueEnabled={autoQueueEnabled}
              setAutoQueueEnabled={handleSetAutoQueue}
              sleepSecondsLeft={sleepSecondsLeft}
              sleepTimerOption={sleepTimerOption}
              handleSetSleepTimer={mins => {
                setSleepTimerOption(mins);
                if (mins > 0) setSleepSecondsLeft(mins * 60);
                else setSleepSecondsLeft(null);
              }}
              onClearHistory={() => {
                setHistory([]);
                StorageService.setHistory([]);
                localStorage.removeItem('music_user_actions');
                showToast('Listening activity cleared from IndexedDB');
              }}
              onClearPlaylists={() => {
                setPlaylists([]);
                StorageService.setPlaylists([]);
                showToast('Local playlists cleared');
              }}
              showToast={showToast}
              activityLog={history}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={track => handlePlayTrack(track)}
              privacyMode={privacyMode}
              setPrivacyMode={setPrivacyMode}
              userProfile={userProfile}
              onSaveProfile={handleSaveProfile}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onOpenSyncModal={() => setIsSyncModalOpen(true)}
              handedness={handedness}
              onSetHandedness={handleSetHandedness}
            />
          )}

          {viewMode === 'queue' && (
            <div className="max-w-4xl mx-auto pb-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">Playback Queue</h2>
              </div>
              <div className="bg-[#18181b] rounded-md border border-white/[0.08] p-3 sm:p-4">
                <QueueList
                  onStartRadio={handleStartRadio}
                  onMoreLikeThis={handleMoreLikeThis}
                  onAlbumClick={handleAlbumClick}
                  onArtistClick={handleArtistClick}
                  queue={queue}
                  currentTrack={currentTrack}
                  playlists={playlists}
                  autoQueueEnabled={autoQueueEnabled}
                  onToggleAutoQueue={enabled => {
                    handleSetAutoQueue(enabled);
                    showToast(enabled ? 'Auto-Queue enabled' : 'Auto-Queue disabled');
                  }}
                  onShuffle={() => {
                    setQueue(prev => {
                      const copy = [...prev];
                      for (let i = copy.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [copy[i], copy[j]] = [copy[j], copy[i]];
                      }
                      return copy;
                    });
                    showToast('Queue shuffled');
                  }}
                  onAddToPlaylist={(t, pId) => {
                    setPlaylists(prev => prev.map(p => (p.id === pId ? { ...p, songs: [...p.songs, t] } : p)));
                    showToast('Added to playlist');
                  }}
                  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
                  currentTrackIndex={null}
                  onPlay={i => {
                    const track = queue[i];
                    setQueue(prev => prev.slice(i + 1));
                    handlePlayTrack(track, false);
                  }}
                  onReorder={setQueue}
                  onRemove={i => setQueue(prev => prev.filter((_, idx) => idx !== i))}
                />
              </div>
            </div>
          )}

          {viewMode === 'liked' && (
            <div className="p-2 sm:p-6 pb-32 animate-in fade-in duration-150">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[var(--accent)] rounded-md flex items-center justify-center text-white">
                  <Heart className="w-7 h-7 fill-current" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    Liked Songs
                  </h2>
                  <p className="text-xs font-mono text-[var(--text-secondary)] mt-0.5 tabular-nums">
                    {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              </div>

              {likedSongs.length > 0 ? (
                <TrackList
                  tracks={likedSongs}
                  currentTrackId={currentTrack?.videoId}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onPlay={(track, idx) => {
                    handlePlayTrack(track);
                    setQueue(likedSongs.slice(idx + 1));
                  }}
                  onAddToQueue={handleAddToQueue}
                  onStartRadio={handleStartRadio}
                  onMoreLikeThis={handleMoreLikeThis}
                  playlists={playlists}
                  onAddToPlaylist={(t, pId) => {
                    setPlaylists(prev =>
                      prev.map(p => {
                        if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                        return p;
                      })
                    );
                    showToast('Added to playlist');
                  }}
                  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
                  onAlbumClick={handleAlbumClick}
                  onArtistClick={handleArtistClick}
                />
              ) : (
                <div className="text-center py-16 text-[var(--text-muted)] text-xs font-mono bg-[#18181b] rounded-md border border-white/[0.08]">
                  No liked songs yet.
                </div>
              )}
            </div>
          )}

          {viewMode === 'radio' && (
            <div className="max-w-4xl mx-auto pb-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">{radioTracks?.title || 'Song Radio'}</h2>
              </div>
              {!radioTracks || radioTracks.tracks.length === 0 ? (
                <div className="text-center py-16 bg-[#18181b] rounded-md border border-white/[0.08]">
                  <div className="text-[var(--text-muted)] text-xs">No radio session active.</div>
                </div>
              ) : (
                <div className="bg-[#18181b] rounded-md border border-white/[0.08] overflow-hidden">
                  <TrackList
                    tracks={radioTracks.tracks}
                    currentTrackId={currentTrack?.videoId}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    onPlay={(track, idx) => {
                      handlePlayTrack(track);
                      setQueue(radioTracks.tracks.slice(idx + 1));
                    }}
                    onAddToQueue={handleAddToQueue}
                    onStartRadio={handleStartRadio}
                    onMoreLikeThis={handleMoreLikeThis}
                    onAlbumClick={handleAlbumClick}
                    onArtistClick={handleArtistClick}
                  />
                </div>
              )}
            </div>
          )}

          {viewMode === 'history' && (
            <div className="max-w-4xl mx-auto pb-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">Listening History</h2>
                {history.length > 0 && (
                  <button
                    onClick={() => {
                      setHistory([]);
                      StorageService.setHistory([]);
                      showToast('History cleared');
                    }}
                    className="px-3 py-1.5 rounded-sm bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-bold cursor-pointer"
                  >
                    Clear History
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="text-center py-16 bg-[#18181b] rounded-md border border-white/[0.08]">
                  <div className="text-[var(--text-muted)] text-xs font-mono">No listening history yet</div>
                </div>
              ) : (
                <div className="bg-[#18181b] rounded-md border border-white/[0.08] overflow-hidden">
                  <TrackList
                    onStartRadio={handleStartRadio}
                    onMoreLikeThis={handleMoreLikeThis}
                    onAlbumClick={handleAlbumClick}
                    onArtistClick={handleArtistClick}
                    tracks={history.map(h => h.song)}
                    currentTrackId={currentTrack?.videoId}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    onPlay={track => handlePlayTrack(track)}
                    onAddToQueue={handleAddToQueue}
                    onRemove={track => {
                      setHistory(prev => prev.filter(h => !isSameTrack(h.song, track)));
                      showToast('Removed from history');
                    }}
                    playlists={playlists}
                    onAddToPlaylist={(t, pId) => {
                      setPlaylists(prev =>
                        prev.map(p => {
                          if (p.id === pId) {
                            return { ...p, songs: [...p.songs, t] };
                          }
                          return p;
                        })
                      );
                      showToast('Added to playlist');
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {viewMode === 'admin' && <AdminView showToast={showToast} />}

          {viewMode === 'artist' && selectedArtistId && (
            <ArtistView
              onStartRadio={handleStartRadio}
              onMoreLikeThis={handleMoreLikeThis}
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
              id={selectedArtistId}
              name={selectedArtistName}
              onPlay={(t: YTSong, idx?: number, songs?: YTSong[]) => {
                if (songs && songs.length > 0) {
                  const i = typeof idx === 'number' ? idx : songs.findIndex((s: any) => s.videoId === t.videoId);
                  setQueue(songs.slice((i >= 0 ? i : 0) + 1));
                }
                handlePlayTrack(t, false);
              }}
              onAddToQueue={handleAddToQueue}
              playlists={playlists}
              onAddToPlaylist={(t: YTSong, pId: string) => {
                setPlaylists(prev => prev.map(p => (p.id === pId ? { ...p, songs: [...p.songs, t] } : p)));
                showToast('Added to playlist');
              }}
              onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
              currentTrackId={currentTrack?.videoId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onBack={() => setViewMode('explore')}
            />
          )}

          {viewMode === 'album' && selectedAlbumId && (
            <AlbumView
              onStartRadio={handleStartRadio}
              onMoreLikeThis={handleMoreLikeThis}
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
              id={selectedAlbumId}
              title={selectedAlbumTitle}
              artist={selectedAlbumArtist}
              onPlay={handlePlayAlbum}
              onAddToQueue={handleAddToQueue}
              playlists={playlists}
              onAddToPlaylist={(t: YTSong, pId: string) => {
                setPlaylists(prev => prev.map(p => (p.id === pId ? { ...p, songs: [...p.songs, t] } : p)));
                showToast('Added to playlist');
              }}
              onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
              currentTrackId={currentTrack?.videoId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onBack={() => setViewMode('explore')}
            />
          )}
        </main>

        {toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}
        {currentTrack && (
          <Player
            onToggleLike={() => handleToggleLike(currentTrack)}
            isLiked={likedSongs.some(t => t.videoId === currentTrack.videoId)}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayStateChange={setIsPlaying}
            onPlayPause={() => setIsPlaying(!isPlaying)}
            onSetIsPlaying={setIsPlaying}
            onNext={() => handleNext(false)}
            onTrackEnded={handleTrackEnded}
            onPrevious={handlePrevious}
            onToggleQueue={() => setIsQueueVisible(!isQueueVisible)}
            isQueueVisible={isQueueVisible}
            queue={queue}
            volume={volume}
            onVolumeChange={vol => setVolume(vol)}
            isNowPlayingOpen={isNowPlayingOpen}
            onSetNowPlayingOpen={setIsNowPlayingOpen}
            onPositionChange={(time, duration) => {
              if (typeof duration === 'number' && !isNaN(duration) && duration > 0) {
                activeDurationRef.current = Math.round(duration);
              }
              if (typeof time === 'number' && !isNaN(time) && time >= 0) {
                try {
                  localStorage.setItem('last_playback_position', time.toString());
                } catch {}
                const delta = time - lastPositionRef.current;
                if (delta > 0 && delta <= 5) {
                  accumulatedPlayedRef.current += delta;
                } else if (accumulatedPlayedRef.current === 0 && time > 0 && time <= 5) {
                  accumulatedPlayedRef.current = time;
                }
                if (delta >= 0 && delta <= 5 && time > accumulatedPlayedRef.current) {
                  accumulatedPlayedRef.current = time;
                }
                lastPositionRef.current = time;

                const activeTrack = currentTrackRef.current;
                if (activeTrack && !privacyMode) {
                  const resolvedTotal = Math.round(activeDurationRef.current || activeTrack.duration || 0);
                  const resolvedPlayed = Math.min(
                    Math.round(Math.max(accumulatedPlayedRef.current, time)),
                    resolvedTotal > 0 ? resolvedTotal : Infinity
                  );
                  setHistory(prev => {
                    if (prev.length === 0 || !isSameTrack(prev[0].song, activeTrack)) return prev;
                    const top = prev[0];
                    const nextPlayed = Math.max(top.playedDuration || 0, resolvedPlayed);
                    const nextTotal = resolvedTotal > 0 ? resolvedTotal : top.totalDuration || 0;
                    if (nextPlayed === top.playedDuration && nextTotal === top.totalDuration) {
                      return prev;
                    }
                    const updatedTop: ActivityLogItem = {
                      ...top,
                      playedDuration: nextTotal > 0 ? Math.min(nextPlayed, nextTotal) : nextPlayed,
                      totalDuration: nextTotal,
                      skipped:
                        nextPlayed >= 30 || (nextTotal > 0 && nextPlayed / nextTotal >= 0.4) ? false : top.skipped,
                    };
                    return [updatedTop, ...prev.slice(1)];
                  });
                }
              }
            }}
            initialPosition={initialPosition}
            onArtistClick={handleArtistClick}
            handedness={handedness}
          />
        )}
      </div>

      {isQueueVisible && (
        <div className="w-80 border-l border-white/[0.08] bg-[#18181b] flex flex-col">
          <div className="p-4 border-b border-white/[0.08] font-bold text-sm flex items-center justify-between">
            <span>Queue</span>
            <button
              onClick={() => setIsQueueVisible(false)}
              className="p-1 rounded-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <QueueList
              onStartRadio={handleStartRadio}
              onMoreLikeThis={handleMoreLikeThis}
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
              queue={queue}
              currentTrack={currentTrack}
              playlists={playlists}
              autoQueueEnabled={autoQueueEnabled}
              onToggleAutoQueue={enabled => {
                handleSetAutoQueue(enabled);
                showToast(enabled ? 'Auto-Queue enabled' : 'Auto-Queue disabled');
              }}
              onAddToPlaylist={(t, pId) => {
                setPlaylists(prev => prev.map(p => (p.id === pId ? { ...p, songs: [...p.songs, t] } : p)));
                showToast('Added to playlist');
              }}
              onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
              currentTrackIndex={null}
              onPlay={i => {
                const track = queue[i];
                setQueue(prev => prev.slice(i + 1));
                handlePlayTrack(track, false);
              }}
              onReorder={setQueue}
              onRemove={i => setQueue(prev => prev.filter((_, idx) => idx !== i))}
            />
          </div>
        </div>
      )}

      {isSyncModalOpen && (
        <DeviceSyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          userProfile={userProfile}
          onSyncComplete={handleSyncComplete}
          showToast={showToast}
          getLocalStateData={getLocalStateData}
        />
      )}

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          userProfile={userProfile}
          onSaveProfile={handleSaveProfile}
          showToast={showToast}
        />
      )}

      {shareState.isOpen && (
        <ShareDialog
          isOpen={shareState.isOpen}
          onClose={() => setShareState(prev => ({ ...prev, isOpen: false }))}
          type={shareState.type}
          track={shareState.track}
          id={shareState.id}
          name={shareState.name}
          artist={shareState.artist}
        />
      )}

      {createPlaylistTrack && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 animate-in fade-in duration-150">
          <div className="bg-[#18181b] border border-white/[0.08] rounded-md w-full max-w-sm p-5">
            <h3 className="text-[var(--text-primary)] font-bold text-base mb-1">Create New Playlist</h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4 truncate">
              Starting with &ldquo;{createPlaylistTrack.name}&rdquo;
            </p>
            <input
              type="text"
              value={newTrackPlaylistName || ''}
              onChange={e => setNewTrackPlaylistName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  submitCreatePlaylistWithTrack(
                    newTrackPlaylistName.trim() || 'New Playlist',
                    newTrackPlaylistDesc.trim()
                  );
                  setNewTrackPlaylistName('');
                  setNewTrackPlaylistDesc('');
                }
              }}
              placeholder="Playlist name..."
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-sm bg-[#121214] border border-white/[0.08] text-[var(--text-primary)] font-medium text-xs mb-4"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setCreatePlaylistTrack(null);
                  setNewTrackPlaylistName('');
                  setNewTrackPlaylistDesc('');
                }}
                className="px-3.5 py-1.5 rounded-sm text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  submitCreatePlaylistWithTrack(
                    newTrackPlaylistName.trim() || 'New Playlist',
                    newTrackPlaylistDesc.trim()
                  );
                  setNewTrackPlaylistName('');
                  setNewTrackPlaylistDesc('');
                }}
                className="px-4 py-1.5 rounded-sm text-xs font-bold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition duration-150 cursor-pointer"
              >
                Create &amp; Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
