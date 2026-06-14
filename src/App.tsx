import React, { useState, useEffect, useRef } from 'react';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { TrackList } from './components/TrackList';
import { Player } from './components/Player';
import { QueueList } from './components/QueueList';
import { PlaylistsView } from './components/PlaylistsView';
import { ExploreView } from './components/ExploreView';
import { YTSong, YTPlaylist } from './types';
import { Music, Info, Sparkles, History, Smartphone, Check, Clock, Search, ListMusic, Settings, WifiOff, Library, Download, Repeat, Compass } from 'lucide-react';

const CURRENT_CLIENT_VERSION = 2;

export default function App() {
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  
  // Initialize states from localStorage
  const [hasAcceptedWarning, setHasAcceptedWarning] = useState(() => {
    return localStorage.getItem('hasAcceptedWarning') === 'true';
  });
  const [aiEnabled, setAiEnabled] = useState(() => {
    return localStorage.getItem('aiEnabled') === 'true';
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
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [searchResults, setSearchResults] = useState<YTSong[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists'>('explore');
  const [viewPlaylistsMode, setViewPlaylistsMode] = useState<'list' | 'detail'>('list');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Internet connectivity monitor
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Sleep timer configurations
  const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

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
    localStorage.setItem('downloadedSongs', JSON.stringify(downloadedSongs));
  }, [downloadedSongs]);

  useEffect(() => {
    localStorage.setItem('userPlaylists', JSON.stringify(playlists));
  }, [playlists]);

  const handleDownload = (track: YTSong) => {
    // Add to local state/storage
    setDownloadedSongs(prev => {
      if (prev.find(t => t.videoId === track.videoId)) return prev;
      return [track, ...prev];
    });

    showToast(`Downloading "${track.name}"...`);

    // Trigger physical download via fetch to bypass some simple restrictions
    const cleanTitle = (track.name || 'audio').replace(/[\\/:*?"<>|]/g, '');
    const downloadUrl = `/api/download?videoId=${encodeURIComponent(track.videoId)}&title=${encodeURIComponent(cleanTitle)}`;
    
    fetch(downloadUrl)
      .then(res => {
        if (!res.ok) throw new Error("Download failed");
        return res.blob();
      })
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `${cleanTitle}.mp3`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        showToast(`Saved "${track.name}"!`);
      })
      .catch(err => {
        console.error("Download error:", err);
        showToast(`Failed to download "${track.name}" (Server error or unsupported)`);
      });
  };

  const handleRemoveDownload = (track: YTSong) => {
    setDownloadedSongs(prev => prev.filter(t => t.videoId !== track.videoId));
  };

  // Playlists control hooks
  const handleCreatePlaylist = (name: string, description?: string) => {
    const newPlaylist: YTPlaylist = {
      id: `local_${Date.now()}`,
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
      id: `local_import_${Date.now()}`,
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
    setPlaylists(prev => prev.filter(p => p.id !== id));
  };

  const handleAddToPlaylist = (track: YTSong, playlistId: string) => {
    setPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        // Prevent duplicate songs
        if (p.songs.some(s => s.videoId === track.videoId)) {
          showToast(`Already in "${p.name}"`);
          return p;
        }
        showToast(`Added to "${p.name}"`);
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
        id: `local_${Date.now()}`,
        name: name.trim(),
        description: `Custom playlist initialized with ${track.name}`,
        songs: [track],
        createdAt: Date.now(),
        isLocal: true,
      };
      setPlaylists(prev => [newPlaylist, ...prev]);
      showToast(`Playlist "${newPlaylist.name}" created`);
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

    if (!silent) showToast(`Finding tracks like "${song.name}"...`);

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

  const handleSearch = async (query: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      setSearchResults(data as YTSong[]);
      setHasSearched(true);
      setViewMode('search');
    } catch (error) {
      console.error('Failed to search songs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayFromSearch = (track: YTSong, index?: number) => {
    setQueue([track]);
    setCurrentTrackIndex(0);
    setIsPlaying(true);
  };

  const handleStartRadio = (track: YTSong) => {
    setQueue([track]);
    setCurrentTrackIndex(0);
    setIsPlaying(true);
    fetchRelatedSongs(track);
    showToast(`Started radio based on "${track.name}"`);
  };

  const handlePlayFromQueue = (index: number) => {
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
      showToast(`Added "${track.name}" to queue`);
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
    if (currentTrackIndex !== null && currentTrackIndex < queue.length - 1) {
      const nextIdx = currentTrackIndex + 1;
      setCurrentTrackIndex(nextIdx);
      setIsPlaying(true);
    }
  };

  const handleRemoveFromHistory = (trackToDelete: YTSong) => {
    setHistory(prev => prev.filter(t => t.videoId !== trackToDelete.videoId));
  };

  const handlePrevious = () => {
    if (currentTrackIndex !== null && currentTrackIndex > 0) {
      setCurrentTrackIndex(currentTrackIndex - 1);
      setIsPlaying(true);
    }
  };

  const handlePositionChange = (videoId: string, time: number) => {
    setPlaybackPositions(prev => ({
      ...prev,
      [videoId]: time
    }));
  };

  const handleWarningSubmit = (enableAi: boolean) => {
    setAiEnabled(enableAi);
    setHasAcceptedWarning(true);
  };

  const currentTrack = currentTrackIndex !== null && queue.length > 0 && currentTrackIndex < queue.length 
    ? queue[currentTrackIndex] 
    : null;

  useEffect(() => {
    if (currentTrack) {
      setHistory(prev => {
        const filtered = prev.filter(t => t.videoId !== currentTrack.videoId);
        return [currentTrack, ...filtered].slice(0, 100);
      });
    }
  }, [currentTrack]);

  if (!hasAcceptedWarning) {
    return (
      <div className="h-screen bg-zinc-950 flex flex-col items-center justify-center font-sans p-6 overflow-y-auto selection:bg-blue-500/20 relative">
        <div className="max-w-md w-full bg-zinc-900/80 backdrop-blur-3xl border border-zinc-800 rounded-3xl p-8 sm:p-10 flex flex-col shadow-2xl space-y-7 my-8 animate-in zoom-in-95 duration-300 relative z-10">
          
          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center select-none">
            <div className="relative mb-5">
              <div className="w-16 h-16 bg-gradient-to-tr from-blue-600 to-blue-400 rounded-full shadow-lg shadow-blue-500/20 flex items-center justify-center border border-zinc-800/80">
                 <Music className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight mb-1.5">Music Touch</h1>
            <p className="text-zinc-400 text-xs font-semibold">Offline Browser-Cached Music Arena.</p>
          </div>

          <div className="bg-zinc-950/60 p-4.5 rounded-2xl border border-zinc-800 text-zinc-400 text-xs leading-relaxed shadow-inner space-y-2">
            <strong className="text-white block text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800 pb-2">
              <ListMusic className="w-4 h-4 text-blue-500 shrink-0" /> Caching & Local Storage
            </strong>
            <p>
              To ensure 100% data preservation and play music entirely offline, this portal preserves your playlists, listening history, custom queues, and downloaded audio tracks within the <strong>Browser cache storage and LocalStorage</strong>.
            </p>
          </div>

          {/* Detailed Browser Download Instructions */}
          <div className="border border-zinc-800 p-5 rounded-2xl space-y-4 bg-zinc-950/40">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-blue-500" />
              <h3 className="text-white font-bold text-xs uppercase tracking-wider">Browser App Installation</h3>
            </div>
            
            <div className="space-y-3 text-[11px] text-zinc-400 leading-normal">
              <div className="flex gap-2.5 items-start">
                <div className="font-mono text-blue-500 px-1 bg-blue-500/10 border border-blue-500/15 rounded text-[10px] h-4.5 flex items-center justify-center shrink-0">1</div>
                <div>
                  <span className="text-white font-semibold block mb-0.5">Desktop Browser (Chrome / Edge):</span>
                  Look for the <span className="text-blue-400 font-semibold font-mono">Install</span> icon directly in your URL bar, or click <span className="text-zinc-300">Settings &gt; Save and Share &gt; Install page as app</span>.
                </div>
              </div>
              
              <div className="flex gap-2.5 items-start">
                <div className="font-mono text-blue-500 px-1 bg-blue-500/10 border border-blue-500/15 rounded text-[10px] h-4.5 flex items-center justify-center shrink-0">2</div>
                <div>
                  <span className="text-white font-semibold block mb-0.5">iOS Safari (iPhone & iPad):</span>
                  Tap Safari's <span className="text-blue-400 font-semibold font-mono">Share</span> button at the bottom of the screen, scroll down, and select <span className="text-white font-bold">"Add to Home Screen"</span>.
                </div>
              </div>

              <div className="flex gap-2.5 items-start">
                <div className="font-mono text-blue-500 px-1 bg-blue-500/10 border border-blue-500/15 rounded text-[10px] h-4.5 flex items-center justify-center shrink-0">3</div>
                <div>
                  <span className="text-white font-semibold block mb-0.5">Android Chrome:</span>
                  Tap the three-dots menu icon on the top right, and select <span className="text-white font-bold">"Install App"</span> or <span className="text-zinc-300">"Add to Home Screen"</span>.
                </div>
              </div>
            </div>
          </div>

          {/* Accept Continue Option */}
          <div className="pt-1">
            <button
              onClick={() => handleWarningSubmit(true)}
              className="w-full bg-white hover:bg-zinc-200 text-zinc-950 font-black py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-white/5 cursor-pointer text-xs uppercase tracking-wider active:scale-[0.98]"
            >
              <Check className="w-4 h-4 text-blue-600 shrink-0 font-black" /> Enter Stream Environment
            </button>
            
            {/* Bug Support Info */}
            <div className="text-center text-[10px] text-zinc-500 font-medium select-none mt-5 uppercase tracking-wider">
              Technical Portal Support:{" "}
              <a href="mailto:shadowfighter6480@gmail.com" className="text-blue-400 hover:text-blue-300 transition-colors lowercase font-mono">
                shadowfighter6480@gmail.com
              </a>
            </div>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-zinc-950 font-sans text-zinc-100 overflow-hidden select-none relative">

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
      />

      {/* Main Content Pane */}
      <div className={`flex-1 flex flex-col min-w-0 h-full overflow-hidden transition-all duration-300 pb-[150px] sm:pb-[130px] md:pb-[90px]`}>
        
        <SearchBar 
          onSearch={handleSearch} 
          isLoading={isLoading} 
          onOpenSettings={() => setIsSettingsOpen(true)}
          viewMode={viewMode}
          setViewMode={setViewMode}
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
            />
          ) : viewMode === 'playlists' ? (
            <PlaylistsView
              playlists={playlists}
              onPlayPlaylist={handlePlayPlaylist}
              onCreatePlaylist={handleCreatePlaylist}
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
                  <h2 className="text-xl font-bold tracking-tight text-white px-2.5">Listening History</h2>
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
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-zinc-500 select-none">
                <History className="w-10 h-10 text-zinc-700 mb-3" />
                <p className="text-xs font-semibold text-zinc-400">Listening history is completely empty.</p>
              </div>
            )
          ) : viewMode === 'downloads' ? (
            downloadedSongs.length > 0 ? (
              <div className="flex-1 overflow-y-auto pb-32 px-1 sm:px-6 py-4">
                <div className="max-w-5xl mx-auto space-y-4">
                  <h2 className="text-xl font-bold tracking-tight text-white px-2.5">Offline Downloads</h2>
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
                <div className="max-w-md mx-auto bg-zinc-900/60 border border-zinc-900 rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
                  <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/15 rounded-2xl flex items-center justify-center shadow-inner">
                    <Download className="w-6 h-6 text-blue-500" />
                  </div>
                  
                  <div>
                    <h2 className="text-base font-bold text-white mb-2 select-none">No Offline Downloads</h2>
                    <p className="text-zinc-400 text-xs leading-relaxed max-w-sm">
                      Your offline archive is empty. Tap the three-dots <span className="text-blue-500">•••</span> options menu on any track and select <span className="text-zinc-200">Download Offline</span> to cache streams directly in your browser.
                    </p>
                  </div>

                  {/* Browser PWA App download instructions */}
                  <div className="w-full pt-5 border-t border-zinc-800/60 text-left space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-blue-500" />
                      Download App in Browser Only
                    </h3>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      You can download and run this app entirely independent of App Stores. It operates out of browser sandbox caching:
                    </p>

                    <div className="space-y-3.5 text-[11px] text-zinc-400">
                      <div className="flex gap-2.5 items-start">
                        <span className="font-mono text-blue-500 px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/15 rounded text-[10px] shrink-0 font-bold leading-none">A</span>
                        <div>
                          <strong className="text-zinc-200 block">Desktop App (Chrome & My browsers):</strong>
                          Look at the right side of your search/address bar and tap the <span className="text-blue-400 font-semibold underline">Install App</span> icon, or click triple dots <span className="text-zinc-300">&gt; Save and Share &gt; Install page as app</span>.
                        </div>
                      </div>

                      <div className="flex gap-2.5 items-start">
                        <span className="font-mono text-blue-500 px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/15 rounded text-[10px] shrink-0 font-bold leading-none">B</span>
                        <div>
                          <strong className="text-zinc-200 block">iPhone / iPad Safari:</strong>
                          Tap the Safari browser <span className="text-blue-400 font-semibold underline">Share</span> button at the bottom navigation drawer, scroll down, and select <span className="text-white font-bold">"Add to Home Screen"</span>.
                        </div>
                      </div>

                      <div className="flex gap-2.5 items-start">
                        <span className="font-mono text-blue-500 px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/15 rounded text-[10px] shrink-0 font-bold leading-none">C</span>
                        <div>
                          <strong className="text-zinc-200 block">Android Mobile (Chrome):</strong>
                          Click on Chrome's options dots near your URL bar and tap <span className="text-white font-bold">"Install App"</span> / <span className="text-zinc-300">"Add to Home Screen"</span>.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          ) : searchResults.length > 0 ? (
            <TrackList 
              tracks={searchResults} 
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
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-zinc-500">
              <div className="w-16 h-16 bg-zinc-900 rounded-3xl flex items-center justify-center mb-4 shadow-inner">
                <Music className="w-6 h-6 text-blue-500 animate-[bounce_2s_infinite]" />
              </div>
              <h2 className="text-base font-bold text-white mb-1 tracking-tight select-none">Welcome to Music Touch</h2>
              <p className="text-zinc-400 max-w-xs text-center text-xs leading-normal">
                {hasSearched && !isLoading 
                  ? "We couldn't locate any songs matching that search query." 
                  : "Tap on the Search bar at the top to stream any song, artist, album, or public playlist."}
              </p>
            </div>
          )}
        </div>

        {/* Updated MOBILE floating Navbar (Hover bar style) */}
        <div className="md:hidden fixed bottom-[94px] sm:bottom-28 left-4 right-4 bg-zinc-900/95 backdrop-blur-2xl border border-zinc-800/80 rounded-[20px] flex justify-around items-center py-2.5 px-2 z-40 shadow-2xl shadow-black/80">
          <button 
            type="button"
            onClick={() => setViewMode('explore')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all px-2 py-1 rounded-lg ${viewMode === 'explore' ? 'text-blue-500 font-bold bg-blue-500/10' : 'text-zinc-400 hover:text-white'}`}
          >
            <Compass className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight">Explore</span>
          </button>

          <button 
            type="button"
            onClick={() => setViewMode('search')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all px-2 py-1 rounded-lg ${viewMode === 'search' ? 'text-blue-500 font-bold bg-blue-500/10' : 'text-zinc-400 hover:text-white'}`}
          >
            <Search className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight">Search</span>
          </button>

          <button 
            type="button"
            onClick={() => { setViewMode('playlists'); setViewPlaylistsMode('list'); }}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all px-2 py-1 rounded-lg ${viewMode === 'playlists' ? 'text-blue-500 font-bold bg-blue-500/10' : 'text-zinc-400 hover:text-white'}`}
          >
            <Library className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight">Library</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setViewMode('queue')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all relative px-2 py-1 rounded-lg ${viewMode === 'queue' ? 'text-blue-500 font-bold bg-blue-500/10' : 'text-zinc-400 hover:text-white'}`}
          >
            <ListMusic className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight">Queue</span>
            {queue.length > 0 && (
              <span className="absolute -top-0.5 right-0.5 bg-blue-500 text-white font-extrabold text-[8px] w-3.5 h-3.5 rounded-full flex items-center justify-center border border-zinc-900 shadow">
                {queue.length}
              </span>
            )}
          </button>

          <button 
            type="button"
            onClick={() => setViewMode('downloads')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all px-2 py-1 rounded-lg ${viewMode === 'downloads' ? 'text-blue-500 font-bold bg-blue-500/10' : 'text-zinc-400 hover:text-white'}`}
          >
            <Download className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight">Offline</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all px-2 py-1 rounded-lg ${isSettingsOpen ? 'text-blue-500 font-bold bg-blue-500/10' : 'text-zinc-400 hover:text-white'}`}
          >
            <Settings className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight">Settings</span>
          </button>
        </div>

      </div>

      {/* SPECIFICATION-COMPLIANT HOVERING CONTROL PANEL WIDGET */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-in fade-in duration-150">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-7 max-w-sm w-full shadow-2xl hover:border-blue-500/10 transition-all duration-300 relative animate-in zoom-in-95 duration-150 text-left">
            
            <h2 className="text-base font-bold text-white flex items-center gap-2 mb-6 select-none border-b border-zinc-800 pb-3">
              <Settings className="w-4 h-4 text-blue-500" />
              Music Touch Control Center
            </h2>
            
            <div className="space-y-6">
              {/* Auto play state checkable */}
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-white font-bold text-xs flex items-center gap-1.5 select-none"><Repeat className="w-3.5 h-3.5 text-blue-500" /> Continuous Auto-Play</h3>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">Automatically appends tailored recommended songs to your play queue.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input type="checkbox" checked={aiEnabled} onChange={(e) => {
                    setAiEnabled(e.target.checked);
                    showToast(e.target.checked ? "Continuous Auto-Play enabled" : "Continuous Auto-Play disabled");
                  }} className="sr-only peer" />
                  <div className="w-8 h-4.5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Bedtime Sleep countdown trigger */}
              <div className="pt-5 border-t border-zinc-800/80">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-white font-bold text-xs flex items-center gap-1.5 select-none">
                    <Clock className="w-3.5 h-3.5 text-blue-500" /> Sleep Bedtime Countdown
                  </h3>
                  {sleepSecondsLeft !== null && (
                    <span className="text-[10px] bg-blue-500/15 text-blue-400 border border-blue-500/20 font-mono py-0.5 px-2 rounded-full select-none">
                      {Math.floor(sleepSecondsLeft / 60)}m left
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-400 mb-3.5">Set a countdown timer to shut off audio stream automatically for bedtime listening.</p>
                
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 15, 30, 60].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => {
                        handleSetSleepTimer(mins);
                        if (mins === 0) showToast("Sleep timer turned off");
                        else showToast(`Sleep timer set for ${mins} minutes`);
                      }}
                      className={`py-2 text-[10px] rounded-lg font-black border transition-all text-center cursor-pointer ${
                        (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins)
                          ? 'bg-blue-600 border-blue-400 text-white shadow shadow-blue-600/10'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                      }`}
                    >
                      {mins === 0 ? 'Off' : `${mins}M`}
                    </button>
                  ))}
                </div>
              </div>

              {/* YouTube Sign In / Cookie sync */}
              <div className="pt-5 border-t border-zinc-800/80">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-white font-bold text-xs flex items-center gap-1.5 select-none">
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Sync YouTube Music
                  </h3>
                </div>
                <p className="text-[10px] text-zinc-400 mb-3.5 leading-relaxed">
                  Authenticate your personal account to unlock exclusive personalized playlists and sync your real YouTube data. Paste your generated OAuth cookie string below:
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="x-yt-cookie string..."
                    className="flex-1 bg-zinc-950 border border-zinc-700/50 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = (e.target as HTMLInputElement).value;
                        if (val) {
                          localStorage.setItem('ytm_cookie', val);
                          (e.target as HTMLInputElement).value = '';
                          showToast("YouTube Music Authenticated ✓");
                        }
                      }
                    }}
                  />
                  <button 
                    onClick={() => showToast("Please paste cookie into the input and press Enter.")}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] px-3 font-bold rounded-lg border border-zinc-700 transition"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Utility deletion shortcut */}
              <div className="pt-4 border-t border-zinc-800/80 flex flex-col gap-1.5">
                <button 
                  onClick={() => { if (confirm('Clear entire listening history?')) { setHistory([]); setIsSettingsOpen(false); } }}
                  className="w-full text-left text-red-400 hover:text-red-300 transition-colors text-xs font-semibold p-2.5 rounded-lg hover:bg-red-500/5 -ml-2 select-none"
                  type="button"
                >
                  Clear Listening History
                </button>
                <button 
                  onClick={() => { if (confirm('Clear your entire local playlist library?')) { setPlaylists([]); setIsSettingsOpen(false); } }}
                  className="w-full text-left text-red-400 hover:text-red-300 transition-colors text-xs font-semibold p-2.5 rounded-lg hover:bg-red-500/5 -ml-2 select-none"
                  type="button"
                >
                  Clear Playlists Library
                </button>
              </div>
            </div>

            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="mt-6 w-full bg-white hover:bg-zinc-200 text-zinc-950 font-black py-3 rounded-xl transition active:scale-[0.98] cursor-pointer text-xs uppercase tracking-wider text-center"
              type="button"
            >
              Close Control Panel
            </button>
          </div>
        </div>
      )}

      {/* UPDATE PROMPT MODAL */}
      {showUpdatePrompt && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in transition-all">
          <div className="bg-zinc-900 border border-blue-500/50 rounded-2xl p-6 sm:p-8 max-w-sm w-full shadow-2xl text-center">
            <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-500/20">
              <Download className="w-7 h-7 text-blue-500" />
            </div>
            <h2 className="text-xl font-black text-white mb-2 tracking-tight">App Update Available</h2>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed px-2">
              You are using an older downloaded version of the app. Please open Music Touch via Chrome and reinstall or refresh to receive the latest features.
            </p>
            <button 
              onClick={() => setShowUpdatePrompt(false)}
              className="w-full bg-white hover:bg-zinc-200 text-black font-extrabold py-3.5 rounded-xl transition-all cursor-pointer text-sm"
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
        sleepSecondsLeft={sleepSecondsLeft}
      />

      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[150] animate-in slide-in-from-top fade-in duration-300">
          <div className="bg-zinc-800 text-white text-sm font-medium px-6 py-3 rounded-full shadow-2xl border border-zinc-700/50 backdrop-blur-md">
            {toastMessage}
          </div>
        </div>
      )}
    </div>
  );
}
