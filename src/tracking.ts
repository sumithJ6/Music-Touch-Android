export type ActionType = 'play' | 'skip' | 'search' | 'tab' | 'click' | 'queue_add';

export interface UserAction {
  id: string;
  type: ActionType;
  data: any;
  timestamp: number;
}

export function getActions(): UserAction[] {
  try {
    const st = localStorage.getItem('music_user_actions');
    return st ? JSON.parse(st) : [];
  } catch (e) {
    return [];
  }
}

export function logAction(type: ActionType, data: any) {
  try {
    const actions = getActions();
    if (type === 'play' && data && actions.length > 0) {
      const latestPlay = actions.find(a => a.type === 'play');
      if (latestPlay && latestPlay.data) {
        const sameId =
          data.videoId &&
          latestPlay.data.videoId &&
          String(data.videoId).trim() === String(latestPlay.data.videoId).trim();
        const sameTitleArtist =
          data.name &&
          latestPlay.data.name &&
          String(data.name).trim().toLowerCase() === String(latestPlay.data.name).trim().toLowerCase() &&
          String(data.artistName || '').trim().toLowerCase() === String(latestPlay.data.artistName || '').trim().toLowerCase();

        if (sameId || sameTitleArtist) {
          latestPlay.timestamp = Date.now();
          latestPlay.data = { ...latestPlay.data, ...data };
          localStorage.setItem('music_user_actions', JSON.stringify(actions));
          return;
        }
      }
    }

    const newAction: UserAction = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      data,
      timestamp: Date.now()
    };
    actions.unshift(newAction);
    // keep last 500 actions
    if (actions.length > 500) actions.length = 500;
    localStorage.setItem('music_user_actions', JSON.stringify(actions));
  } catch (e) {}
}
