import React, { useState, useEffect, useRef } from 'react';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { TrackList } from './components/TrackList';
import { Player } from './components/Player';
import { QueueList } from './components/QueueList';
import { PlaylistsView } from './components/PlaylistsView';
import { ExploreView } from './components/ExploreView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { AlbumView } from './components/AlbumView';
import { ArtistView } from './components/ArtistView';
import { ShareDialog } from './components/ShareDialog';
import { PrivateServerView } from './components/PrivateServerView';
import { AdminView } from './components/AdminView';
import { EntrancePolicyModal } from './components/EntrancePolicyModal';
import { DeviceSyncModal } from './components/DeviceSyncModal';
import { AuthModal } from './components/AuthModal';
import { YTSearchResult, YTSong, YTPlaylist, ActivityLogItem } from './types';
import { Music, Info, Sparkles, History, Smartphone, Check, Clock, Search, ListMusic, Settings, WifiOff, Library, Download, Repeat, Compass } from 'lucide-react';
import { cacheAudio, removeCachedAudio, clearAudioCache } from './lib/cache';

const CURRENT_CLIENT_VERSION = 2;

export default function App() {

  

  

  
  const [appInitLoading, setAppInitLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppInitLoading(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, []);
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  
  // Entrance Music Disclaimer Policy
  const [hasAcceptedMusicPolicy, setHasAcceptedMusicPolicy] = useState(() => {
    return localStorage.getItem('hasAcceptedMusicPolicy') === 'true';
  });

  // User Account Profile (Username <= 18 chars, PIN = 4 digits)
  const [userProfile, setUserProfile] = useState<{ username: string; pin: string } | null>(() => {
    try {
      const saved = localStorage.getItem('userProfile');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  // Custom User AI Server Config
  const [userAiConfig, setUserAiConfig] = useState<{ provider: string; baseUrl: string; model: string; apiKey: string; customDns?: string } | null>(() => {
    try {
      const saved = localStorage.getItem('userAiConfig');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  // Modals visibility
  const [isDeviceSyncOpen, setIsDeviceSyncOpen] = useState(false);
  
  const [showMergePrompt, setShowMergePrompt] = useState(false);
  const [pendingMergeProfile, setPendingMergeProfile] = useState<any>(null);

  const performMerge = (profile: any) => {
    // If we have local data, we could push it to the server or just keep it
    // For now we will just accept it
    handleSaveUserProfile(profile);
    setShowMergePrompt(false);
    setPendingMergeProfile(null);
    showToast("Data merged successfully!");
  };

  const performDeleteLocal = (profile: any) => {
    // Clear local data before logging in
    setPlaylists([]);
    setHistory([]);
    setDownloadedSongs([]);
    handleSaveUserProfile(profile);
    setShowMergePrompt(false);
    setPendingMergeProfile(null);
    showToast("Local data deleted. Logged in successfully.");
  };

  const handleAuthComplete = (profile: any) => {
    if (!profile) {
      handleSaveUserProfile(profile);
      return;
    }
    // Check if there is local data
    if (playlists.length > 0 || history.length > 0 || downloadedSongs.length > 0) {
      setPendingMergeProfile(profile);
      setShowMergePrompt(true);
    } else {
      handleSaveUserProfile(profile);
    }
  };

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleSaveUserProfile = (profile: { username: string; pin: string } | null) => {
    setUserProfile(profile);
    if (profile) {
      localStorage.setItem('userProfile', JSON.stringify(profile));
    } else {
      localStorage.removeItem('userProfile');
    }
  };

  const handleSaveUserAiConfig = (config: { provider: string; baseUrl: string; model: string; apiKey: string; customDns?: string }) => {
    setUserAiConfig(config);
    localStorage.setItem('userAiConfig', JSON.stringify(config));
  };

  const getLocalStateData = () => {
    return {
      userProfile,
      userAiConfig,
      playlists,
      history,
      downloadedSongs,
      aiEnabled,
      privacyMode
    };
  };

  const handleSyncComplete = (syncedData: any) => {
    if (syncedData.userProfile) handleSaveUserProfile(syncedData.userProfile);
    if (syncedData.userAiConfig) handleSaveUserAiConfig(syncedData.userAiConfig);
    if (syncedData.playlists) {
      setPlaylists(syncedData.playlists);
      localStorage.setItem('userPlaylists', JSON.stringify(syncedData.playlists));
    }
    if (syncedData.history) {
      setHistory(syncedData.history);
      localStorage.setItem('musicHistory', JSON.stringify(syncedData.history));
    }
    if (syncedData.activeDevices) setActiveDevices(syncedData.activeDevices);
    if (syncedData.searchHistory) localStorage.setItem('searchHistory', JSON.stringify(syncedData.searchHistory));
    if (syncedData.followedArtists) {
      localStorage.setItem('followedArtists', JSON.stringify(syncedData.followedArtists));
      window.dispatchEvent(new Event('followedArtistsUpdated'));
    }
    if (syncedData.savedAlbums) {
      localStorage.setItem('savedAlbums', JSON.stringify(syncedData.savedAlbums));
      window.dispatchEvent(new Event('savedAlbumsUpdated'));
    }
    if (syncedData.downloadedSongs) {
      setDownloadedSongs(syncedData.downloadedSongs);
      localStorage.setItem('downloadedSongs', JSON.stringify(syncedData.downloadedSongs));
    }
  };




 
 // Initialize states from localStorage
 const [hasAcceptedWarning, setHasAcceptedWarning] = useState(() => {
 return localStorage.getItem('hasAcceptedWarning') === 'true';
 });
 const [aiEnabled, setAiEnabled] = useState(() => {
 const saved = localStorage.getItem('aiEnabled');
 return saved !== null ? saved === 'true' : true;
 });
 const [queue, setQueue] = useState<YTSong[]>(() => {
 try {
 const saved = localStorage.getItem('musicQueue');
 return saved ? JSON.parse(saved) : [];
 } catch { return []; }
 });
 const [currentTrackIndex, setCurrentTrackIndex] = useState<number | null>(() => {
 const saved = localStorage.getItem('currentTrackIndex');
 return saved !== null ? Number(saved) : null;
 });
 const [volume, setVolume] = useState<number>(() => {
 const saved = localStorage.getItem('playerVolume');
 return saved !== null ? Number(saved) : 0.8;
 });
 const [playbackPositions, setPlaybackPositions] = useState<Record<string, number>>(() => {
 try {
 const saved = localStorage.getItem('playbackPositions');
 return saved ? JSON.parse(saved) : {};
 } catch { return {}; }
 });
 const [history, setHistory] = useState<YTSong[]>(() => {
 try {
 const saved = localStorage.getItem('musicHistory');
 return saved ? JSON.parse(saved) : [];
 } catch { return []; }
 });
 
 const [activityLog, setActivityLog] = useState<ActivityLogItem[]>(() => {
 try {
 const saved = localStorage.getItem('musicActivityLog');
 return saved ? JSON.parse(saved) : [];
 } catch { return []; }
 });
 const [downloadedSongs, setDownloadedSongs] = useState<YTSong[]>(() => {
 try {
 const saved = localStorage.getItem('downloadedSongs');
 return saved ? JSON.parse(saved) : [];
 } catch { return []; }
 });

 // Unique playlist local storage sync
 const [playlists, setPlaylists] = useState<YTPlaylist[]>(() => {
 try {
 const saved = localStorage.getItem('userPlaylists');
 const loaded = saved ? JSON.parse(saved) : [];
 if (!loaded.some((p: YTPlaylist) => p.id === 'local_liked')) {
 loaded.unshift({
 id: 'local_liked',
 name: 'Liked Songs',
 description: 'Your favorite tracks saved to this browser.',
 songs: [],
 createdAt: Date.now(),
 isLocal: true,
 thumbnails: [{ url: 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=300&auto=format&fit=crop', width: 300, height: 300 }]
 });
 }
 return loaded;
 } catch { return []; }
 });

 const searchParams = new URLSearchParams(window.location.search);
  const [currentSearchQuery, setCurrentSearchQuery] = useState(searchParams.get("q") || "");
 const [activeSearchTab, setActiveSearchTab] = useState(searchParams.get("tab") || "all");
 const [searchResults, setSearchResults] = useState<YTSong[]>([]);
 const [isPlaying, setIsPlaying] = useState(false);
 const [isLoading, setIsLoading] = useState(false);
 const [hasSearched, setHasSearched] = useState(!!searchParams.get("q"));
 const [viewMode, setViewMode] = useState<'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist' | 'private' | 'admin'>(() => {
   const v = searchParams.get("view");
   if (v === 'admin' || window.location.pathname.includes('/admin') || searchParams.get("q") === '/admin') return 'admin';
   return (v as any) || 'explore';
 });

 useEffect(() => {
   const handleNavigate = (e: CustomEvent) => {
     if (e.detail) {
       setViewMode(e.detail as any);
     }
   };
   window.addEventListener('navigateToView', handleNavigate as EventListener);
   return () => window.removeEventListener('navigateToView', handleNavigate as EventListener);
 }, []);
 const [viewPlaylistsMode, setViewPlaylistsMode] = useState<'list' | 'detail'>('list');
 const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(searchParams.get("album") || null);
  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string | null>(searchParams.get("albumTitle") || null);
  const [selectedAlbumArtist, setSelectedAlbumArtist] = useState<string | null>(searchParams.get("albumArtist") || null);
 const [selectedArtistId, setSelectedArtistId] = useState<string | null>(searchParams.get("artist") || null);
 const [isSettingsOpen, setIsSettingsOpen] = useState(searchParams.get("settings") === "true");
 const [toastMessage, setToastMessage] = useState<string | null>(null);
 const [privacyMode, setPrivacyMode] = useState(() => localStorage.getItem('privacyMode') === 'true');
 const [shareData, setShareData] = useState<{isOpen: boolean; track?: YTSong; type: 'track' | 'album' | 'artist'; id?: string; name?: string; artist?: string}>({isOpen: false, type: 'track'});

 useEffect(() => {
   const handleShare = (e: CustomEvent) => {
     setShareData({ isOpen: true, ...e.detail });
   };
   window.addEventListener('openShare', handleShare as EventListener);
   return () => window.removeEventListener('openShare', handleShare as EventListener);
 }, []);
 const closeShare = () => setShareData(prev => ({ ...prev, isOpen: false }));

 useEffect(() => {
   localStorage.setItem('privacyMode', String(privacyMode));
 }, [privacyMode]);

 const showToast = (msg: string) => {
 setToastMessage(msg);
 setTimeout(() => setToastMessage(null), 3000);
 };

 
  // URL Sync
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const currentView = params.get('view') || 'explore';
    const currentQ = params.get('q') || '';
    const currentTab = params.get('tab') || 'all';
    const currentAlbum = params.get('album') || '';
    const currentAlbumTitle = params.get('albumTitle') || '';
    const currentAlbumArtist = params.get('albumArtist') || '';
    const currentArtist = params.get('artist') || '';
    const currentSettings = params.get('settings') === 'true';
    
    if (viewMode !== currentView || currentSearchQuery !== currentQ || activeSearchTab !== currentTab || (selectedAlbumId||'') !== currentAlbum || (selectedAlbumTitle||'') !== currentAlbumTitle || (selectedAlbumArtist||'') !== currentAlbumArtist || (selectedArtistId||'') !== currentArtist || isSettingsOpen !== currentSettings) {
      const newParams = new URLSearchParams();
      newParams.set('view', viewMode);
      if (currentSearchQuery) newParams.set('q', currentSearchQuery);
      if (activeSearchTab !== 'all') newParams.set('tab', activeSearchTab);
      if (selectedAlbumId) newParams.set('album', selectedAlbumId);
      if (selectedAlbumTitle) newParams.set('albumTitle', selectedAlbumTitle);
      if (selectedAlbumArtist) newParams.set('albumArtist', selectedAlbumArtist);
      if (selectedArtistId) newParams.set('artist', selectedArtistId);
      if (isSettingsOpen) newParams.set('settings', 'true');
      
      const newUrl = window.location.pathname + (newParams.toString() ? '?' + newParams.toString() : '');
      window.history.pushState(null, '', newUrl);
    }
  }, [viewMode, currentSearchQuery, activeSearchTab, selectedAlbumId, selectedAlbumTitle, selectedAlbumArtist, selectedArtistId, isSettingsOpen]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setViewMode((params.get('view') as any) || 'explore');
      setCurrentSearchQuery(params.get('q') || "");
      setActiveSearchTab(params.get('tab') || "all");
      setSelectedAlbumId(params.get('album') || null);
      setSelectedAlbumTitle(params.get('albumTitle') || null);
      setSelectedAlbumArtist(params.get('albumArtist') || null);
      setSelectedArtistId(params.get('artist') || null);
      setIsSettingsOpen(params.get('settings') === 'true');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Internet connectivity monitor
 const [isOffline, setIsOffline] = useState(!navigator.onLine);

 // Sleep timer configurations
 const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);
 const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [activeDevices, setActiveDevices] = useState<string[]>([]);

 // Connection listeners
 useEffect(() => {
 const handleOnline = () => {
 setIsOffline(false);
 };
 const handleOffline = () => {
 setIsOffline(true);
 setViewMode('downloads'); // SPECIFICATION-COMPLIANT: Whenever offline, automatically open a downloads page!
 };
 window.addEventListener('online', handleOnline);
 window.addEventListener('offline', handleOffline);
 return () => {
 window.removeEventListener('online', handleOnline);
 window.removeEventListener('offline', handleOffline);
 };
 }, []);

 // Update validation hook
 useEffect(() => {
 const checkVersion = async () => {
 try {
 const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
 if (!isStandalone) return;
 
 const res = await fetch('/api/version');
 if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
 const data = await res.json();
 
 if (data.version > CURRENT_CLIENT_VERSION) {
 setShowUpdatePrompt(true);
 }
 } catch (e) {
 console.error("Failed to check version", e);
 }
 };
 checkVersion();
 }, []);

 // Sleep countdown effect
 useEffect(() => {
 if (sleepSecondsLeft === null) return;

 if (sleepSecondsLeft <= 0) {
 setIsPlaying(false);
 setSleepTimerOption(0);
 setSleepSecondsLeft(null);
 return;
 }

 const interval = setInterval(() => {
 setSleepSecondsLeft((prev) => {
 if (prev === null || prev <= 1) {
 setIsPlaying(false);
 setSleepTimerOption(0);
 return null;
 }
 return prev - 1;
 });
 }, 1000);

 return () => clearInterval(interval);
 }, [sleepSecondsLeft]);

 const handleSetSleepTimer = (minutes: number) => {
 setSleepTimerOption(minutes);
 if (minutes === 0) {
 setSleepSecondsLeft(null);
 } else {
 setSleepSecondsLeft(minutes * 60);
 }
 };
 
 // To avoid duplicate related fetching
 const lastFetchedRelatedFor = useRef<string | null>(null);

 // Persistence hooks
 useEffect(() => {
 localStorage.setItem('hasAcceptedWarning', String(hasAcceptedWarning));
 localStorage.setItem('aiEnabled', String(aiEnabled));
 }, [hasAcceptedWarning, aiEnabled]);

 useEffect(() => {
 localStorage.setItem('musicQueue', JSON.stringify(queue));
 }, [queue]);

 useEffect(() => {
 if (currentTrackIndex !== null) {
 localStorage.setItem('currentTrackIndex', String(currentTrackIndex));
 if (aiEnabled && queue.length > 0 && currentTrackIndex >= queue.length - 2) {
 fetchRelatedSongs(queue[currentTrackIndex], true);
 }
 } else {
 localStorage.removeItem('currentTrackIndex');
 }
 }, [currentTrackIndex, aiEnabled, queue.length]);

 useEffect(() => {
 localStorage.setItem('playerVolume', String(volume));
 }, [volume]);

 useEffect(() => {
 localStorage.setItem('playbackPositions', JSON.stringify(playbackPositions));
 }, [playbackPositions]);

 useEffect(() => {
 localStorage.setItem('musicHistory', JSON.stringify(history));
 }, [history]);

 useEffect(() => {
 localStorage.setItem('musicActivityLog', JSON.stringify(activityLog));
 }, [activityLog]);

 useEffect(() => {
 localStorage.setItem('downloadedSongs', JSON.stringify(downloadedSongs));
 }, [downloadedSongs]);

 useEffect(() => {
 localStorage.setItem('userPlaylists', JSON.stringify(playlists));
 }, [playlists]);

     const handleDownload = async (track: YTSong) => {
    // Add to local state/storage
    setDownloadedSongs(prev => {
      if (prev.find(t => t.videoId === track.videoId)) return prev;
      return [track, ...prev];
    });

    showToast(`Caching "${track.name}" for offline playback...`);

    try {
      const response = await fetch(`/api/download?videoId=${track.videoId}&title=${encodeURIComponent(track.name)}`);
      if (!response.ok) throw new Error("Failed to fetch audio");
      const blob = await response.blob();
      
      await cacheAudio(track.videoId, blob);
      
      showToast(`"${track.name}" cached successfully!`);
    } catch (error) {
      console.error(error);
      showToast(`Failed to cache "${track.name}"`);
    }
  };

   const handleRemoveDownload = async (track: YTSong) => {
    setDownloadedSongs(prev => prev.filter(t => t.videoId !== track.videoId));
    try {
      await removeCachedAudio(track.videoId);
      showToast(`Removed "${track.name}" from cache`);
    } catch(e) {}
  };

 // Playlists control hooks
   const handleCreatePlaylistWithTracks = (name: string, description: string | undefined, tracks: YTSong[]) => {
    const newPlaylist: YTPlaylist = {
      id: `local_${Date.now()}`,
      name,
      description: description || 'No description provided.',
      songs: tracks,
      createdAt: Date.now(),
      isLocal: true,
    };
    setPlaylists(prev => [newPlaylist, ...prev]);
  };

  const handleCreatePlaylist = (name: string, description?: string) => {
 const newPlaylist: YTPlaylist = {
 id:`local_${Date.now()}`,
 name,
 description: description || 'No description provided.',
 songs: [],
 createdAt: Date.now(),
 isLocal: true,
 };
 setPlaylists(prev => [newPlaylist, ...prev]);
 };

 const handleImportPlaylist = (playlist: YTPlaylist) => {
 const importedPlaylist: YTPlaylist = {
 ...playlist,
 id:`local_import_${Date.now()}`,
 isLocal: true,
 createdAt: Date.now(),
 };
 setPlaylists(prev => {
 // Prevent duplicating the exact playlist if somehow double clicked
 if (prev.some(p => p.name === playlist.name && p.isLocal)) return prev;
 return [importedPlaylist, ...prev];
 });
 };

 const handleDeletePlaylist = (id: string) => {
 if (id === 'local_liked') {
 showToast("The Liked Songs playlist cannot be deleted.");
 return;
 }
 setPlaylists(prev => prev.filter(p => p.id !== id));
 };

 const handleAddToPlaylist = (track: YTSong, playlistId: string) => {
 setPlaylists(prev => prev.map(p => {
 if (p.id === playlistId) {
 // Prevent duplicate songs
 if (p.songs.some(s => s.videoId === track.videoId)) {
 showToast(`Already in"${p.name}"`);
 return p;
 }
 showToast(`Added to"${p.name}"`);
 return {
 ...p,
 songs: [...p.songs, track]
 };
 }
 return p;
 }));
 };

 const handleCreatePlaylistWithTrack = (track: YTSong) => {
 const name = prompt("Enter new playlist name / title:");
 if (name && name.trim()) {
 const newPlaylist: YTPlaylist = {
 id:`local_${Date.now()}`,
 name: name.trim(),
 description:`Custom playlist initialized with ${track.name}`,
 songs: [track],
 createdAt: Date.now(),
 isLocal: true,
 };
 setPlaylists(prev => [newPlaylist, ...prev]);
 showToast(`Playlist"${newPlaylist.name}" created`);
 }
 };

 const handleRemoveTrackFromPlaylist = (track: YTSong, playlistId: string) => {
 setPlaylists(prev => prev.map(p => {
 if (p.id === playlistId) {
 return {
 ...p,
 songs: p.songs.filter(s => s.videoId !== track.videoId)
 };
 }
 return p;
 }));
 };

 const handlePlayPlaylist = (playlist: YTPlaylist) => {
 if (playlist.songs.length === 0) return;
 setQueue(playlist.songs);
 setCurrentTrackIndex(0);
 setIsPlaying(true);
 };

 // Recommendations trigger
 const fetchRelatedSongs = async (song: YTSong, silent: boolean = false) => {
 if (!aiEnabled) {
 if (!silent) showToast("Please enable Continuous Auto-Play in settings first.");
 return; 
 }
 // We remove the strict lastFetchedRelatedFor cache so 'More like this' can be spam-clicked if wanted
 // But if silent (auto-play), we should protect against duplicated firing on the same song
 if (silent && lastFetchedRelatedFor.current === song.videoId) return;
 if (silent) lastFetchedRelatedFor.current = song.videoId;

 if (!silent) showToast(`Finding tracks like"${song.name}"...`);

 try {
 const cookie = localStorage.getItem('ytm_cookie') || '';
 const res = await fetch('/api/ytmusic/related-songs', {
 method: 'POST',
 headers: { 
 'Content-Type': 'application/json',
 'x-yt-cookie': cookie
 },
 body: JSON.stringify({ currentSong: song }),
 });
 if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
 throw new Error("Failed to fetch recommendations");
 }
 const data = await res.json();
 if (data.songs && data.songs.length > 0) {
 setQueue(prev => {
 const existingIds = new Set(prev.map(t => t.videoId));
 const newSongs = data.songs.filter((t: YTSong) => !existingIds.has(t.videoId));
 if (newSongs.length > 0) {
 if (!silent) setTimeout(() => showToast(`Added ${newSongs.length} recommended tracks to queue`), 500);
 } else {
 if (!silent) setTimeout(() => showToast(`No new recommendations found`), 500);
 }
 return [...prev, ...newSongs];
 });
 } else {
 if (!silent) showToast("No recommendations could be found.");
 }
 } catch (err) {
 console.error('Failed to fetch AI related songs', err);
 if (!silent) showToast("Failed to fetch recommendations.");
 }
 };

 const handleSearch = async (query: string, type: string = activeSearchTab) => {
 setCurrentSearchQuery(query);
 setActiveSearchTab(type);
 setViewMode('search');
 setHasSearched(true);
 
 // Save to search history
 if (query.trim()) {
 const stored = JSON.parse(localStorage.getItem('searchHistory') || '[]');
 const updated = [query.trim(), ...stored.filter((q: string) => q !== query.trim())].slice(0, 50);
 localStorage.setItem('searchHistory', JSON.stringify(updated));
 }
 };

 const handlePlayFromSearch = (track: YTSong, index?: number, tracksContext?: YTSong[]) => {
 setPlaybackPositions(prev => ({ ...prev, [track.videoId]: 0 }));
 if (tracksContext && tracksContext.length > 0) {
  setQueue(tracksContext);
  setCurrentTrackIndex(index || 0);
 } else {
  setQueue([track]);
  setCurrentTrackIndex(0);
 }
 setIsPlaying(true);
 };

 const handleStartRadio = (track: YTSong) => {
 setPlaybackPositions(prev => ({ ...prev, [track.videoId]: 0 }));
 setQueue([track]);
 setCurrentTrackIndex(0);
 setIsPlaying(true);
 fetchRelatedSongs(track);
 showToast(`Started radio based on"${track.name}"`);
 };

 const handlePlayFromQueue = (index: number) => {
 const track = queue[index];
 if (track) setPlaybackPositions(prev => ({ ...prev, [track.videoId]: 0 }));
 setCurrentTrackIndex(index);
 setIsPlaying(true);
 };

 const handleAddToQueue = (track: YTSong) => {
 setQueue(prev => {
 // Prevent duplicates in queue
 if (prev.some(t => t.videoId === track.videoId)) {
 showToast(`"${track.name}" is already in queue!`);
 return prev;
 }
 showToast(`Added"${track.name}" to queue`);
 return [...prev, track];
 });
 if (currentTrackIndex === null) {
 setCurrentTrackIndex(0);
 }
 };

 const handleRemoveFromQueue = (index: number) => {
 setQueue(prev => prev.filter((_, i) => i !== index));
 if (currentTrackIndex !== null) {
 if (index < currentTrackIndex) {
 setCurrentTrackIndex(currentTrackIndex - 1);
 } else if (index === currentTrackIndex) {
 setIsPlaying(false);
 }
 }
 };

 const handleReorderQueue = (newQueue: YTSong[]) => {
 const currentTrackObj = currentTrackIndex !== null ? queue[currentTrackIndex] : null;
 setQueue(newQueue);
 if (currentTrackObj) {
 const newIdx = newQueue.indexOf(currentTrackObj);
 if (newIdx !== -1) setCurrentTrackIndex(newIdx);
 }
 };

 const handleShuffleQueue = () => {
 if (queue.length <= 1) return;

 if (currentTrackIndex === null) {
 const shuffled = [...queue];
 for (let i = shuffled.length - 1; i > 0; i--) {
 const j = Math.floor(Math.random() * (i + 1));
 [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
 }
 setQueue(shuffled);
 return;
 }

 const currentTrackObj = queue[currentTrackIndex];
 const otherTracks = queue.filter((_, i) => i !== currentTrackIndex);

 for (let i = otherTracks.length - 1; i > 0; i--) {
 const j = Math.floor(Math.random() * (i + 1));
 [otherTracks[i], otherTracks[j]] = [otherTracks[j], otherTracks[i]];
 }

 const newQueue = [currentTrackObj, ...otherTracks];
 setQueue(newQueue);
 setCurrentTrackIndex(0);
 };

 const handleNext = () => {
 if (currentTrackIndex !== null) {
 if (currentTrackIndex < queue.length - 1) {
 const nextIdx = currentTrackIndex + 1;
 const nextTrack = queue[nextIdx];
 if (nextTrack) setPlaybackPositions(prev => ({ ...prev, [nextTrack.videoId]: 0 }));
 setCurrentTrackIndex(nextIdx);
 setIsPlaying(true);
 } else if (aiEnabled) {
 // Infinite Radio: fetch related songs and append to queue
 const currentTrackObj = queue[currentTrackIndex];
 setIsLoading(true);
 fetch('/api/ytmusic/related-songs', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 ...(localStorage.getItem('ytm_cookie') ? { 'x-yt-cookie': localStorage.getItem('ytm_cookie')! } : {})
 },
 body: JSON.stringify({ currentSong: currentTrackObj })
 })
 .then(res => {
 if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
 return res.json();
 }
 return { songs: [] };
 })
 .then(data => {
 if (data.songs && data.songs.length > 0) {
 setQueue(prev => {
 const newQueue = [...prev];
 // filter out duplicates
 const added = data.songs.filter((s: YTSong) => !newQueue.some(existing => existing.videoId === s.videoId));
 return [...newQueue, ...added];
 });
 const nextIdx = currentTrackIndex + 1;
 // If the auto-queue fetched tracks, the very next one will be at index + 1, so we want it at 0 position.
 setPlaybackPositions(prev => ({ ...prev, [data.songs[0].videoId]: 0 }));
 setCurrentTrackIndex(nextIdx);
 setIsPlaying(true);
 }
 })
 .catch(e => console.error("Radio fetch error", e))
 .finally(() => setIsLoading(false));
 } else {
 setIsPlaying(false);
 }
 }
 };

 const handleRemoveFromHistory = (trackToDelete: YTSong) => {
 setHistory(prev => prev.filter(t => t.videoId !== trackToDelete.videoId));
 };

 const handlePrevious = () => {
 if (currentTrackIndex !== null && currentTrackIndex > 0) {
 const prevIdx = currentTrackIndex - 1;
 const prevTrack = queue[prevIdx];
 if (prevTrack) setPlaybackPositions(prev => ({ ...prev, [prevTrack.videoId]: 0 }));
 setCurrentTrackIndex(prevIdx);
 setIsPlaying(true);
 }
 };

 const currentSessionMaxPositionRef = useRef<number>(0);
 
 const handleDurationUpdate = (duration: number) => {
    if (!currentTrack) return;
    if (currentTrack.duration !== duration) {
      // update queue
      setQueue(prev => {
        const newQueue = [...prev];
        if (currentTrackIndex !== null && newQueue[currentTrackIndex]) {
          newQueue[currentTrackIndex] = { ...newQueue[currentTrackIndex], duration };
        }
        return newQueue;
      });
      // update history
      setHistory(prev => prev.map(t => t.videoId === currentTrack.videoId ? { ...t, duration } : t));
    }
  };

  const handlePositionChange = (videoId: string, time: number) => {
 setPlaybackPositions(prev => ({
 ...prev,
 [videoId]: time
 }));
 if (currentTrack?.videoId === videoId) {
 currentSessionMaxPositionRef.current = Math.max(currentSessionMaxPositionRef.current, time);
 }
 };

 const handleWarningSubmit = (enableAi: boolean) => {
 setAiEnabled(enableAi);
 setHasAcceptedWarning(true);
 };

 const currentTrack = currentTrackIndex !== null && queue.length > 0 && currentTrackIndex < queue.length 
 ? queue[currentTrackIndex] 
 : null;

 const lastTrackRef = useRef<YTSong | null>(null);

 useEffect(() => {
 // Log previous track activity if changed
 if (lastTrackRef.current && lastTrackRef.current.videoId !== currentTrack?.videoId) {
 const prevTrack = lastTrackRef.current;
 const maxPos = currentSessionMaxPositionRef.current;
 const isSkipped = maxPos < prevTrack.duration * 0.8;
 
 const newLog: ActivityLogItem = {
 song: prevTrack,
 playedDuration: maxPos,
 totalDuration: prevTrack.duration,
 skipped: isSkipped,
 timestamp: Date.now()
 };

 if (!privacyMode) {
 setActivityLog(prev => {
 const newList = [newLog, ...prev].slice(0, 500); // keep history of last 500 activities
 return newList;
 });
 }
 }

 if (currentTrack) {
 if (lastTrackRef.current?.videoId !== currentTrack.videoId) {
 currentSessionMaxPositionRef.current = 0; // reset for new track
 }
 lastTrackRef.current = currentTrack;
 } else {
 lastTrackRef.current = null;
 }
 }, [currentTrack]);

 useEffect(() => {
 if (currentTrack && !privacyMode) {
 setHistory(prev => {
 const filtered = prev.filter(t => t.videoId !== currentTrack.videoId);
 return [currentTrack, ...filtered].slice(0, 100);
 });
 }
 }, [currentTrack, privacyMode]);

  if (appInitLoading) {
    return (
      <div className="h-[100dvh] w-full bg-[var(--surface-base)] flex flex-col items-center justify-center font-sans select-none relative overflow-hidden">
        {/* Soft atmospheric rustic gradient highlights matching the terracotta website theme */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[oklch(0.7_0.15_40)]/5 blur-[140px] rounded-full pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[oklch(0.6_0.15_40)]/3 blur-[140px] rounded-full pointer-events-none" />

        <div className="flex flex-col items-center space-y-7 z-10 animate-in fade-in duration-1000">
          <div className="text-center mt-8">
            <h1 className="text-5xl font-black text-[var(--text-primary)] tracking-tighter leading-tight font-display mb-1">Music Touch</h1>
            <p className="text-[var(--text-muted)] text-[10px] tracking-widest font-mono uppercase">Starting Application...</p>
          </div>
          
          
        </div>

        <style>{`
          @keyframes premium-loading {
            0% { left: -60%; width: 50%; opacity: 0.3; }
            50% { left: 20%; width: 70%; opacity: 1; }
            100% { left: 110%; width: 50%; opacity: 0.3; }
          }
        `}</style>
      </div>
    );
  }

  if (!hasAcceptedWarning) {
 return (
 <div className="h-[100dvh] bg-[var(--surface-base)] flex flex-col items-center justify-center font-sans p-6 overflow-y-auto relative">
 <div className="max-w-md w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-8 sm:p-10 flex flex-col shadow-xl-tone space-y-8 my-8 relative z-10" style={{ animation: 'fadeUp 0.6s ease-out backwards' }}>
 
 {/* Logo & Header */}
 <div className="flex flex-col items-center text-center select-none">
 
 <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-none mb-2">Music Touch</h1>
 <p className="text-[var(--text-muted)] text-sm">Offline Browser-Cached Music Arena.</p>
 </div>

 <div className="bg-[var(--surface-elevated)] p-5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] text-sm leading-relaxed shadow-sm-tone space-y-3">
 <strong className="text-[var(--text-primary)] block font-bold tracking-wide flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3 mb-2">
 <ListMusic className="w-4 h-4 text-[var(--accent)] shrink-0" /> Caching & Local Storage
 </strong>
 <p>
 To ensure stable offline capabilities and preserve your files locally, this application stores your playlists, listening history, custom queues, and downloaded audio tracks directly in your <strong className="text-[var(--text-primary)]">secure browser cache and local storage</strong>.
 </p>
 </div>

 {/* Detailed Browser Download Instructions */}
 <div className="border border-[var(--border-subtle)] p-5 rounded-xl space-y-4 bg-[var(--surface-base)] shadow-sm-tone">
 <div className="flex items-center gap-2.5">
 <Smartphone className="w-4 h-4 text-[var(--accent)] shrink-0" />
 <h3 className="text-[var(--text-primary)] font-bold text-sm tracking-wide">Browser App Installation</h3>
 </div>
 
 <div className="space-y-4 text-xs text-[var(--text-secondary)] leading-relaxed">
 <div className="flex gap-3 items-start">
 <div className="font-mono text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-md w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-[10px]">1</div>
 <div>
 <span className="text-[var(--text-primary)] font-bold block mb-0.5">Desktop Browser (Chrome / Edge):</span>
 Look for the <span className="text-[var(--accent)] font-semibold font-mono">Install</span> icon directly in your URL bar, or click <span className="text-[var(--text-primary)]">Settings &gt; Save and Share &gt; Install page as app</span>.
 </div>
 </div>
 
 <div className="flex gap-3 items-start">
 <div className="font-mono text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-md w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-[10px]">2</div>
 <div>
 <span className="text-[var(--text-primary)] font-bold block mb-0.5">iOS Safari (iPhone & iPad):</span>
 Tap Safari's <span className="text-[var(--accent)] font-semibold font-mono">Share</span> button at the bottom of the screen, scroll down, and select <span className="text-[var(--text-primary)] font-bold">"Add to Home Screen"</span>.
 </div>
 </div>

 <div className="flex gap-3 items-start">
 <div className="font-mono text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-md w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-[10px]">3</div>
 <div>
 <span className="text-[var(--text-primary)] font-bold block mb-0.5">Android Chrome:</span>
 Tap the three-dots menu icon on the top right, and select <span className="text-[var(--text-primary)] font-bold">"Install App"</span> or <span className="text-[var(--text-muted)]">"Add to Home Screen"</span>.
 </div>
 </div>
 </div>
 </div>

 {/* Accept Continue Option */}
 <div className="pt-2">
 <button
 onClick={() => handleWarningSubmit(true)}
 className="w-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold py-4 rounded-xl transition flex items-center justify-center gap-2 shadow-sm-tone cursor-pointer active:-translate-y-0 hover:-translate-y-px hover:shadow-lg-tone focus-ring text-sm"
 >
 <Check className="w-5 h-5 text-[var(--text-primary)] shrink-0 font-black" /> Enter Music Player
 </button>
 
 {/* Bug Support Info */}
 <div className="text-center text-[10px] text-[var(--text-muted)] font-medium select-none mt-6 tracking-wide">
 Support: 
 <a href="mailto:shadowfighter6480@gmail.com" className="text-[var(--accent)] hover:underline transition font-mono">
 shadowfighter6480@gmail.com
 </a>
 </div>
 </div>

 </div>
 </div>
 );
 }

 return (
 <div className="h-[100dvh] flex bg-[var(--surface-base)] font-sans text-[var(--text-primary)] overflow-hidden select-none relative">

 {/* Pristine Left Sidebar */}
 <Sidebar 
 viewMode={viewMode}
 setViewMode={setViewMode}
 queueLength={queue.length}
 onOpenSettings={() => setIsSettingsOpen(true)}
 sleepSecondsLeft={sleepSecondsLeft}
 sleepTimerOption={sleepTimerOption}
 handleSetSleepTimer={handleSetSleepTimer}
 aiEnabled={aiEnabled}
 setAiEnabled={setAiEnabled}
 onOpenSyncModal={() => setIsDeviceSyncOpen(true)}
 userProfile={userProfile}

 onOpenAuthModal={() => setIsAuthModalOpen(true)}
 />

 {/* Main Content Pane */}
 <div className={`flex-1 flex flex-col min-w-0 h-full overflow-hidden transition-all duration-300 pb-[100px] md:pb-[90px]`}>
 
 <SearchBar 
 currentQuery={currentSearchQuery}
 activeTab={activeSearchTab}
 onSearch={handleSearch} 
 isLoading={isLoading} 
 onOpenSettings={() => setIsSettingsOpen(true)}
 viewMode={viewMode}
 setViewMode={setViewMode}
 userProfile={userProfile}

 onOpenAuthModal={() => setIsAuthModalOpen(true)}
 />

 {/* Offline Banner alerts */}
 {isOffline && (
 <div className="bg-red-500/20 border-b border-red-500/10 py-2.5 px-4 flex items-center justify-center gap-2 text-xs text-red-400 font-mono transition-opacity">
 <WifiOff className="w-4 h-4 shrink-0" />
 <span>Connection dropped. Displaying downloaded offline songs list.</span>
 </div>
 )}
 
 <div className="flex-1 overflow-hidden flex flex-col min-h-0">
 
 {/* Current view mode routing */}
 {viewMode === 'explore' ? (
 <ExploreView
 onPlayTrack={handlePlayFromSearch}
 onAddToQueue={handleAddToQueue}
 history={history}
 activityLog={activityLog}
 />
 ) : viewMode === 'playlists' ? (
 <PlaylistsView
            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}
            onAlbumClick={(id, title, artist) => { setSelectedAlbumId(id); setSelectedAlbumTitle(title || null); setSelectedAlbumArtist(artist || null); setViewMode('album'); }}
 playlists={playlists}
 onPlayPlaylist={handlePlayPlaylist}
 onCreatePlaylist={handleCreatePlaylist}
          onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}
 onDeletePlaylist={handleDeletePlaylist}
 onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
 onPlayTrack={handlePlayFromSearch}
 onAddToQueue={handleAddToQueue}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 downloadedSongs={downloadedSongs}
 onDownload={handleDownload}
 onAddToPlaylist={handleAddToPlaylist}
 viewPlaylistsMode={viewPlaylistsMode}
 setViewPlaylistsMode={setViewPlaylistsMode}
 onImportPlaylist={handleImportPlaylist}
 />
 ) : viewMode === 'queue' ? (
 <QueueList 
 queue={queue}
 currentTrackIndex={currentTrackIndex}
 onPlay={handlePlayFromQueue}
 onReorder={handleReorderQueue}
 onRemove={handleRemoveFromQueue}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 onShuffle={handleShuffleQueue}
 playlists={playlists}
 onAddToPlaylist={handleAddToPlaylist}
   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
 />
 ) : viewMode === 'history' ? (
 history.length > 0 ? (
 <div className="flex-1 overflow-y-auto pb-32 px-1 sm:px-6 py-4">
 <div className="max-w-5xl mx-auto space-y-4">
 <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] px-2.5">Listening History</h2>
 <TrackList 
 tracks={history} 
 currentTrackId={currentTrack?.videoId}
 onPlay={handlePlayFromSearch} 
 onAddToQueue={handleAddToQueue}
 onRemove={handleRemoveFromHistory}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 downloadedIds={downloadedSongs.map(s => s.videoId)}
 onDownload={handleDownload}
 playlists={playlists}
 onAddToPlaylist={handleAddToPlaylist}
   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}

 />
 </div>
 </div>
 ) : (
 <div className="flex-1 flex flex-col items-center justify-center p-12 text-[var(--text-muted)] select-none">
 <History className="w-10 h-10 text-[var(--border-subtle)] mb-3" />
 <p className="text-xs font-semibold text-[var(--text-secondary)]">Listening history is completely empty.</p>
 </div>
 )
 ) : viewMode === 'downloads' ? (
 downloadedSongs.length > 0 ? (
 <div className="flex-1 overflow-y-auto pb-32 px-1 sm:px-6 py-4">
 <div className="max-w-5xl mx-auto space-y-4">
 <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] px-2.5">Offline Downloads</h2>
 <TrackList 
 tracks={downloadedSongs} 
 currentTrackId={currentTrack?.videoId}
 onPlay={handlePlayFromSearch} 
 onAddToQueue={handleAddToQueue}
 onRemove={handleRemoveDownload}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 downloadedIds={downloadedSongs.map(s => s.videoId)}
 playlists={playlists}
 onAddToPlaylist={handleAddToPlaylist}
   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}

 />
 </div>
 </div>
 ) : (
 <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 pb-32">
 <div className="max-w-md mx-auto bg-[var(--surface-raised)]/60 border border-[var(--surface-raised)] rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
 <div className="w-14 h-14 bg-[var(--accent)]/10 border border-[var(--accent)]/15 rounded-2xl flex items-center justify-center shadow-inner">
 <Download className="w-6 h-6 text-[var(--accent)]" />
 </div>
 
 <div>
 <h2 className="text-base font-bold text-[var(--text-primary)] mb-2 select-none">No Offline Downloads</h2>
 <p className="text-[var(--text-secondary)] text-xs leading-relaxed max-w-sm">
 Your offline archive is empty. Tap the three-dots <span className="text-[var(--accent)]">•••</span> options menu on any track and select <span className="text-[var(--text-primary)]">Download Offline</span> to cache streams directly in your browser.
 </p>
 </div>

 {/* Browser PWA App download instructions */}
 <div className="w-full pt-5 border-t border-[var(--border-str)]/60 text-left space-y-4">
 <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
 <Smartphone className="w-3.5 h-3.5 text-[var(--accent)]" />
 Download App in Browser Only
 </h3>
 <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
 You can download and run this app entirely independent of App Stores. It operates out of browser sandbox caching:
 </p>

 <div className="space-y-3.5 text-[11px] text-[var(--text-secondary)]">
 <div className="flex gap-2.5 items-start">
 <span className="font-mono text-[var(--accent)] px-1.5 py-0.5 bg-[var(--accent)]/10 border border-[var(--accent)]/15 rounded text-[10px] shrink-0 font-bold leading-none">A</span>
 <div>
 <strong className="text-[var(--text-primary)] block">Desktop App (Chrome & My browsers):</strong>
 Look at the right side of your search/address bar and tap the <span className="text-[var(--accent)] font-semibold underline">Install App</span> icon, or click triple dots <span className="text-[var(--text-primary)]">&gt; Save and Share &gt; Install page as app</span>.
 </div>
 </div>

 <div className="flex gap-2.5 items-start">
 <span className="font-mono text-[var(--accent)] px-1.5 py-0.5 bg-[var(--accent)]/10 border border-[var(--accent)]/15 rounded text-[10px] shrink-0 font-bold leading-none">B</span>
 <div>
 <strong className="text-[var(--text-primary)] block">iPhone / iPad Safari:</strong>
 Tap the Safari browser <span className="text-[var(--accent)] font-semibold underline">Share</span> button at the bottom navigation drawer, scroll down, and select <span className="text-[var(--text-primary)] font-bold">"Add to Home Screen"</span>.
 </div>
 </div>

 <div className="flex gap-2.5 items-start">
 <span className="font-mono text-[var(--accent)] px-1.5 py-0.5 bg-[var(--accent)]/10 border border-[var(--accent)]/15 rounded text-[10px] shrink-0 font-bold leading-none">C</span>
 <div>
 <strong className="text-[var(--text-primary)] block">Android Mobile (Chrome):</strong>
 Click on Chrome's options dots near your URL bar and tap <span className="text-[var(--text-primary)] font-bold">"Install App"</span> / <span className="text-[var(--text-primary)]">"Add to Home Screen"</span>.
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 )
 ) : viewMode === 'admin' ? (
 <AdminView
   showToast={showToast}
   onOpenPrivateServer={() => setViewMode('private')}
 />
 ) : viewMode === 'private' ? (
 <PrivateServerView
   userProfile={userProfile}

   onSaveProfile={handleAuthComplete}
  userAiConfig={userAiConfig}
   onSaveAiConfig={handleSaveUserAiConfig}
   showToast={showToast}
 />
 ) : viewMode === 'album' && selectedAlbumId ? (
 <AlbumView
            id={selectedAlbumId}
            title={selectedAlbumTitle}
            artist={selectedAlbumArtist}
            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}
            onSearch={(q) => { handleSearch(q); setViewMode('search'); }}
            onBack={() => setViewMode('search')}
 onPlay={handlePlayFromSearch}
 onAddToQueue={handleAddToQueue}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 downloadedIds={downloadedSongs.map(s => s.videoId)}
 onDownload={handleDownload}
 playlists={playlists}
 onAddToPlaylist={handleAddToPlaylist}
   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}

 />
 ) : viewMode === 'artist' && selectedArtistId ? (
 <ArtistView
            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}
 id={selectedArtistId}
 onBack={() => setViewMode('search')}
 onPlay={handlePlayFromSearch}
 onAddToQueue={handleAddToQueue}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 downloadedIds={downloadedSongs.map(s => s.videoId)}
 onDownload={handleDownload}
 playlists={playlists}
 onAddToPlaylist={handleAddToPlaylist}
   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}

   onAlbumClick={(id, title, artist) => { setSelectedAlbumId(id); setSelectedAlbumTitle(title || null); setSelectedAlbumArtist(artist || null); setViewMode('album'); }}
/>
 ) : viewMode === 'settings' ? (
 <SettingsView
 aiEnabled={aiEnabled}
 setAiEnabled={setAiEnabled}
 sleepSecondsLeft={sleepSecondsLeft}
 sleepTimerOption={sleepTimerOption}
 handleSetSleepTimer={handleSetSleepTimer}
 onClearHistory={() => { if (confirm('Clear entire listening history?')) { setHistory([]); setViewMode('explore'); } }}
 onClearPlaylists={() => { if (confirm('Clear your entire local playlist library?')) { setPlaylists([]); setViewMode('explore'); } }}
 onClearCache={async () => { if (confirm("Clear all downloaded offline music cache?")) { await clearAudioCache(); setDownloadedSongs([]); showToast("Offline cache cleared."); } }}
 showToast={showToast}
 activityLog={activityLog}
 privacyMode={privacyMode}
 setPrivacyMode={setPrivacyMode}
 userProfile={userProfile}

 onOpenAuthModal={() => setIsAuthModalOpen(true)}
 onOpenSyncModal={() => setIsDeviceSyncOpen(true)}
 />
 ) : viewMode === 'search' ? (
 <SearchView 
 query={currentSearchQuery}
 activeTab={activeSearchTab}
 setActiveTab={setActiveSearchTab}
 onSearch={(q) => {
 setCurrentSearchQuery(q);
 setHasSearched(true);
 }}
 currentTrackId={currentTrack?.videoId}
 onPlay={handlePlayFromSearch}
 onAddToQueue={handleAddToQueue}
 onStartRadio={aiEnabled ? handleStartRadio : undefined}
 onMoreLikeThis={aiEnabled ? fetchRelatedSongs : undefined}
 downloadedIds={downloadedSongs.map(s => s.videoId)}
 onDownload={handleDownload}
 playlists={playlists}
 onAddToPlaylist={handleAddToPlaylist}
   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}

  hasSearched={hasSearched}
  onAlbumClick={(id, title, artist) => { setSelectedAlbumId(id); setSelectedAlbumTitle(title || null); setSelectedAlbumArtist(artist || null); setViewMode('album'); }}
 onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}
 />
 ) : (
 <div className="flex-1 flex flex-col items-center justify-center p-12 text-[var(--text-muted)]">
 <div className="w-16 h-16 bg-[var(--surface-raised)] rounded-3xl flex items-center justify-center mb-4 shadow-inner">
 <Music className="w-6 h-6 text-[var(--accent)] animate-[bounce_2s_infinite]" />
 </div>
 <h2 className="text-base font-bold text-[var(--text-primary)] mb-1 tracking-tight select-none">Welcome to Music</h2>
 <p className="text-[var(--text-secondary)] max-w-xs text-center text-xs leading-normal">
 {hasSearched && !isLoading 
 ?"We couldn't locate any songs matching that search query." 
 :"Tap on the Search bar at the top to stream any song, artist, album, or public playlist."}
 </p>
 </div>
 )}
 </div>

 </div>

 {/* SPECIFICATION-COMPLIANT HOVERING CONTROL PANEL WIDGET */}
 {isSettingsOpen && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6 transition-opacity">
 <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-t-2xl sm:rounded-2xl p-5 sm:p-8 w-full sm:max-w-md max-h-[90vh] overflow-y-auto flex flex-col shadow-lg-tone relative !duration-300 transform scale-100 opacity-100 text-left" style={{ animation: 'modalFadeIn 0.35s cubic-bezier(0.4, 0, 0.2, 1)' }}>
 
 <h2 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-3 mb-8 select-none border-b border-[var(--border-subtle)] pb-4">
 <Settings className="w-5 h-5 text-[var(--accent)]" />
 Settings
 </h2>
 
 <div className="space-y-8">
 {/* Auto play state checkable */}
 <div className="flex items-start justify-between gap-4">
 <div className="min-w-0 pr-4">
 <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2 select-none"><Repeat className="w-4 h-4 text-[var(--accent)]" /> Auto-Play</h3>
 <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">Automatically appends tailored recommended songs to your play queue after finishing.</p>
 </div>
 <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
 <input type="checkbox" checked={aiEnabled} onChange={(e) => {
 setAiEnabled(e.target.checked);
 showToast(e.target.checked ?"Auto-Play enabled" :"Auto-Play disabled");
 }} className="sr-only peer" />
 <div className="w-10 h-6 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4.5 after:w-4.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
 </label>
 </div>

 {/* Bedtime Sleep countdown trigger */}
 <div className="pt-6 border-t border-[var(--border-subtle)]">
 <div className="flex items-center justify-between mb-3">
 <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2 select-none">
 <Clock className="w-4 h-4 text-[var(--accent)]" /> Sleep Timer
 </h3>
 {sleepSecondsLeft !== null && (
 <span className="text-xs bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 font-medium font-mono py-1 px-2.5 rounded-md select-none">
 {Math.floor(sleepSecondsLeft / 60)}m left
 </span>
 )}
 </div>
 <p className="text-xs text-[var(--text-muted)] mb-5">Set a countdown timer to shut off audio stream automatically for bedtime listening.</p>
 
 <div className="grid grid-cols-4 gap-2 sm:gap-3">
 {[0, 15, 30, 60].map((mins) => (
 <button
 key={mins}
 onClick={() => {
 handleSetSleepTimer(mins);
 if (mins === 0) showToast("Sleep timer turned off");
 else showToast(`Sleep timer set for ${mins} minutes`);
 }}
 className={`py-3 text-xs sm:text-sm rounded-xl font-bold border transition text-center cursor-pointer ${
 (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins)
 ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md'
 : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] focus-ring'
 }`}
 >
 {mins === 0 ? 'Off' :`${mins}m`}
 </button>
 ))}
 </div>
 </div>

 {/* YouTube Sign In / Cookie sync */}
 <div className="pt-6 border-t border-[var(--border-subtle)]">
 <div className="flex items-center justify-between mb-2">
 <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2 select-none">
 <Sparkles className="w-4 h-4 text-[var(--accent)]" /> Sync YouTube Music
 </h3>
 </div>
 <p className="text-xs text-[var(--text-muted)] mb-4 leading-relaxed">
 Authenticate your personal account to unlock exclusive personalized playlists and sync your real YouTube data. Paste your generated OAuth cookie string below:
 </p>
 <div className="flex gap-2">
 <input
 type="password"
 placeholder="x-yt-cookie string..."
 className="flex-1 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring transition"
 onKeyDown={(e) => {
 if (e.key === 'Enter') {
 const val = (e.target as HTMLInputElement).value;
 if (val) {
 localStorage.setItem('ytm_cookie', val);
 (e.target as HTMLInputElement).value = '';
 showToast("YouTube Music Authenticated");
 }
 }
 }}
 />
 <button 
 onClick={() => showToast("Please paste cookie into the input and press Enter.")}
 className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] text-[var(--text-primary)] text-sm px-4 font-bold rounded-xl border border-[var(--border-subtle)] transition shadow-sm-tone focus-ring"
 >
 Save
 </button>
 </div>
 </div>

 {/* Utility deletion shortcut */}
 <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-col gap-2">
 <button 
 onClick={() => { if (confirm('Clear entire listening history?')) { setHistory([]); setIsSettingsOpen(false); } }}
 className="w-full text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-3 rounded-xl bg-[var(--surface-elevated)] border border-transparent hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring"
 type="button"
 >
 Clear Listening History
 </button>
 <button 
 onClick={() => { if (confirm('Clear your entire local playlist library?')) { setPlaylists([]); setIsSettingsOpen(false); } }}
 className="w-full text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-3 rounded-xl bg-[var(--surface-elevated)] border border-transparent hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring"
 type="button"
 >
 Clear Playlists Library
 </button>
 </div>
 </div>

 <button 
 onClick={() => setIsSettingsOpen(false)}
 className="mt-8 w-full bg-[var(--text-primary)] hover:opacity-90 text-[var(--surface-base)] font-black py-4 rounded-xl transition cursor-pointer text-sm focus-ring shadow-sm-tone active:scale-95"
 type="button"
 >
 Done
 </button>
 </div>
 </div>
 )}

 {/* UPDATE PROMPT MODAL */}
 {showUpdatePrompt && (
 <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in transition-all">
 <div className="bg-[var(--surface-raised)] border border-[var(--accent)]/50 rounded-2xl p-6 sm:p-8 max-w-sm w-full shadow-2xl text-center max-h-[90vh] overflow-y-auto">
 <div className="w-16 h-16 bg-[var(--accent)]/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-[var(--accent)]/20">
 <Download className="w-7 h-7 text-[var(--accent)]" />
 </div>
 <h2 className="text-xl font-black text-[var(--text-primary)] mb-2 tracking-tight">App Update Available</h2>
 <p className="text-[var(--text-secondary)] text-sm mb-6 leading-relaxed px-2">
 You are using an older downloaded version of the app. Please open Music via Chrome and reinstall or refresh to receive the latest features.
 </p>
 <button 
 onClick={() => setShowUpdatePrompt(false)}
 className="w-full bg-white hover:bg-[var(--text-primary)] text-[var(--surface-base)] font-extrabold py-3.5 rounded-xl transition cursor-pointer text-sm"
 >
 I Understand
 </button>
 </div>
 </div>
 )}

 {/* Floating Canvas Visualizer track player */}
 <Player 
 currentTrack={currentTrack}
 isPlaying={isPlaying}
 onPlayPause={() => setIsPlaying(!isPlaying)}
 onSetIsPlaying={setIsPlaying}
 onNext={currentTrackIndex !== null && currentTrackIndex < queue.length - 1 ? handleNext : undefined}
 onPrevious={currentTrackIndex !== null && currentTrackIndex > 0 ? handlePrevious : undefined}
 onToggleQueue={() => setViewMode(viewMode === 'queue' ? 'search' : 'queue')}
 isQueueVisible={viewMode === 'queue'}
 volume={volume}
 onVolumeChange={setVolume}
 initialPosition={currentTrack ? playbackPositions[currentTrack.videoId] || 0 : 0}
 onPositionChange={(time) => currentTrack && handlePositionChange(currentTrack.videoId, time)}
        onDurationUpdate={handleDurationUpdate}
 sleepSecondsLeft={sleepSecondsLeft}
 isLiked={currentTrack ? playlists.find(p => p.id === 'local_liked')?.songs.some((s: YTSong) => s.videoId === currentTrack.videoId) : false}
 onToggleLike={(track: YTSong) => {
 setPlaylists(prev => {
 const likedListIndex = prev.findIndex(p => p.id === 'local_liked');
 if (likedListIndex === -1) return prev;
 
 const copy = [...prev];
 const likedList = { ...copy[likedListIndex] };
 const isAlreadyLiked = likedList.songs.some((s: YTSong) => s.videoId === track.videoId);
 
 if (isAlreadyLiked) {
 likedList.songs = likedList.songs.filter((s: YTSong) => s.videoId !== track.videoId);
 showToast(`Removed from Liked Songs`);
 } else {
 likedList.songs = [track, ...likedList.songs];
 showToast(`Saved to Liked Songs`);
 }
 copy[likedListIndex] = likedList;
 return copy;
 });
 }}
 />

 {/* Global Toast Notification */}
 {toastMessage && (
 <div 
 className="fixed top-6 right-6 z-[150] pointer-events-none"
 style={{ animation: 'toastSlide 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}
 >
 <div className="bg-[var(--surface-raised)] text-[var(--text-primary)] text-sm font-bold px-6 py-4 rounded-xl shadow-lg-tone border border-[var(--border-subtle)] flex items-center gap-3">
 <Check className="w-4 h-4 text-[var(--accent)]" />
 {toastMessage}
 </div>
 </div>
 )}

 <AuthModal
   isOpen={isAuthModalOpen}
   onClose={() => setIsAuthModalOpen(false)}
   userProfile={userProfile}

   onSaveProfile={handleSaveUserProfile}
   showToast={showToast}
   onOpenSyncModal={() => setIsDeviceSyncOpen(true)}
 />

 <ShareDialog
   isOpen={shareData.isOpen}
   onClose={closeShare}
   type={shareData.type}
   track={shareData.track}
   id={shareData.id}
   name={shareData.name}
   artist={shareData.artist}
 />

 {!hasAcceptedMusicPolicy && (
   <EntrancePolicyModal onAccept={() => {
     setHasAcceptedMusicPolicy(true);
     localStorage.setItem('hasAcceptedMusicPolicy', 'true');
   }} />
 )}

 <DeviceSyncModal
   isOpen={isDeviceSyncOpen}
   onClose={() => setIsDeviceSyncOpen(false)}
   userProfile={userProfile}

   getLocalStateData={getLocalStateData}
   onSyncComplete={handleSyncComplete}
   showToast={showToast}
 />

 </div>
 );
}
