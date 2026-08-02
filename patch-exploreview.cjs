const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

if (!code.includes("const [limit, setLimit] = useState(20);")) {
  code = code.replace(
    /const \[isLoading, setIsLoading\] = useState\(true\);/,
    "const [isLoading, setIsLoading] = useState(true);\n  const [limit, setLimit] = useState(20);\n  const observerTarget = useRef<HTMLDivElement>(null);\n\n  useEffect(() => {\n    const observer = new IntersectionObserver((entries) => {\n      if (entries[0].isIntersecting) {\n        setLimit((prev) => prev + 20);\n      }\n    }, { threshold: 0.1 });\n    if (observerTarget.current) observer.observe(observerTarget.current);\n    return () => observer.disconnect();\n  }, []);"
  );
  
  code = code.replace(
    /import React, \{ useState, useEffect \} from 'react';/,
    "import React, { useState, useEffect, useRef } from 'react';"
  );
  
  code = code.replace(
    /exploreData\.map\(\(track, idx\) => \(/g,
    "exploreData.slice(0, limit).map((track, idx) => ("
  );
  
  code = code.replace(
    /<\/div>\s*\) : \(\s*<div className="flex flex-col items-center justify-center py-20">/g,
    "</div>\n            {exploreData.length > limit && <div ref={observerTarget} className=\"h-10 w-full col-span-full\"></div>}\n          </div>\n        ) : (\n          <div className=\"flex flex-col items-center justify-center py-20\">"
  );

  fs.writeFileSync('src/components/ExploreView.tsx', code);
}
