import React, { useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic } from 'lucide-react';
import ReactPlayer from 'react-player';
import { YTSong } from '../types';

interface PlayerProps {
  currentTrack: YTSong | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onToggleQueue?: () => void;
  isQueueVisible?: boolean;
  volume: number;
  onVolumeChange: (vol: number) => void;
  initialPosition?: number;
  onPositionChange: (time: number) => void;
}

export function Player({ 
  currentTrack, 
  isPlaying, 
  onPlayPause, 
  onNext, 
  onPrevious, 
  onToggleQueue, 
  isQueueVisible,
  volume,
  onVolumeChange,
  initialPosition,
  onPositionChange
}: PlayerProps) {
  const [duration, setDuration] = React.useState(0);
  const [played, setPlayed] = React.useState(0);
  const [isMuted, setIsMuted] = React.useState(false);
  const [isBuffering, setIsBuffering] = React.useState(false);
  const [seeking, setSeeking] = React.useState(false);
  const playerRef = React.useRef<ReactPlayer>(null);

  // We only seek to initialPosition once when the track changes
  useEffect(() => {
    if (initialPosition && playerRef.current) {
      playerRef.current.seekTo(initialPosition, 'seconds');
      setPlayed(initialPosition);
    }
  }, [currentTrack]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const date = new Date(seconds * 1000);
    const hh = date.getUTCHours();
    const mm = date.getUTCMinutes();
    const ss = date.getUTCSeconds().toString().padStart(2, '0');
    if (hh) {
      return `${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
    }
    return `${mm}:${ss}`;
  };

  const currentThumbnail = currentTrack?.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
  const artistName = Array.isArray(currentTrack?.artist) 
    ? currentTrack?.artist.map(a => a.name).join(', ') 
    : currentTrack?.artist?.name;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-24 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between px-4 sm:px-6 shadow-2xl z-50">
      
      {/* Hidden ReactPlayer for audio */}
      {currentTrack && (
        <ReactPlayer
          ref={playerRef}
          url={`https://www.youtube.com/watch?v=${currentTrack.videoId}`}
          playing={isPlaying && !seeking}
          volume={volume}
          muted={isMuted}
          width="0"
          height="0"
          onProgress={(e: any) => {
            if (!seeking) {
              setPlayed(e.playedSeconds);
              onPositionChange(e.playedSeconds);
            }
          }}
          onDuration={(total: number) => setDuration(total)}
          onBuffer={() => setIsBuffering(true)}
          onBufferEnd={() => setIsBuffering(false)}
          onEnded={onNext}
          config={{
            youtube: {
              playerVars: { disablekb: 1 },
            }
          }}
        />
      )}

      {/* Left: Track Info */}
      <div className="flex items-center w-1/3 truncate">
        {currentTrack ? (
          <>
            <img src={currentThumbnail} alt="cover" className="w-14 h-14 rounded-md object-cover flex-shrink-0" />
            <div className="ml-4 truncate">
              <h4 className="text-white font-medium text-sm truncate">{currentTrack.name}</h4>
              <p className="text-zinc-400 text-xs truncate mt-0.5">{artistName || 'Unknown Artist'}</p>
            </div>
          </>
        ) : (
          <div className="flex items-center opacity-50">
            <div className="w-14 h-14 bg-zinc-800 rounded-md"></div>
            <div className="ml-4">
              <div className="h-4 w-32 bg-zinc-800 rounded mb-2"></div>
              <div className="h-3 w-20 bg-zinc-800 rounded"></div>
            </div>
          </div>
        )}
      </div>

      {/* Center: Controls */}
      <div className="flex flex-col items-center justify-center w-1/3 max-w-md">
        <div className="flex items-center space-x-6">
          <button 
            onClick={onPrevious}
            className="text-zinc-400 hover:text-white transition cursor-pointer disabled:opacity-50"
            disabled={!currentTrack || !onPrevious}
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>
          
          <button 
            onClick={onPlayPause}
            disabled={!currentTrack}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white text-black hover:scale-105 transition cursor-pointer disabled:opacity-50 disabled:hover:scale-100"
          >
            {isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-1" />
            )}
          </button>

          <button 
            onClick={onNext}
            className="text-zinc-400 hover:text-white transition cursor-pointer disabled:opacity-50"
            disabled={!currentTrack || !onNext}
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>
        </div>

        <div className="flex items-center w-full mt-2 space-x-2 text-xs text-zinc-400">
          <span className="w-10 text-right">{formatTime(played)}</span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={played}
            onMouseDown={() => setSeeking(true)}
            onChange={(e) => {
              setPlayed(parseFloat(e.target.value));
            }}
            onMouseUp={(e) => {
              setSeeking(false);
              const val = parseFloat(e.currentTarget.value);
              playerRef.current?.seekTo(val, 'seconds');
              onPositionChange(val);
            }}
            className="flex-1 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-white hover:accent-blue-400"
            style={{ WebkitAppearance: 'none' }}
          />
          <span className="w-10">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Volume & Queue */}
      <div className="flex items-center justify-end w-1/3 space-x-3 pr-2">
        {onToggleQueue && (
          <button 
            onClick={onToggleQueue}
            className={`transition mr-2 ${isQueueVisible ? 'text-blue-400' : 'text-zinc-400 hover:text-white'}`}
            title="Toggle Queue"
          >
            <ListMusic className="w-5 h-5" />
          </button>
        )}
        <button 
          onClick={() => setIsMuted(!isMuted)} 
          className="text-zinc-400 hover:text-white transition"
        >
          {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
        <input 
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={isMuted ? 0 : volume}
          onChange={(e) => {
            const val = parseFloat(e.target.value);
            onVolumeChange(val);
            if (val > 0) setIsMuted(false);
          }}
          className="w-24 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-white hover:accent-blue-400"
        />
      </div>

    </div>
  );
}
