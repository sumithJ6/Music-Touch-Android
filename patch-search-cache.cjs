const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf-8');

if (!code.includes('const searchCache: Record<string, any[]> = {};')) {
  code = code.replace(/export function SearchView\(\{/g, 'const searchCache: Record<string, any[]> = {};\n\nexport function SearchView({');
}

const fetchResultsRegex = /const fetchResults = async \(\) => \{/;
code = code.replace(fetchResultsRegex, `const fetchResults = async () => {\n    const cacheKey = \`\${query}-\${activeTab}\`;\n    if (searchCache[cacheKey]) {\n      setResults(searchCache[cacheKey]);\n      setIsLoading(false);\n      return;\n    }`);

const setResultRegex = /setResults\(Array\.isArray\(data\) \? data : \[\]\);/;
code = code.replace(setResultRegex, 'const finalData = Array.isArray(data) ? data : [];\n        setResults(finalData);\n        searchCache[cacheKey] = finalData;');

fs.writeFileSync('src/components/SearchView.tsx', code);
