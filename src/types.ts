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
