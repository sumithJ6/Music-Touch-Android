import React, { useState, useEffect, useRef } from 'react';
import { SearchBar } from './components/SearchBar';
import { TrackList } from './components/TrackList';
import { Player } from './components/Player';
import { QueueList } from './components/QueueList';
import { YTSong } from './types';
import { Music, Info, Sparkles, History } from 'lucide-react';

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

  const [searchResults, setSearchResults] = useState<YTSong[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'search' | 'queue' | 'history'>('search');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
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
        <div className="max-w-2xl w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col shadow-2xl pb-12">
          <div className="flex items-center space-x-4 mb-8">
             <div className="w-14 h-14 bg-red-500/10 rounded-full flex items-center justify-center">
               <Info className="w-7 h-7 text-red-500" />
             </div>
             <div>
               <h1 className="text-2xl font-bold text-white tracking-tight">DISCLAIMER</h1>
               <p className="text-zinc-400">Important Information Regarding the Application</p>
             </div>
          </div>
          <div className="space-y-6 text-zinc-300 text-base leading-relaxed mb-8">
            <p className="bg-zinc-800/50 p-4 rounded-lg border border-zinc-700/50">
              Welcome to our jam space! Just a quick heads-up that this site is still a work-in-progress. Because of that, some of those big Official and VEVO tracks might play hide-and-seek and not show up right now. 
            </p>
            <div>
              <h3 className="text-xl font-medium text-white mb-2 flex items-center"><Sparkles className="w-5 h-5 text-blue-400 mr-2"/>AI-Powered Song Radio</h3>
              <p>
                We can use AI (Gemini) to generate a 'Song Radio' when you request it. 
                This will build a listening queue tailored to a specific song's vibe!
              </p>
              <ul className="list-disc pl-5 mt-3 space-y-2 text-sm text-zinc-400">
                <li><strong className="text-zinc-300">If you select Yes:</strong> The 'Song Radio' option will be available on all tracks to instantly queue similar music.</li>
                <li><strong className="text-zinc-300">If you select No:</strong> AI will remain completely disabled. You can manually build your play queue without AI features.</li>
              </ul>
            </div>
            <p className="text-zinc-500 text-sm mt-4">
              If you find any bugs, please report them to: 
              <br/><a href="mailto:shadowfighter6480@gmail.com" className="text-blue-400 hover:underline">shadowfighter6480@gmail.com</a>
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-auto">
            <button
              onClick={() => handleWarningSubmit(true)}
              className="flex-1 bg-white text-black font-semibold py-4 px-6 rounded-xl hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex justify-center items-center gap-2"
            >
              <Sparkles className="w-5 h-5"/> Yes, use AI to queue related songs
            </button>
            <button
              onClick={() => handleWarningSubmit(false)}
              className="flex-1 bg-zinc-800 text-white font-semibold py-4 px-6 rounded-xl hover:bg-zinc-700 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              No, I will manually queue my songs
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-zinc-950 font-sans text-zinc-100 overflow-hidden">
      <SearchBar 
        onSearch={handleSearch} 
        isLoading={isLoading} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />
      
      {viewMode === 'queue' ? (
        <QueueList 
          queue={queue}
          currentTrackIndex={currentTrackIndex}
          onPlay={handlePlayFromQueue}
          onReorder={handleReorderQueue}
          onRemove={handleRemoveFromQueue}
          onStartRadio={aiEnabled ? handleStartRadio : undefined}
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
              />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-zinc-500">
             <History className="w-12 h-12 text-zinc-700 mb-4" />
             <p>Your listening history is empty.</p>
          </div>
        )
      ) : searchResults.length > 0 ? (
        <TrackList 
          tracks={searchResults} 
          currentTrackId={currentTrack?.videoId}
          onPlay={handlePlayFromSearch} 
          onAddToQueue={handleAddToQueue}
          onStartRadio={aiEnabled ? handleStartRadio : undefined}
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

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6 transition-all duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 max-w-md w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold text-white mb-6">Settings</h2>
            
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-white font-medium flex items-center"><Sparkles className="w-4 h-4 text-blue-400 mr-2" /> AI-Powered Song Radio</h3>
                  <p className="text-sm text-zinc-400 mt-1">Enable the 'Song Radio' option to use AI to queue related songs.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={aiEnabled} onChange={(e) => setAiEnabled(e.target.checked)} className="sr-only peer" />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                </label>
              </div>

              <div className="pt-6 border-t border-zinc-800">
                <button 
                  onClick={() => { setHistory([]); setIsSettingsOpen(false); setViewMode('search'); }}
                  className="w-full text-left text-red-400 hover:text-red-300 transition-colors text-sm font-medium p-3 rounded-lg hover:bg-red-400/10 -ml-3"
                >
                  Clear Listening History
                </button>
              </div>
            </div>

            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="mt-8 w-full bg-zinc-800 text-white font-semibold py-3 rounded-xl hover:bg-zinc-700 transition active:scale-[0.98]"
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
      />
    </div>
  );
}
