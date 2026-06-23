export interface YTThumbnail {
 url: string;
 width: number;
 height: number;
}

export interface YTArtist {
 name: string;
 browseId?: string;
}

export interface YTSong {
 type: string;
 videoId: string;
 name: string;
 artist: YTArtist | YTArtist[];
 album?: { name: string; browseId: string };
 duration: number;
 thumbnails: YTThumbnail[];
}

export interface YTPlaylist {
 id: string; // unique ID (starts with 'local_' for user playlists, or actual youtube playlistId)
 name: string;
 description?: string;
 songs: YTSong[];
 createdAt: number;
 isLocal: boolean;
 thumbnails?: YTThumbnail[];
 artistName?: string;
}

export interface ActivityLogItem {
 song: YTSong;
 playedDuration: number;
 totalDuration: number;
 skipped: boolean;
 timestamp: number;
}

export type YTSearchResult = any;
export type PlayActivityInfo = any;


export interface YTArtistExtended extends YTArtist {
    id?: string;
    subscribers?: string;
    thumbnails?: YTThumbnail[];
    topSongs?: YTSong[];
}
