import React from 'react';
import { X, Link as LinkIcon, Youtube, Check } from 'lucide-react';
import { YTSong } from '../types';

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  track?: YTSong;
  type: 'track' | 'album' | 'artist';
  id?: string;
  name?: string;
  artist?: string;
}

export function ShareDialog({ isOpen, onClose, track, type, id, name, artist }: ShareDialogProps) {
  const [copiedLink, setCopiedLink] = React.useState<'music' | 'youtube' | null>(null);

  if (!isOpen) return null;

  const getMusicTouchLink = () => {
    const url = new URL(window.location.origin);
    if (type === 'track' && track) {
      url.searchParams.set('q', track.name);
      url.searchParams.set('play', track.videoId);
    } else if (type === 'album' && id) {
      url.searchParams.set('view', 'album');
      url.searchParams.set('album', id);
      if (name) url.searchParams.set('albumTitle', name);
      if (artist) url.searchParams.set('albumArtist', artist);
    } else if (type === 'artist' && id) {
      url.searchParams.set('view', 'artist');
      url.searchParams.set('artist', id);
    }
    return url.toString();
  };

  const getYoutubeLink = () => {
    if (type === 'track' && track) {
      return `https://music.youtube.com/watch?v=${track.videoId}`;
    } else if (type === 'album' && id) {
      return `https://music.youtube.com/playlist?list=${id}`;
    } else if (type === 'artist' && id) {
      return `https://music.youtube.com/channel/${id}`;
    }
    return 'https://music.youtube.com';
  };

  const handleCopy = (linkType: 'music' | 'youtube') => {
    const link = linkType === 'music' ? getMusicTouchLink() : getYoutubeLink();
    navigator.clipboard.writeText(link).then(() => {
      setCopiedLink(linkType);
      setTimeout(() => {
        setCopiedLink(null);
        onClose();
      }, 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-str)]/50">
          <h3 className="text-[var(--text-primary)] font-bold text-lg tracking-tight">Share</h3>
          <button onClick={onClose} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-full hover:bg-[var(--border-str)] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4 space-y-3">
          <p className="text-sm text-[var(--text-secondary)] mb-4">Choose which link to copy and share.</p>
          
          <button 
            onClick={() => handleCopy('music')}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-[var(--accent)]/10 hover:bg-[var(--accent-hover)]/20 border border-[var(--accent)]/20 hover:border-[var(--accent)]/40 transition-colors text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[var(--accent)]/20 flex items-center justify-center">
                <LinkIcon className="w-4 h-4 text-[var(--accent)]" />
              </div>
              <div>
                <div className="text-[var(--text-primary)] font-bold text-sm group-hover:text-[var(--text-primary)]">Music Touch Link</div>
                <div className="text-[var(--accent)]/60 text-xs">Opens in this app</div>
              </div>
            </div>
            {copiedLink === 'music' && <Check className="w-5 h-5 text-[var(--accent)]" />}
          </button>

          <button 
            onClick={() => handleCopy('youtube')}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 transition-colors text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                <Youtube className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <div className="text-red-100 font-bold text-sm group-hover:text-red-50">YouTube Music Link</div>
                <div className="text-red-400/60 text-xs">Standard YTM link</div>
              </div>
            </div>
            {copiedLink === 'youtube' && <Check className="w-5 h-5 text-red-400" />}
          </button>
        </div>
        
        {copiedLink && (
          <div className="bg-[var(--accent)]/20 text-emerald-300 text-xs font-bold p-3 text-center animate-in slide-in-from-bottom-2">
            Copied to clipboard!
          </div>
        )}
      </div>
    </div>
  );
}
