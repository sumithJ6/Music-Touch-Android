const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

content = content.replace(
  /className=\{(.*?)\b(w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0)\b(.*?)\}/g,
  (match, p1, p2, p3) => {
    // If it's the premium desk button
    if (content.includes('setShowPremiumDesk')) {
      // Actually this regex will hit all instances of this exact class, but wait, both Queue and PremiumDesk have similar classes.
      return match;
    }
  }
);
// Too risky. Let's just do it directly.

content = content.replace(
  /className=\{`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \$\{showPremiumDesk/g,
  'className={`hidden sm:flex w-10 h-10 items-center justify-center rounded-xl transition shrink-0 focus-ring ${showPremiumDesk'
);

content = content.replace(
  /<div className="flex items-center gap-1 sm:gap-1.5 ml-1 sm:ml-2">/g,
  '<div className="hidden sm:flex items-center gap-1 sm:gap-1.5 ml-1 sm:ml-2">'
);

content = content.replace(
  /className=\{`flex transition w-8 h-8 sm:w-10 sm:h-10 items-center justify-center rounded-full border/g,
  'className={`hidden sm:flex transition w-8 h-8 sm:w-10 sm:h-10 items-center justify-center rounded-full border'
);

fs.writeFileSync('src/components/Player.tsx', content);
