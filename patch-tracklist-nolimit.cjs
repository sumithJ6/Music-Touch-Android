const fs = require('fs');
let code = fs.readFileSync('src/components/TrackList.tsx', 'utf-8');

// Remove limit state and observerTarget
code = code.replace(
  /const \[limit, setLimit\] = useState\(20\);\s*const observerTarget = useRef<HTMLDivElement>\(null\);/g,
  ""
);

// Remove useEffects related to limit
code = code.replace(
  /useEffect\(\(\) => \{\s*setLimit\(20\);\s*\}, \[tracks\]\);/g,
  ""
);

code = code.replace(
  /useEffect\(\(\) => \{\s*const observer = new IntersectionObserver\([\s\S]*?return \(\) => observer\.disconnect\(\);\s*\}, \[tracks\.length\]\);/g,
  ""
);

// Replace visibleTracks with just tracks
code = code.replace(
  /const visibleTracks = tracks\.slice\(0, limit\);/g,
  "const visibleTracks = tracks;"
);

// Remove the Loading more... div
code = code.replace(
  /\{limit < tracks\.length && \([\s\S]*?<\/div>\s*\)\}/g,
  ""
);

fs.writeFileSync('src/components/TrackList.tsx', code);
