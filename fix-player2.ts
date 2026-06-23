import * as fs from 'fs';

let content = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Fix the volume slider color and track style
content = content.replace(/accent-blue-500/g, 'accent-[var(--accent)]');

// Update standard full screen layout with an Apple Music blurred artwork background
content = content.replace(
  /className="flex-1 border-b md:border-b-0 md:border-r border-\[var\(--border-subtle\)\] bg-\[var\(--surface-raised\)\]\/50 flex flex-col items-center justify-center p-8 relative overflow-hidden"/g,
  'className="flex-1 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[var(--surface-base)] flex flex-col items-center justify-center p-8 relative overflow-hidden"'
);

// Add Apple Music style blurred background to the full screen player container
content = content.replace(
  /<div className="absolute inset-0 bg-\[var\(--accent\)\]\/5 blur-\[100px\] -z-10"><\/div>/g,
  '<div className="absolute inset-0 -z-10"><img src={currentThumbnail} className="w-full h-full object-cover opacity-30 dark:opacity-20 blur-[100px] scale-150 transform" alt="" /></div>'
);

fs.writeFileSync('src/components/Player.tsx', content, 'utf-8');
