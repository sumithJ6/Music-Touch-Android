const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const targetEffect = `useEffect(() => {
    setPlayed(0);
    setLyrics('');
  }, [currentTrack?.videoId]);`;

const mediaSessionCode = `useEffect(() => {
    setPlayed(0);
    setLyrics('');

    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.name,
        artist: getArtistName(currentTrack.artist),
        album: currentTrack.album?.name || '',
        artwork: currentTrack.thumbnails?.map(t => ({
          src: t.url,
          sizes: \`\${t.width}x\${t.height}\`,
          type: 'image/jpeg'
        })) || []
      });
    }
  }, [currentTrack]);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => onSetIsPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => onSetIsPlaying(false));
      navigator.mediaSession.setActionHandler('previoustrack', onPrevious || null);
      navigator.mediaSession.setActionHandler('nexttrack', onNext || null);
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
           handleSeek(details.seekTime);
        }
      });
    }
    
    // Cleanup
    return () => {
      if ('mediaSession' in navigator) {
         navigator.mediaSession.setActionHandler('play', null);
         navigator.mediaSession.setActionHandler('pause', null);
         navigator.mediaSession.setActionHandler('previoustrack', null);
         navigator.mediaSession.setActionHandler('nexttrack', null);
         navigator.mediaSession.setActionHandler('seekto', null);
      }
    };
  }, [onSetIsPlaying, onPrevious, onNext]);`;

code = code.replace(targetEffect, mediaSessionCode);
fs.writeFileSync('src/components/Player.tsx', code);
