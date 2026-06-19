const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

content = content.replace(
  'isLiked?: boolean;\\n}',
  'isLiked?: boolean;\\n  onDurationUpdate?: (duration: number) => void;\\n}'
);

content = content.replace(
  'isLiked\\n}: PlayerProps',
  'isLiked,\\n  onDurationUpdate\\n}: PlayerProps'
);

content = content.replace(
  'onDuration={(total: number) => setDuration(total)}',
  'onDuration={(total: number) => { setDuration(total); if(onDurationUpdate) onDurationUpdate(total); }}'
);

fs.writeFileSync('src/components/Player.tsx', content);
