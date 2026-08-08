const fs = require('fs');

let code = fs.readFileSync('src/components/TrackList.tsx', 'utf8');

code = code.replace(/<div className="max-w-5xl mx-auto space-y-2">[\s\S]*/, `<div className="max-w-5xl mx-auto space-y-2">
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={items}
            strategy={verticalListSortingStrategy}
          >
            {visibleTracks.map((track, idx) => {
              const isCurrent = track.videoId === currentTrackId;
              const thumbnail = track.thumbnails?.[0]?.url;
              const artistName = getArtistName(track.artist);
              const id = \`track-\${idx}\`;

              return (
                <SortableTrackItem
                  key={id}
                  id={id}
                  idx={idx}
                  track={track}
                  isCurrent={isCurrent}
                  thumbnail={thumbnail}
                  artistName={artistName}
                  onPlay={onPlay}
                  onArtistClick={onArtistClick}
                  onAddToQueue={onAddToQueue}
                  onStartRadio={onStartRadio}
                  onMoreLikeThis={onMoreLikeThis}
                  onRemove={onRemove}
                  onMoveUp={onMoveUp}
                  onMoveDown={onMoveDown}
                  playlists={playlists}
                  onAddToPlaylist={onAddToPlaylist}
                  onRemoveFromPlaylist={onRemoveFromPlaylist}
                  onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                  formatTime={formatTime}
                  isDraggable={!!onReorder}
                />
              );
            })}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
`);

fs.writeFileSync('src/components/TrackList.tsx', code);
