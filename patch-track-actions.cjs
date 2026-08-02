const fs = require('fs');
let code = fs.readFileSync('src/components/TrackActionsMenu.tsx', 'utf-8');

code = code.replace(
  /onRemove\?: \(track: YTSong\) => void;/g,
  "onRemove?: (track: YTSong) => void;\n  onMoveUp?: () => void;\n  onMoveDown?: () => void;"
);

code = code.replace(
  /onRemove\n\}: TrackActionsMenuProps\)/g,
  "onRemove,\n  onMoveUp,\n  onMoveDown\n}: TrackActionsMenuProps)"
);

const newButtons = `
            {onMoveUp && (
              <button
                onClick={(e) => { e.stopPropagation(); onMoveUp(); setIsOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] active:bg-[var(--surface-elevated)]/80 transition-colors whitespace-nowrap"
              >
                <ArrowUp className="w-4 h-4 shrink-0" />
                <span>Move Up</span>
              </button>
            )}
            {onMoveDown && (
              <button
                onClick={(e) => { e.stopPropagation(); onMoveDown(); setIsOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] active:bg-[var(--surface-elevated)]/80 transition-colors whitespace-nowrap"
              >
                <ArrowDown className="w-4 h-4 shrink-0" />
                <span>Move Down</span>
              </button>
            )}
            {onRemove && (
`;

code = code.replace(
  /\{onRemove && \(/g,
  newButtons
);

if (!code.includes("ArrowUp, ArrowDown")) {
  code = code.replace(
    /import \{ Plus, Play, MoreVertical, /g,
    "import { Plus, Play, MoreVertical, ArrowUp, ArrowDown, "
  );
}

fs.writeFileSync('src/components/TrackActionsMenu.tsx', code);
