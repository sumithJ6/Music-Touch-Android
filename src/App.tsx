import { Toast } from "./components/Toast";
import { getArtistName } from './utils';
import { logAction, getActions } from './tracking';
import { TrackList } from './components/TrackList';
import { Disc, History, Sparkles, Heart, Smartphone, X } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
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
import { YTSearchResult, YTSong, YTPlaylist, ActivityLogItem } from './types';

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
      let totalDuration = typeof item.totalDuration === 'number' && !isNaN(item.totalDuration) && item.totalDuration > 0
        ? Math.round(item.totalDuration)
        : (item.song.duration && item.song.duration > 0 ? Math.round(item.song.duration) : 0);
      let playedDuration = typeof item.playedDuration === 'number' && !isNaN(item.playedDuration) && item.playedDuration >= 0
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
        skipped: Boolean(item.skipped)
      });
    }
    if (result.length >= 50) break;
  }
  return result;
}

export default function App() {
  const [enteredApp, setEnteredApp] = useState(false);
  const [showAndroidNotice, setShowAndroidNotice] = useState(true);
  const [userProfile, setUserProfile] = useState<{ username: string; pin?: string; fullName?: string; sessionToken?: string } | null>(null);
  const [shareState, setShareState] = useState<{ isOpen: boolean; type: 'track' | 'album' | 'artist'; track?: YTSong; id?: string; name?: string; artist?: string }>({ isOpen: false, type: 'track' });
  const [newTrackPlaylistName, setNewTrackPlaylistName] = useState('');
  const [newTrackPlaylistDesc, setNewTrackPlaylistDesc] = useState('');

  const [radioTracks, setRadioTracks] = useState<{ title: string; tracks: YTSong[] } | null>(null);
  const [viewMode, setViewMode] = useState<'explore' | 'search' | 'liked' | 'queue' | 'history' | 'playlists' | 'settings' | 'album' | 'artist' | 'admin' | 'radio'>('explore');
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

  const [initialPosition] = useState<number>(() => {
    try {
      return parseFloat(localStorage.getItem('last_playback_position') || '0');
    } catch {
      return 0;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [queue, setQueue] = useState<YTSong[]>(() => {
    try {
      const stQ = localStorage.getItem('music_queue');
      return stQ ? JSON.parse(stQ) : [];
    } catch {
      return [];
    }
  });
  const queueRef = useRef<YTSong[]>(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string>('');
  const [selectedAlbumArtist, setSelectedAlbumArtist] = useState<string>('');
  const [history, setHistory] = useState<ActivityLogItem[]>(() => {
    try {
      const stH = localStorage.getItem('music_history');
      return stH ? deduplicateHistory(JSON.parse(stH), true) : [];
    } catch {
      return [];
    }
  });
  const lastPositionRef = useRef<number>(initialPosition > 0 ? initialPosition : 0);
  const accumulatedPlayedRef = useRef<number>(initialPosition > 0 ? initialPosition : 0);
  const activeDurationRef = useRef<number>(currentTrack?.duration || 0);
  const trackCompletedNaturallyRef = useRef<boolean>(false);
  const [likedSongsMeta, setLikedSongsMeta] = useState<{name: string, description: string}>(() => {
    try { return JSON.parse(localStorage.getItem('likedSongsMeta') || '{"name":"Liked Songs","description":"Your favorite tracks"}'); } catch { return {name:"Liked Songs",description:"Your favorite tracks"}; }
  });
  const [likedSongs, setLikedSongs] = useState<YTSong[]>(() => {
    try {
      const saved = localStorage.getItem('likedSongs');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const handleToggleLike = (track: YTSong) => {
    setLikedSongs(prev => {
      const isLiked = prev.some(t => t.videoId === track.videoId);
      let next;
      if (isLiked) {
        next = prev.filter(t => t.videoId !== track.videoId);
        showToast("Removed from Liked Songs");
      } else {
        next = [track, ...prev];
        showToast("Added to Liked Songs");
      }
      localStorage.setItem('likedSongs', JSON.stringify(next));
      return next;
    });
  };
  const [privacyMode, setPrivacyMode] = useState(false);
  const [playlists, setPlaylists] = useState<YTPlaylist[]>([]);
  const [createPlaylistTrack, setCreatePlaylistTrack] = useState<YTSong | null>(null);
  const [isQueueVisible, setIsQueueVisible] = useState(false);
  const [volume, setVolume] = useState(1);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [exploreConfig, setExploreConfig] = useState<{ isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean }>(() => {
    try {
      return JSON.parse(localStorage.getItem('explore_config') || '{"isBlank":false,"bgUrl":"","bgColor":"","showRecommendations":true}');
    } catch {
      return { isBlank: false, bgUrl: '', bgColor: '', showRecommendations: true };
    }
  });

  useEffect(() => {
    localStorage.setItem('explore_config', JSON.stringify(exploreConfig));
  }, [exploreConfig]);
  
  
  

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

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActiveTab, setSearchActiveTab] = useState('all');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [selectedArtistName, setSelectedArtistName] = useState<string>('');
  
  useEffect(() => {
    if (privacyMode && !['search', 'settings'].includes(viewMode)) {
      setViewMode('search');
    }
  }, [privacyMode, viewMode]);

  const [viewPlaylistsMode, setViewPlaylistsMode] = useState<'list' | 'detail'>('list');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);

  const [handedness, setHandedness] = useState<'right' | 'left'>(() => {
    return (localStorage.getItem('app_handedness') as 'right' | 'left') || 'right';
  });

  const handleSetHandedness = (mode: 'right' | 'left') => {
    setHandedness(mode);
    localStorage.setItem('app_handedness', mode);
    showToast(mode === 'left' ? 'Left-handed reachability enabled' : 'Right-handed mode enabled');
  };

  // Initialize from localStorage
  
  useEffect(() => {
    logAction('tab', viewMode);
  }, [viewMode]);

  
  useEffect(() => {
    if (currentTrack) {
      localStorage.setItem('last_played_track', JSON.stringify(currentTrack));
    }
  }, [currentTrack]);

  useEffect(() => {
    let active = true;
    const fetchAutoQueue = async () => {
      if (queue.length < 10 && currentTrack) {
        try {
          let customAi: any = undefined;
          try {
            const savedAi = localStorage.getItem('userAiConfig');
            if (savedAi) customAi = JSON.parse(savedAi);
          } catch {}

          const seedTrack = queue.length > 0 ? queue[queue.length - 1] : currentTrack;
          const seedArtist = getArtistName(seedTrack.artist) || getArtistName(currentTrack.artist) || 'Top Hits';

          const [radioRes, recRes] = await Promise.all([
            fetch(`/api/radio?track=${encodeURIComponent(seedTrack.name)}&artist=${encodeURIComponent(seedArtist)}`)
              .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json')) ? r.json() : null)
              .catch(() => null),
            aiEnabled && customAi?.apiKey
              ? fetch('/api/recommend', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    aiEnabled,
                    customAi,
                    history: history.slice(0, 10),
                    queue: queue.slice(0, 5),
                    currentTrack,
                    recentActions: Array.isArray(getActions()) ? getActions().slice(0, 15) : []
                  })
                })
                  .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json')) ? r.json() : null)
                  .catch(() => null)
              : Promise.resolve(null)
          ]);

          if (!active) return;

          let candidatePool: YTSong[] = [];
          if (recRes?.song) candidatePool.push(recRes.song);
          if (Array.isArray(radioRes?.results)) candidatePool.push(...radioRes.results);

          // If pool still needs more tracks to guarantee >= 10, pull top tracks from /api/explore
          if (candidatePool.length < 12) {
            const expRes = await fetch('/api/explore')
              .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json')) ? r.json() : null)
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
        } catch {
          // Silently ignore transient auto-queue network errors
        }
      }
    };

    // Debounce slightly to avoid duplicate concurrent calls
    const timeout = setTimeout(fetchAutoQueue, 600);
    return () => { active = false; clearTimeout(timeout); };
  }, [queue.length, currentTrack, aiEnabled]);
useEffect(() => {
    if (searchQuery) logAction('search', searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem('userProfile');
      if (storedProfile) {
        setUserProfile(JSON.parse(storedProfile));
        setEnteredApp(true);
      }
      const storedEntered = localStorage.getItem('enteredApp');
      if (storedEntered === 'true') {
        setEnteredApp(true);
      }
      
      const stQ = localStorage.getItem('music_queue');
      if (stQ) setQueue(JSON.parse(stQ));
      const stH = localStorage.getItem('music_history');
      if (stH) setHistory(deduplicateHistory(JSON.parse(stH), true));
      const stP = localStorage.getItem('music_playlists');
      if (stP) setPlaylists(JSON.parse(stP));
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!privacyMode) localStorage.setItem('music_queue', JSON.stringify(queue));
  }, [queue, privacyMode]);
  
  useEffect(() => {
    if (!privacyMode) localStorage.setItem('music_history', JSON.stringify(history));
  }, [history, privacyMode]);

  useEffect(() => {
    if (!privacyMode) localStorage.setItem('music_playlists', JSON.stringify(playlists));
  }, [playlists, privacyMode]);

  const handleEnterApp = () => {
    setEnteredApp(true);
    localStorage.setItem('enteredApp', 'true');
  };

  
  const getLocalStateData = () => {
    return {
      queue,
      history,
      playlists,
      userProfile,
      privacyMode,
      aiEnabled,
      sleepTimerOption
    };
  };

  const handleSyncComplete = (data: any) => {
    if (data.queue) setQueue(data.queue);
    if (data.history) setHistory(deduplicateHistory(data.history, true));
    if (data.playlists) setPlaylists(data.playlists);
    if (data.userProfile !== undefined) setUserProfile(data.userProfile);
    if (data.privacyMode !== undefined) setPrivacyMode(data.privacyMode);
    if (data.aiEnabled !== undefined) setAiEnabled(data.aiEnabled);
    if (data.sleepTimerOption !== undefined) setSleepTimerOption(data.sleepTimerOption);
    
    showToast("Device sync completed successfully!");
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
          artist: custom.detail.artist
        });
      }
    };
    window.addEventListener('openShare', handleOpenShare);
    return () => window.removeEventListener('openShare', handleOpenShare);
  }, []);

  // --- URL Sync Logic ---
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    
    let initialView = params.get('view');
    if (initialView) setViewMode(initialView as any);
    
    const urlArtist = params.get('artist');
    if (urlArtist) { setSelectedArtistId(urlArtist); setViewMode('artist'); }
    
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
    if (urlSong && (!currentTrackRef.current || String(currentTrackRef.current.videoId).trim() !== String(urlSong).trim())) {
      fetch(`/api/song/${encodeURIComponent(urlSong)}`)
        .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json')) ? r.json() : null)
        .then(data => {
          if (data && !data.error) {
            handlePlayTrack(data);
          }
        })
        .catch(() => {});
    }

    const urlSearch = params.get('q');
    if (urlSearch) { setSearchQuery(urlSearch); setViewMode('search'); }
    
    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search);
      const v = p.get('view') || 'explore';
      setViewMode(v as any);
      
      const a = p.get('artist');
      if (a) { setSelectedArtistId(a); setViewMode('artist'); }
      
      const al = p.get('album');
      if (al) { setSelectedAlbumId(al); setViewMode('album'); }
      
      const sq = p.get('q');
      if (sq) { setSearchQuery(sq); setViewMode('search'); }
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
    
    // Prevent infinite loop by checking if it actually changed
    if (window.location.search !== `?${searchString}` && !(window.location.search === '' && searchString === '')) {
      window.history.replaceState(null, '', newUrl); // replaceState is smoother than pushState for rapid changes
    } else if (params.toString() === '' && window.location.search !== '') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [viewMode, selectedArtistId, selectedAlbumId, currentTrack, searchQuery]);
  // --- End URL Sync Logic ---

  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

      const handleCreatePlaylistWithTrack = (t: YTSong) => {
    setCreatePlaylistTrack(t);
  };

  const submitCreatePlaylistWithTrack = (name: string, description?: string) => {
    if (!createPlaylistTrack) return;
    const id = 'local_' + Date.now().toString();
    setPlaylists(prev => [...prev, { id, name: name || 'New Playlist', description, songs: [createPlaylistTrack], createdAt: Date.now(), isLocal: true }]);
    showToast(`Playlist "${name}" created with ${createPlaylistTrack.name}`);
    setCreatePlaylistTrack(null);
  };

  const handleCreatePlaylistWithTracks = (name: string, description: string | undefined, tracks: YTSong[]) => {
    const id = Date.now().toString();
    setPlaylists(prev => [...prev, { id, name, description, songs: tracks, createdAt: Date.now() }]);
    showToast(`Created playlist: ${name}`);
  };

  const handlePlayTrack = (track: YTSong, autoQueue: boolean = true, endedNaturally: boolean = false) => {
    if (!track || (!track.videoId && !track.name)) return;

    const previousTrack = currentTrackRef.current;
    const isContinuingSameTrack = Boolean(previousTrack && isSameTrack(previousTrack, track));
    const prevPlayed = Math.round(accumulatedPlayedRef.current);
    const prevTotal = Math.round(activeDurationRef.current || previousTrack?.duration || 0);
    const wasPrevCompleted = endedNaturally || trackCompletedNaturallyRef.current;

    if (!isContinuingSameTrack) {
      if (previousTrack && !wasPrevCompleted && prevPlayed > 0 && prevPlayed < 30 && (prevTotal <= 0 || prevPlayed / prevTotal < 0.35)) {
        logAction('skip', { name: previousTrack.name, artistName: getArtistName(previousTrack.artist), videoId: previousTrack.videoId });
      }
      lastPositionRef.current = 0;
      accumulatedPlayedRef.current = 0;
      activeDurationRef.current = track.duration || 0;
      trackCompletedNaturallyRef.current = false;
    } else if (track.duration && track.duration > 0 && activeDurationRef.current <= 0) {
      activeDurationRef.current = track.duration;
    }

    logAction('play', { name: track.name, artistName: getArtistName(track.artist), videoId: track.videoId });
    setCurrentTrack(track);
    setIsPlaying(true);
    
    // Ensure at least 10 upcoming songs in the queue
    if (autoQueue && queueRef.current.length < 10) {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      fetch(`/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`)
        .then(r => (r.ok && r.headers.get('content-type')?.includes('application/json')) ? r.json() : null)
        .then(data => {
          if (data?.results && data.results.length > 0) {
            setQueue(currentQ => {
              if (currentQ.length >= 10) return currentQ;
              const existingTracks = [...currentQ, track];
              const toAdd = data.results.filter((s: YTSong) => s && s.videoId && !existingTracks.some(ex => isSameTrack(ex, s)));
              return [...currentQ, ...toAdd].slice(0, Math.max(currentQ.length, 20));
            });
          }
        })
        .catch(() => {});
    }
    
    // Add to history without consecutive or duplicate repeats, finalizing outgoing track metrics
    if (!privacyMode) {
      setHistory(prev => {
        const now = Date.now();
        const updatedPrev = prev.map((item, idx) => {
          if (idx === 0 && previousTrack && !isContinuingSameTrack && isSameTrack(item.song, previousTrack)) {
            const finalTotal = item.totalDuration > 0 ? item.totalDuration : (prevTotal > 0 ? prevTotal : 180);
            const finalPlayed = wasPrevCompleted
              ? finalTotal
              : Math.min(Math.max(item.playedDuration || 0, prevPlayed), finalTotal);
            const isSkipped = !wasPrevCompleted && finalPlayed < 30 && (finalTotal <= 0 || finalPlayed / finalTotal < 0.35);
            return {
              ...item,
              playedDuration: finalPlayed,
              totalDuration: finalTotal,
              skipped: isSkipped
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
            timestamp: now
          };
          return deduplicateHistory([updatedTop, ...updatedPrev.slice(1)]);
        }

        const existingMatch = updatedPrev.find(item => isSameTrack(item.song, track));
        const newItem: ActivityLogItem = {
          song: track,
          playedDuration: existingMatch ? existingMatch.playedDuration : 0,
          totalDuration: track.duration || existingMatch?.totalDuration || 0,
          skipped: false,
          timestamp: now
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
    showToast("Added to queue");
  };

  const handleStartRadio = async (track: YTSong) => {
    showToast('Starting radio for ' + track.name + '...');
    try {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      const res = await fetch(`/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`);
      const data = (res.ok && res.headers.get('content-type')?.includes('application/json')) ? await res.json().catch(() => ({})) : {};
      if (data.results && data.results.length > 0) {
        setRadioTracks({ title: `${track.name} Radio`, tracks: data.results });
        setViewMode('radio');
        showToast('Radio generated');
      } else {
        showToast('Could not find radio tracks');
      }
    } catch (e) {
      showToast('Failed to start radio');
    }
  };

  const handleMoreLikeThis = async (track: YTSong) => {
    showToast('Finding similar tracks to ' + track.name + '...');
    try {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      const res = await fetch(`/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`);
      const data = (res.ok && res.headers.get('content-type')?.includes('application/json')) ? await res.json().catch(() => ({})) : {};
      if (data.results && data.results.length > 0) {
        setRadioTracks({ title: `More Like ${track.name}`, tracks: data.results });
        setViewMode('radio');
        showToast('Found similar tracks');
      } else {
        showToast('Could not find similar tracks');
      }
    } catch (e) {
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
    } else if (currentTrackRef.current) {
      const curr = currentTrackRef.current;
      if (isFetchingRadio) return;
      setIsFetchingRadio(true);
      showToast("Auto-queuing similar tracks...");
      try {
        const artistName = Array.isArray(curr.artist)
             ? curr.artist[0]?.name
             : curr.artist?.name || 'Unknown Artist';
        const res = await fetch(`/api/radio?track=${encodeURIComponent(curr.name)}&artist=${encodeURIComponent(artistName)}`);
        const data = (res.ok && res.headers.get('content-type')?.includes('application/json')) ? await res.json().catch(() => ({})) : {};
        if (data.results && data.results.length > 0) {
          const next = data.results[0];
          setQueue(data.results.slice(1));
          handlePlayTrack(next, false, endedNaturally);
          showToast(`Autoplaying: ${next.name}`);
        } else {
          showToast("End of queue.");
          setIsPlaying(false);
        }
      } catch (err) {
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
          skipped: false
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
    const resolvedId = (isYoutubeChannelHash && cleanName) ? cleanName : (cleanId || cleanName);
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

  const androidNoticePopup = showAndroidNotice ? (
    <div
      role="status"
      aria-live="polite"
      className={`fixed z-[9999] top-3 left-3 right-3 md:top-auto md:left-auto ${
        enteredApp && currentTrack ? 'md:bottom-28' : 'md:bottom-6'
      } md:right-6 md:w-[390px] bg-[var(--surface-raised)]/95 backdrop-blur-xl border border-[var(--accent)]/40 rounded-2xl p-4 shadow-2xl shadow-black/50 animate-in fade-in slide-in-from-top-4 md:slide-in-from-bottom-4 duration-300`}
    >
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] shrink-0 mt-0.5">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <h4 className="text-xs sm:text-sm font-black text-[var(--text-primary)] tracking-tight">
                Android App in Development
              </h4>
            </div>
            <button
              onClick={() => setShowAndroidNotice(false)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Our dedicated Android application is currently being developed. Please be patient and wait for the official release, as the direct download feature from Google Chrome has been terminated.
          </p>
          <div className="mt-3 flex justify-end">
            <button
              onClick={() => setShowAndroidNotice(false)}
              className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] text-xs font-bold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  if (!enteredApp) {
    return (
      <>
        {androidNoticePopup}
        <LandingPages onEnterApp={handleEnterApp} onSaveProfile={handleSaveProfile} showToast={showToast} />
      </>
    );
  }

  return (
    <div className="flex h-[100dvh] bg-[var(--surface-base)] text-[var(--text-primary)] font-sans overflow-hidden">
      {androidNoticePopup}
      <Sidebar privacyMode={privacyMode} 
        viewMode={viewMode}
        setViewMode={setViewMode}
        queueLength={queue.length}
        onOpenSettings={() => setViewMode('settings')}
        sleepSecondsLeft={sleepSecondsLeft}
        sleepTimerOption={sleepTimerOption}
        handleSetSleepTimer={setSleepTimerOption}
        aiEnabled={aiEnabled}
        setAiEnabled={setAiEnabled}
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
        />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 md:pb-8 relative">
          {privacyMode && (
            <div className="mb-6 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-xl p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3 text-[var(--text-primary)]">
                <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                <p className="text-sm font-medium">You are currently in <strong className="text-[var(--accent)]">Private Mode</strong>. Tracking is off.</p>
              </div>
              <button 
                onClick={() => setViewMode('settings')}
                className="text-xs font-bold bg-[var(--surface-elevated)] hover:bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                Turn off in Settings
              </button>
            </div>
          )}

          {viewMode === 'explore' && (
            <ExploreView 
              onPlayTrack={handlePlayTrack}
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
              onSearch={(q) => setSearchQuery(q)}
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
                setPlaylists(prev => prev.map(p => {
                  if (p.id === pId) {
                    return { ...p, songs: [...p.songs, t] };
                  }
                  return p;
                }));
                showToast(`Added to playlist`);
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
                  description: likedSongsMeta.description
                },
                ...playlists
              ]}
               onPlayPlaylist={(p) => { if (p.songs.length) { setQueue(p.songs.slice(1)); handlePlayTrack(p.songs[0], false); showToast(`Playing ${p.name}`); } }}
               onAddToQueue={handleAddToQueue}
               onCreatePlaylist={(name, description) => { setPlaylists(prev => [...prev, {id: 'local_' + Date.now().toString(), name, description, songs: [], createdAt: Date.now(), isLocal: true}]); showToast('Playlist created'); }}
               onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}
               onDeletePlaylist={(id) => setPlaylists(prev => prev.filter(p => p.id !== id))}
               onRemoveTrackFromPlaylist={(t, pId) => {
                 if (pId === 'liked_songs') {
                   handleToggleLike(t);
                   return;
                 }
                 setPlaylists(prev => prev.map(p => {
                   if (p.id === pId) return { ...p, songs: p.songs.filter(s => s.videoId !== t.videoId) };
                   return p;
                 }));
               }}
               onPlayTrack={(t, idx, allSongs) => { const songList = allSongs || [t]; const i = typeof idx === 'number' ? idx : songList.findIndex(s => s.videoId === t.videoId); setQueue(songList.slice((i >= 0 ? i : 0) + 1)); handlePlayTrack(t, false); }}
               onAddToPlaylist={(t, pId) => {
                 if (pId === 'liked_songs') {
                   if (!likedSongs.some(l => l.videoId === t.videoId)) handleToggleLike(t);
                   else showToast('Already in Liked Songs');
                   return;
                 }
                 setPlaylists(prev => prev.map(p => {
                   if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                   return p;
                 }));
                 showToast('Added to playlist');
               }}
               onUpdatePlaylist={(id, updates) => {
                 if (id === 'liked_songs') {
                   if (updates.songs) {
                     setLikedSongs(updates.songs);
                     localStorage.setItem('likedSongs', JSON.stringify(updates.songs));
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
                 setPlaylists(prev => prev.map(p => {
                   if (p.id === id) return { ...p, ...updates };
                   return p;
                 }));
               }}
               viewPlaylistsMode={viewPlaylistsMode}
               setViewPlaylistsMode={setViewPlaylistsMode}
            />
          )}

          {viewMode === 'settings' && (
             <SettingsView 
               exploreConfig={exploreConfig}
               setExploreConfig={setExploreConfig}
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
               sleepSecondsLeft={sleepSecondsLeft}
               sleepTimerOption={sleepTimerOption}
               handleSetSleepTimer={(mins) => {
                 setSleepTimerOption(mins);
                 if (mins > 0) setSleepSecondsLeft(mins * 60);
                 else setSleepSecondsLeft(null);
               }}
               onClearHistory={() => {
                 setHistory([]);
                 localStorage.removeItem('music_history');
                 localStorage.removeItem('music_user_actions');
                 showToast('Listening history & activity cleared');
               }}
               onClearPlaylists={() => setPlaylists([])}
               showToast={showToast}
               activityLog={history}
               currentTrack={currentTrack}
               isPlaying={isPlaying}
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
               <div className="flex items-center justify-between mb-8">
                 <h2 className="text-3xl font-black text-[var(--text-primary)]">Queue</h2>
               </div>
               {queue.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <div className="text-[var(--text-muted)]">Queue is empty</div>
                 </div>
               ) : (
                 <div className="bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)] p-4">
                   <QueueList
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
                     queue={queue} currentTrack={currentTrack}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                       setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));
                       showToast("Added to playlist");
                     }}
                     onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
                     currentTrackIndex={null}
                     onPlay={(i) => {
                       const track = queue[i];
                       setQueue(prev => prev.slice(i + 1));
                       handlePlayTrack(track, false);
                     }}
                     onReorder={setQueue}
                     onRemove={(i) => setQueue(prev => prev.filter((_, idx) => idx !== i))}

                   />
                 </div>
               )}
             </div>
          )}

          {viewMode === 'liked' && (
            <div className="p-4 sm:p-8 pb-32 animate-in fade-in duration-300">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-[var(--accent)] to-[#818cf8] rounded-2xl flex items-center justify-center shadow-lg-tone text-white">
                  <Heart className="w-8 h-8 sm:w-10 sm:h-10 fill-current" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">Liked Songs</h2>
                  <p className="text-sm font-medium text-[var(--text-secondary)] mt-1">{likedSongs.length} songs</p>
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
                    setPlaylists(prev => prev.map(p => {
                      if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                      return p;
                    }));
                    showToast("Added to playlist");
                  }}
                  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
                  onAlbumClick={handleAlbumClick}
                  onArtistClick={handleArtistClick}
                />
              ) : (
                <div className="text-center py-20 text-[var(--text-muted)] font-bold">
                  No liked songs yet.
                </div>
              )}
            </div>
          )}

                    {viewMode === 'radio' && (
             <div className="max-w-4xl mx-auto pb-24">
               <div className="flex items-center justify-between mb-8">
                 <h2 className="text-3xl font-black text-[var(--text-primary)]">{radioTracks?.title || 'Song Radio'}</h2>
               </div>
               {!radioTracks || radioTracks.tracks.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <div className="text-[var(--text-muted)]">No radio session active. Start a radio from any track!</div>
                 </div>
               ) : (
                 <div className="bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)] overflow-hidden">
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
               <div className="flex items-center justify-between mb-8">
                 <h2 className="text-3xl font-black text-[var(--text-primary)]">History</h2>
               </div>
               
               {history.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <div className="text-[var(--text-muted)]">No listening history yet</div>
                 </div>
               ) : (
                 <div className="bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)] overflow-hidden">
                   <TrackList
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
                     tracks={history.map(h => h.song)}
                     currentTrackId={currentTrack?.videoId}
                     currentTrack={currentTrack}
                     isPlaying={isPlaying}
                     onPlay={(track) => handlePlayTrack(track)}
                     onAddToQueue={handleAddToQueue}
                     onRemove={(track) => {
                       setHistory(prev => prev.filter(h => !isSameTrack(h.song, track)));
                       showToast("Removed from history");
                     }}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                        setPlaylists(prev => prev.map(p => {
                          if (p.id === pId) {
                            return { ...p, songs: [...p.songs, t] };
                          }
                          return p;
                        }));
                        showToast(`Added to playlist`);
                     }}
                   />
                 </div>
               )}
             </div>
          )}
          
          {viewMode === 'admin' && (
            <AdminView 
              showToast={showToast}
            />
          )}
          
          {viewMode === 'artist' && selectedArtistId && (
            <ArtistView
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
               onAlbumClick={handleAlbumClick}
               onArtistClick={handleArtistClick}
               id={selectedArtistId}
               name={selectedArtistName}
               onPlay={(t, idx, songs) => {
                 if (songs && songs.length > 0) {
                   const i = typeof idx === 'number' ? idx : songs.findIndex((s: any) => s.videoId === t.videoId);
                   setQueue(songs.slice((i >= 0 ? i : 0) + 1));
                 }
                 handlePlayTrack(t, false);
               }}
               onAddToQueue={handleAddToQueue}
               playlists={playlists}
               onAddToPlaylist={(t: YTSong, pId: string) => {
                 setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));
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
                 setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));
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
            onVolumeChange={(vol) => setVolume(vol)}
            onPositionChange={(time, duration) => {
              if (typeof duration === 'number' && !isNaN(duration) && duration > 0) {
                activeDurationRef.current = Math.round(duration);
              }
              if (typeof time === 'number' && !isNaN(time) && time >= 0) {
                localStorage.setItem('last_playback_position', time.toString());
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
                    const nextTotal = resolvedTotal > 0 ? resolvedTotal : (top.totalDuration || 0);
                    if (nextPlayed === top.playedDuration && nextTotal === top.totalDuration) {
                      return prev;
                    }
                    const updatedTop: ActivityLogItem = {
                      ...top,
                      playedDuration: nextTotal > 0 ? Math.min(nextPlayed, nextTotal) : nextPlayed,
                      totalDuration: nextTotal,
                      skipped: (nextPlayed >= 30 || (nextTotal > 0 && nextPlayed / nextTotal >= 0.35)) ? false : top.skipped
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
        <div className="w-80 border-l border-[var(--border-str)] bg-[var(--surface-raised)] flex flex-col">
          <div className="p-4 border-b border-[var(--border-str)] font-bold text-lg">Queue</div>
          <div className="flex-1 overflow-y-auto p-4">
             <QueueList
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
               onAlbumClick={handleAlbumClick}
               onArtistClick={handleArtistClick}
               queue={queue}
               currentTrack={currentTrack}
               playlists={playlists}
               onAddToPlaylist={(t, pId) => {
                 setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));
                 showToast("Added to playlist");
               }}
               onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
               currentTrackIndex={null}
               onPlay={(i) => {
                 const track = queue[i];
                 setQueue(prev => prev.slice(i + 1));
                 handlePlayTrack(track, false);
               }}
               onReorder={setQueue}
               onRemove={(i) => setQueue(prev => prev.filter((_, idx) => idx !== i))}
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <h3 className="text-[var(--text-primary)] font-black text-xl mb-1">Create New Playlist</h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4 truncate">
              Starting with "{createPlaylistTrack.name}"
            </p>
            <input
              type="text"
              value={newTrackPlaylistName || ''}
              onChange={(e) => setNewTrackPlaylistName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  submitCreatePlaylistWithTrack(newTrackPlaylistName.trim() || 'New Playlist', newTrackPlaylistDesc.trim());
                  setNewTrackPlaylistName('');
                  setNewTrackPlaylistDesc('');
                }
              }}
              placeholder="Playlist name..."
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-bold text-sm focus:outline-none focus:border-[var(--accent)] mb-4"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => { setCreatePlaylistTrack(null); setNewTrackPlaylistName(''); setNewTrackPlaylistDesc(''); }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  submitCreatePlaylistWithTrack(newTrackPlaylistName.trim() || 'New Playlist', newTrackPlaylistDesc.trim());
                  setNewTrackPlaylistName('');
                  setNewTrackPlaylistDesc('');
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-black bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
              >
                Create & Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

