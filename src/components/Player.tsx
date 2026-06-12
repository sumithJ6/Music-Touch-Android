import React, { useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic, Clock, Repeat, Zap } from 'lucide-react';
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
  sleepSecondsLeft?: number | null;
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
  onPositionChange,
  sleepSecondsLeft
}: PlayerProps) {
  const [duration, setDuration] = React.useState(0);
  const [played, setPlayed] = React.useState(0);
  const [isMuted, setIsMuted] = React.useState(false);
  const [isBuffering, setIsBuffering] = React.useState(false);
  const [seeking, setSeeking] = React.useState(false);
  const [playbackRate, setPlaybackRate] = React.useState(1);
  const [loop, setLoop] = React.useState(false);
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
    <div className="fixed bottom-0 left-0 right-0 h-20 sm:h-24 bg-zinc-900 border-t border-zinc-800/80 flex items-center justify-between px-4 sm:px-6 shadow-2xl z-50">
      
      {/* Hidden ReactPlayer for audio */}
      {currentTrack && (
        <ReactPlayer
          ref={playerRef}
          url={`https://www.youtube.com/watch?v=${currentTrack.videoId}`}
          playing={isPlaying && !seeking}
          volume={volume}
          muted={isMuted}
          playbackRate={playbackRate}
          loop={loop}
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
          onEnded={() => {
            if (!loop) {
              onNext && onNext();
            }
          }}
          config={{
            youtube: {
              playerVars: { disablekb: 1 },
            }
          }}
        />
      )}

      {/* Absolute Top Sleek progress slider */}
      <div className="absolute top-0 left-0 right-0 h-1 z-10">
        {currentTrack && (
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
            className="w-full h-1 bg-zinc-800 appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 block m-0 p-0"
            style={{ WebkitAppearance: 'none', position: 'absolute', top: 0, marginTop: '-2px' }}
          />
        )}
      </div>

      {/* Left: Track Info */}
      <div className="flex items-center flex-1 min-w-0 md:max-w-[30%]">
        {currentTrack ? (
          <>
            <img src={currentThumbnail} alt="cover" className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg object-cover flex-shrink-0 shadow m-0" />
            <div className="ml-3 sm:ml-4 truncate">
              <h4 className="text-white font-medium text-xs sm:text-sm truncate leading-tight">{currentTrack.name}</h4>
              <div className="text-zinc-400 text-[10px] sm:text-xs truncate mt-0.5 flex items-center gap-1.5 leading-none">
                <span className="truncate">{artistName || 'Unknown Artist'}</span>
                <span className="text-zinc-600">•</span>
                <span className="font-mono text-zinc-500 whitespace-nowrap">
                  {formatTime(played)}/{formatTime(duration)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center opacity-40">
            <div className="w-10 h-10 sm:w-14 sm:h-14 bg-zinc-800 rounded-lg"></div>
            <div className="ml-3 sm:ml-4 flex-1">
              <div className="h-3 w-24 bg-zinc-800 rounded mb-1.5"></div>
              <div className="h-2 w-16 bg-zinc-800 rounded"></div>
            </div>
          </div>
        )}
      </div>

      {/* Center: Controls - Simplified */}
      <div className="flex items-center justify-center px-2">
        <div className="flex items-center gap-3 sm:gap-6">
          <button
            onClick={() => setPlaybackRate(prev => prev === 1 ? 1.5 : prev === 1.5 ? 2 : prev === 2 ? 0.5 : 1)}
            className="hidden sm:flex text-zinc-400 hover:text-white transition p-1.5 text-[10px] font-bold w-8 h-8 items-center justify-center rounded-full bg-zinc-800/50 hover:bg-zinc-700/50"
            title="Playback Speed"
          >
            {playbackRate}x
          </button>

          <button 
            onClick={onPrevious}
            className="text-zinc-400 hover:text-white transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none p-1.5"
            disabled={!currentTrack || !onPrevious}
            title="Previous"
          >
            <SkipBack className="w-4 h-4 sm:w-5 h-5 fill-current" />
          </button>
          
          <button 
            onClick={onPlayPause}
            disabled={!currentTrack}
            className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white text-black hover:scale-105 active:scale-95 transition cursor-pointer disabled:opacity-30 shadow-md"
            title={isPlaying ? "Pause" : "Play"}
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
            className="text-zinc-400 hover:text-white transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none p-1.5"
            disabled={!currentTrack || !onNext}
            title="Next"
          >
            <SkipForward className="w-4 h-4 sm:w-5 h-5 fill-current" />
          </button>

          <button
            onClick={() => setLoop(!loop)}
            className={`hidden sm:flex transition p-1.5 w-8 h-8 items-center justify-center rounded-full ${loop ? 'text-pink-500 bg-pink-500/10' : 'text-zinc-400 hover:text-white bg-zinc-800/50 hover:bg-zinc-700/50'}`}
            title={loop ? "Looping: On" : "Looping: Off"}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Volume & Queue (volume slider is hidden on mobile screens) */}
      <div className="flex items-center justify-end flex-shrink-0 gap-1.5 sm:gap-3 pl-2 sm:min-w-[20%]">
        {sleepSecondsLeft !== undefined && sleepSecondsLeft !== null && (
          <div className="flex items-center gap-1 bg-pink-500/10 border border-pink-500/20 text-pink-400 text-[10px] sm:text-xs px-2 py-1 rounded-full font-mono shrink-0 select-none animate-pulse" title="Bedtime sleep timer active">
            <Clock className="w-3 h-3 text-pink-500" />
            <span>{Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}</span>
          </div>
        )}

        {onToggleQueue && (
          <button 
            onClick={onToggleQueue}
            className={`p-2 rounded-full hover:bg-zinc-800/40 transition-colors shrink-0 ${isQueueVisible ? 'text-blue-400 bg-zinc-850' : 'text-zinc-400 hover:text-white'}`}
            title="Toggle Queue"
          >
            <ListMusic className="w-5 h-5" />
          </button>
        )}
        
        {/* Volume - hidden on mobile to keep player spacious */}
        <div className="hidden sm:flex items-center gap-2">
          <button 
            onClick={() => setIsMuted(!isMuted)} 
            className="text-zinc-400 hover:text-white transition p-1.5"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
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
            className="w-16 md:w-24 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white hover:accent-blue-400"
          />
        </div>
      </div>

    </div>
  );
}
