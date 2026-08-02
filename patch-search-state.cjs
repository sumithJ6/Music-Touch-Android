const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf-8');

code = code.replace(/const \[isLoadingMore, setIsLoadingMore\] = useState\(false\);\n?/g, '');
code = code.replace(/const observerTarget = useRef<HTMLDivElement>\(null\);\n?/g, '');

fs.writeFileSync('src/components/SearchView.tsx', code);
