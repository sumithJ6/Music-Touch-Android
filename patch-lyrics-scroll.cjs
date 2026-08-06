const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// We can add an auto-scroll ref and effect.
const lyricsDivRegex = /<div className="text-xl md:text-3xl font-bold leading-relaxed tracking-tight text-\[var\(--text-primary\)\] whitespace-pre-wrap max-h-\[50vh\] overflow-y-auto px-4 lyrics-scroll">/;

const replaceCode = `
<div 
  className="text-xl md:text-3xl font-bold leading-relaxed tracking-tight text-[var(--text-primary)] whitespace-pre-wrap max-h-[50vh] overflow-y-auto px-4 lyrics-scroll"
  ref={(el) => {
    if (el && !el.dataset.scrolling) {
      el.dataset.scrolling = "true";
      let scrollAmount = 0;
      const step = () => {
         if (el) {
           scrollAmount += 0.3;
           el.scrollTo(0, scrollAmount);
           if (scrollAmount >= el.scrollHeight - el.clientHeight) {
              scrollAmount = 0;
           }
           requestAnimationFrame(step);
         }
      };
      setTimeout(() => requestAnimationFrame(step), 2000);
    }
  }}
>
`;

code = code.replace(lyricsDivRegex, replaceCode);

fs.writeFileSync('src/components/Player.tsx', code);
console.log("Lyrics auto-scroll patched");
