const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

if (!code.includes("import { createPortal }")) {
  code = code.replace(
    /import React, \{ useState, useEffect, useRef, useMemo \} from 'react';/,
    "import React, { useState, useEffect, useRef, useMemo } from 'react';\nimport { createPortal } from 'react-dom';"
  );
}

// Check where showPremiumDesk is rendered
if (code.includes("{showPremiumDesk && (")) {
  code = code.replace(
    /\{showPremiumDesk && \(/g,
    "{showPremiumDesk && typeof document !== 'undefined' && createPortal("
  );
  
  // Now we need to close the portal properly.
  // We'll use a regex to match the end of the showPremiumDesk block.
  // It looks like:
  //               </div>
  //             </div>
  //           </div>
  //         </div>
  //       )}
  code = code.replace(
    /<\/div>\s*<\/div>\s*<\/div>\s*\)\}/,
    "</div>\n            </div>\n          </div>\n        </div>\n      ), document.body)}"
  );
}

fs.writeFileSync('src/components/Player.tsx', code);
