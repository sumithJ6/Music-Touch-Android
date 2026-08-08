const fs = require('fs');

let code = fs.readFileSync('src/components/TrackList.tsx', 'utf8');

const importRegex = /import \{ Play \} from 'lucide-react';/;
code = code.replace(importRegex, "import { Play, Trash2 } from 'lucide-react';");

const target = `<TrackActionsMenu
          track={track}
          onPlay={() => onPlay(track, idx)}
          onAddToQueue={() => onAddToQueue(track)}
          onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
          onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(track) : undefined}
          onRemove={onRemove ? () => onRemove(track) : undefined}
          playlists={playlists}
          onAddToPlaylist={onAddToPlaylist}
          onRemoveFromPlaylist={onRemoveFromPlaylist}
          onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
        />`;

const replacement = `{onRemove && isDraggable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(track);
            }}
            className="text-[var(--text-muted)] hover:text-red-400 p-2 sm:p-2.5 rounded-full hover:bg-red-400/10 transition-colors"
            title="Remove from Playlist"
          >
            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
          </button>
        )}
        <TrackActionsMenu
          track={track}
          onPlay={() => onPlay(track, idx)}
          onAddToQueue={() => onAddToQueue(track)}
          onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
          onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(track) : undefined}
          onRemove={onRemove ? () => onRemove(track) : undefined}
          playlists={playlists}
          onAddToPlaylist={onAddToPlaylist}
          onRemoveFromPlaylist={onRemoveFromPlaylist}
          onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
        />`;

code = code.replace(target, replacement);
fs.writeFileSync('src/components/TrackList.tsx', code);
