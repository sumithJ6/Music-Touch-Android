const fs = require('fs');

let fileStr = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

// There are 3 </div>s before the <form> at line 528. One of them is extra.
// Let's replace:
//          </div>
//        </div>
//      </div>
//      <form onSubmit={handleSaveConfig}
// with 
//          </div>
//        </div>
//      <form onSubmit={handleSaveConfig}

fileStr = fileStr.replace(
  /          <\/div>\n        <\/div>\n      <\/div>\n      <form onSubmit=\{handleSaveConfig\}/,
  `          </div>\n        </div>\n      <form onSubmit={handleSaveConfig}`
);

fs.writeFileSync('src/components/PrivateServerView.tsx', fileStr);
