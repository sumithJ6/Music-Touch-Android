const fs = require('fs');
let body = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

body = body.replace(
  '<span className="hidden sm:inline">AI Playlist</span><span className="sm:hidden">AI</span>\n </button>\n </div>\n </div>',
  '<span className="hidden sm:inline">AI Playlist</span><span className="sm:hidden">AI</span>\n </button>\n </div>'
);

fs.writeFileSync('src/components/PlaylistsView.tsx', body);
