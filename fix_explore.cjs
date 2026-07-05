const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf8');

code = code.replace(
  /<div className="flex items-center gap-3 mb-8 px-2 md:px-0 mt-8 md:mt-0">[\s\S]*?<h2 className="text-2xl font-black tracking-tight text-white m-0 leading-none">Discover<\/h2>[\s\S]*?<\/div>\s*<\/div>/,
  '<div className="mb-6 mt-8 md:mt-2 px-2 md:px-0 border-b border-[var(--border-subtle)] pb-4">\n  <h2 className="text-[34px] font-bold tracking-tight text-white m-0 leading-none">Discover</h2>\n  </div>'
);

code = code.replace(
  /<h3 className="text-lg font-bold text-\[var\(--accent\)\] mb-4 flex items-center gap-2">[\s\S]*?Analyzing your taste\.\.\.[\s\S]*?<\/h3>/,
  '<h3 className="text-xl font-bold tracking-tight text-white mb-4">\n Analyzing your taste...\n </h3>'
);

code = code.replace(
  /<h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">[\s\S]*?Recommended For You[\s\S]*?<\/h3>/,
  '<h3 className="text-xl font-bold tracking-tight text-white mb-4">\n Recommended For You\n </h3>'
);

code = code.replace(
  '<h3 className="text-lg font-bold text-white">Trending Picks</h3>',
  '<h3 className="text-xl font-bold tracking-tight text-white">Trending Picks</h3>'
);

code = code.replace(
  '<h3 className="text-lg font-bold text-white mb-4">Jump Back In</h3>',
  '<h3 className="text-xl font-bold tracking-tight text-white mb-4">Jump Back In</h3>'
);

fs.writeFileSync('src/components/ExploreView.tsx', code);
