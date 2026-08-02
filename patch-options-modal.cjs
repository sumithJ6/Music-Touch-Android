const fs = require('fs');
let code = fs.readFileSync('src/components/OptionsScreenModal.tsx', 'utf-8');

code = code.replace(/<button([^>]+)className="([^"]*?)w-full flex items-center([^"]*?)"/g, (match, p1, p2, p3) => {
  if (p2.includes('min-h-[44px]')) return match;
  return `<button${p1}className="${p2}w-full flex items-center min-h-[44px]${p3}"`;
});

// For safe area on mobile
code = code.replace(/pb-8 sm:pb-4/g, 'pb-10 sm:pb-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]');

fs.writeFileSync('src/components/OptionsScreenModal.tsx', code);
