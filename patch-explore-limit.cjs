const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

// Remove limit state and observer
code = code.replace(/const \[limit, setLimit\] = useState\(20\);\s*const observerTarget = useRef<HTMLDivElement>\(null\);\s*useEffect\(\(\) => \{\s*const observer = new IntersectionObserver\(\(entries\) => \{\s*if \(entries\[0\]\.isIntersecting\) \{\s*setLimit\(\(prev\) => prev \+ 20\);\s*\}\s*\}, \{ threshold: 0\.1 \}\);\s*if \(observerTarget\.current\) observer\.observe\(observerTarget\.current\);\s*return \(\) => observer\.disconnect\(\);\s*\}, \[\]\);/g, '');

// Replace slice(0, limit)
code = code.replace(/\{exploreData\.slice\(0, limit\)\.map/g, '{exploreData.map');

fs.writeFileSync('src/components/ExploreView.tsx', code);
