import React, { useState, useEffect, useRef } from 'react';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { TrackList } from './components/TrackList';
import { Player } from './components/Player';
import { QueueList } from './components/QueueList';
import { YTSong } from './types';
import { Music, Info, Sparkles, History, Smartphone, Check, Clock, Search, ListMusic, Settings } from 'lucide-react';

export default function App() {
  // Initialize states from localStorage
  const [hasAcceptedWarning, setHasAcceptedWarning] = useState(() => {
    return localStorage.getItem('hasAcceptedWarning') === 'true';
  });
  const [aiEnabled, setAiEnabled] = useState(() => {
    return localStorage.getItem('aiEnabled') === 'true';
  });
  const [queue, setQueue] = useState<YTSong[]>(() => {
    const saved = localStorage.getItem('musicQueue');
    return saved ? JSON.parse(saved) : [];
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
    const saved = localStorage.getItem('playbackPositions');
    return saved ? JSON.parse(saved) : {};
  });
  const [history, setHistory] = useState<YTSong[]>(() => {
    const saved = localStorage.getItem('musicHistory');
    return saved ? JSON.parse(saved) : [];
  });
  const [downloadedSongs, setDownloadedSongs] = useState<YTSong[]>(() => {
    const saved = localStorage.getItem('downloadedSongs');
    return saved ? JSON.parse(saved) : [];
  });

  const [searchResults, setSearchResults] = useState<YTSong[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'search' | 'queue' | 'history' | 'downloads'>('search');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Sleep timer configurations
  const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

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
    } else {
      localStorage.removeItem('currentTrackIndex');
    }
  }, [currentTrackIndex]);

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

  const handleDownload = (track: YTSong) => {
    setDownloadedSongs(prev => {
      if (prev.find(t => t.videoId === track.videoId)) return prev;
      return [track, ...prev];
    });
  };

  const handleRemoveDownload = (track: YTSong) => {
    setDownloadedSongs(prev => prev.filter(t => t.videoId !== track.videoId));
  };

  const fetchRelatedSongs = async (song: YTSong) => {
    if (!aiEnabled || lastFetchedRelatedFor.current === song.videoId) return;
    lastFetchedRelatedFor.current = song.videoId;

    try {
      const res = await fetch('/api/gemini/related-songs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentSong: song }),
      });
      const data = await res.json();
      if (data.songs && data.songs.length > 0) {
        setQueue(prev => {
          // Check if songs are already in queue to prevent dupes
          const existingIds = new Set(prev.map(t => t.videoId));
          const newSongs = data.songs.filter((t: YTSong) => !existingIds.has(t.videoId));
          return [...prev, ...newSongs];
        });
      }
    } catch (err) {
      console.error('Failed to fetch AI related songs', err);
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
      console.error('Failed to search:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayFromSearch = (track: YTSong, index: number) => {
    setQueue([track]);
    setCurrentTrackIndex(0);
    setIsPlaying(true);
  };

  const handleStartRadio = (track: YTSong) => {
    setQueue([track]);
    setCurrentTrackIndex(0);
    setIsPlaying(true);
    fetchRelatedSongs(track);
  };

  const handlePlayFromQueue = (index: number) => {
    setCurrentTrackIndex(index);
    setIsPlaying(true);
  };

  const handleAddToQueue = (track: YTSong) => {
    setQueue(prev => [...prev, track]);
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
      <div className="h-screen bg-zinc-950 flex flex-col items-center justify-center font-sans p-6 overflow-y-auto">
        <div className="max-w-2xl w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col shadow-2xl space-y-6 my-8">
          
          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center">
            <img src="/icon.svg" alt="Music Touch App Icon" className="w-16 h-16 rounded-full shadow-lg shadow-pink-500/20 mb-3" />
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Music Touch</h1>
            <p className="text-zinc-400 text-sm mt-1">Your Access-Anywhere Music Portal</p>
          </div>

          <p className="bg-zinc-800/40 p-4 rounded-xl border border-zinc-700/50 text-zinc-300 text-sm leading-relaxed">
            <strong className="text-white block mb-1 text-sm font-semibold flex items-center gap-1.5">
              <Info className="w-4 h-4 text-pink-500 shrink-0" /> Web Player Disclaimer
            </strong>
            Welcome to our open jam space! This player utilizes web streams to power search and playback. Please note that direct VEVO streams and official high-profile tracks might occasionally be unavailable due to system restrictions.
          </p>

          {/* Android App Promotion & Disclaimer */}
          <div className="bg-zinc-800/10 border border-zinc-850 p-5 rounded-xl space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-pink-500/10 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-pink-500" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm">Install Music Touch App</h3>
                <p className="text-zinc-500 text-xs">Seamless playback & lock-screen media controls</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <p className="text-xs text-zinc-300 leading-relaxed">
                Music Touch is fully optimized as an installable application. The Google Play Store version is currently unavailable, but you can install it instantly directly from your browser!
              </p>
              
              {/* PWA Install Steps */}
              <div className="bg-zinc-900/60 p-3.5 rounded-lg border border-zinc-800 space-y-2">
                <span className="text-[10px] font-bold text-pink-500 uppercase tracking-wider block">How to Install from Browser:</span>
                <ol className="list-decimal pl-4 text-xs text-zinc-400 space-y-1.5">
                  <li>Open this page in <strong className="text-zinc-200 font-medium">Chrome</strong> or any Android browser.</li>
                  <li>Tap the <strong className="text-zinc-200 font-medium">three dots menu button (⋮)</strong> in the top-right corner.</li>
                  <li>Select <strong className="text-zinc-200 font-medium">"Install app"</strong> or <strong className="text-zinc-200 font-medium">"Add to Home screen"</strong>.</li>
                </ol>
              </div>
            </div>

            <div className="pt-1">
              <div
                className="w-full flex items-center justify-center gap-2 bg-zinc-900/80 text-zinc-500 border border-zinc-800/60 py-3 px-4 rounded-xl text-xs select-none"
                title="Direct Google Play Store is presently unavailable"
              >
                <svg className="w-3.5 h-3.5 opacity-30" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3 5.25v13.5c0 .73.54 1.34 1.25 1.46l9.64-9.64-9.64-9.64c-.71.12-1.25.73-1.25 1.32zm12.3 6.75l2.76-1.59-12.8-7.39 10.04 8.98zm3.62-2.09c.47.27.7.79.54 1.29-.16.5-.62.83-1.14.83h-.12l-1.92-1.11 2.64-1.01zm-3.62 1.34l-10.04 8.98 12.8-7.39-2.76-1.59z" />
                </svg>
                Google Play Store (Unavailable)
              </div>
            </div>
          </div>

          {/* Bug Support Info */}
          <div className="text-center text-xs text-zinc-500">
            Encountered an issue? Speak up at:{" "}
            <a href="mailto:shadowfighter6480@gmail.com" className="text-pink-400 hover:underline">
              shadowfighter6480@gmail.com
            </a>
          </div>

          {/* Accept / Continue Option */}
          <div className="pt-2">
            <button
              onClick={() => handleWarningSubmit(true)}
              className="w-full bg-white text-zinc-950 hover:bg-zinc-100 font-bold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Check className="w-4 h-4 text-pink-600" /> Enter Web Player &amp; Stream
            </button>
          </div>

        </div>
      </div>
    );
  }  return (
    <div className="h-screen flex bg-zinc-950 font-sans text-zinc-100 overflow-hidden">
      
      {/* Pristine Left Sidebar (visible on md screens and above) */}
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
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        
        <SearchBar 
          onSearch={handleSearch} 
          isLoading={isLoading} 
          onOpenSettings={() => setIsSettingsOpen(true)}
          viewMode={viewMode}
          setViewMode={setViewMode}
        />
        
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          {viewMode === 'queue' ? (
            <QueueList 
              queue={queue}
              currentTrackIndex={currentTrackIndex}
              onPlay={handlePlayFromQueue}
              onReorder={handleReorderQueue}
              onRemove={handleRemoveFromQueue}
              onStartRadio={aiEnabled ? handleStartRadio : undefined}
              onShuffle={handleShuffleQueue}
            />
          ) : viewMode === 'history' ? (
            history.length > 0 ? (
              <div className="flex-1 overflow-y-auto pb-32 px-6 py-4">
                <div className="max-w-5xl mx-auto">
                  <h2 className="text-xl font-semibold mb-4 text-white">Listening History</h2>
                  <TrackList 
                    tracks={history} 
                    currentTrackId={currentTrack?.videoId}
                    onPlay={handlePlayFromSearch} 
                    onAddToQueue={handleAddToQueue}
                    onRemove={handleRemoveFromHistory}
                    onStartRadio={aiEnabled ? handleStartRadio : undefined}
                    downloadedIds={downloadedSongs.map(s => s.videoId)}
                    onDownload={handleDownload}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-zinc-500">
                <History className="w-12 h-12 text-zinc-700 mb-4" />
                <p>Your listening history is empty.</p>
              </div>
            )
          ) : viewMode === 'downloads' ? (
            downloadedSongs.length > 0 ? (
              <div className="flex-1 overflow-y-auto pb-32 px-6 py-4">
                <div className="max-w-5xl mx-auto">
                  <h2 className="text-xl font-semibold mb-4 text-white">Offline Downloads</h2>
                  <TrackList 
                    tracks={downloadedSongs} 
                    currentTrackId={currentTrack?.videoId}
                    onPlay={handlePlayFromSearch} 
                    onAddToQueue={handleAddToQueue}
                    onRemove={handleRemoveDownload}
                    onStartRadio={aiEnabled ? handleStartRadio : undefined}
                    downloadedIds={downloadedSongs.map(s => s.videoId)}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-zinc-500">
                <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <Check className="w-10 h-10 text-zinc-600" />
                </div>
                <h2 className="text-xl font-medium text-white mb-2">No Offline Songs</h2>
                <p className="text-zinc-400 max-w-sm text-center">
                  Download songs to listen when you're not connected to the internet.
                </p>
              </div>
            )
          ) : searchResults.length > 0 ? (
            <TrackList 
              tracks={searchResults} 
              currentTrackId={currentTrack?.videoId}
              onPlay={handlePlayFromSearch} 
              onAddToQueue={handleAddToQueue}
              onStartRadio={aiEnabled ? handleStartRadio : undefined}
              downloadedIds={downloadedSongs.map(s => s.videoId)}
              onDownload={handleDownload}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-zinc-500">
              <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center mb-6 shadow-inner">
                <Music className="w-10 h-10 text-zinc-600" />
              </div>
              <h2 className="text-xl font-medium text-white mb-2">Welcome to Music Touch</h2>
              <p className="text-zinc-400 max-w-sm text-center">
                {hasSearched && !isLoading 
                  ? "We couldn't find any songs matching your search." 
                  : "Search for your favorite songs, artists, or albums to start playing."}
              </p>
            </div>
          )}
        </div>

        {/* Mobile Bottom Navigation Bar - hidden on desktop, sticky on mobile above player */}
        <div className="md:hidden border-t border-zinc-900 bg-zinc-950/95 backdrop-blur-md flex justify-around py-3 px-6 shrink-0 z-40">
          <button 
            type="button"
            onClick={() => setViewMode('search')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${viewMode === 'search' ? 'text-pink-500 font-semibold' : 'text-zinc-550'}`}
          >
            <Search className="w-5 h-5 animate-pulse-once" />
            <span className="text-[10px] font-semibold tracking-tight">Search</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setViewMode('queue')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors relative ${viewMode === 'queue' ? 'text-pink-500 font-semibold' : 'text-zinc-550'}`}
          >
            <ListMusic className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">Queue</span>
            {queue.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-pink-500 text-white font-extrabold text-[8px] w-3.5 h-3.5 rounded-full flex items-center justify-center border border-zinc-950">
                {queue.length}
              </span>
            )}
          </button>
          
          <button 
            type="button"
            onClick={() => setViewMode('history')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${viewMode === 'history' ? 'text-pink-500 font-semibold' : 'text-zinc-550'}`}
          >
            <History className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">History</span>
          </button>

          <button 
            type="button"
            onClick={() => setViewMode('downloads')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${viewMode === 'downloads' ? 'text-pink-500 font-semibold' : 'text-zinc-550'}`}
          >
            <Check className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">Offline</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="flex flex-col items-center gap-1 cursor-pointer transition-colors text-zinc-550 hover:text-pink-500"
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">Settings</span>
          </button>
        </div>

      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6 transition-all duration-300 animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 max-w-md w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold text-white mb-6">Settings</h2>
            
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-white font-medium flex items-center"><Sparkles className="w-4 h-4 text-pink-500 mr-2" /> AI-Powered Song Radio</h3>
                  <p className="text-sm text-zinc-400 mt-1">Enable the 'Song Radio' option to use AI to queue related songs.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={aiEnabled} onChange={(e) => setAiEnabled(e.target.checked)} className="sr-only peer" />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
                </label>
              </div>

              {/* Sleep Timer Setting */}
              <div className="pt-6 border-t border-zinc-800">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-pink-500" /> Bedtime Sleep Timer
                  </h3>
                  {sleepSecondsLeft !== null && (
                    <span className="text-xs bg-pink-500/10 text-pink-400 border border-pink-500/15 font-mono py-0.5 px-2 rounded-full animate-pulse">
                      {Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')} remaining
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-400 mb-4">Automatically pause playback after the chosen countdown for bedtime listening.</p>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 15, 30, 60].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => handleSetSleepTimer(mins)}
                      className={`py-2 text-xs rounded-xl font-bold border transition-all text-center cursor-pointer ${
                        (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins)
                          ? 'bg-pink-600 border-pink-500 text-white shadow-md shadow-pink-600/15'
                          : 'bg-zinc-800 border-zinc-805 text-zinc-350 hover:bg-zinc-750'
                      }`}
                    >
                      {mins === 0 ? 'Off' : `${mins} Mins`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-zinc-800">
                <button 
                  onClick={() => { setHistory([]); setIsSettingsOpen(false); setViewMode('search'); }}
                  className="w-full text-left text-red-500 hover:text-red-400 transition-colors text-sm font-medium p-3 rounded-lg hover:bg-red-505/10 -ml-3 cursor-pointer"
                >
                  Clear Listening History
                </button>
              </div>
            </div>

            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="mt-8 w-full bg-zinc-800 text-white font-semibold py-3 rounded-xl hover:bg-zinc-700 transition active:scale-[0.98] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Player spacer to avoid content overlap */}
      {currentTrack && <div className="h-24 flex-shrink-0" />}

      <Player 
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onPlayPause={() => setIsPlaying(!isPlaying)}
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
    </div>
  );
}
