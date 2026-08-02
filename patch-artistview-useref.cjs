const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf-8');

code = code.replace(
  /import React, \{ useState, useEffect \} from 'react';/,
  "import React, { useState, useEffect, useRef, useMemo } from 'react';"
);
code = code.replace(
  /import React, \{ useState, useEffect, useMemo \} from 'react';/,
  "import React, { useState, useEffect, useRef, useMemo } from 'react';"
);

fs.writeFileSync('src/components/ArtistView.tsx', code);
