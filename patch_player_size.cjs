const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
    /'bottom\-40 md\:bottom\-28 right\-4 w\-56 md\:w\-72 aspect\-video rounded\-lg shadow\-xl opacity\-100 pointer\-events\-auto border border\-\[var\(\-\-border\-str\)\] bg\-black overflow\-hidden'/g,
    "'bottom-40 md:bottom-28 right-4 w-[360px] max-w-[calc(100vw-32px)] aspect-video min-h-[200px] rounded-lg shadow-xl opacity-100 pointer-events-auto border border-[var(--border-str)] bg-black overflow-hidden'"
);

fs.writeFileSync('src/components/Player.tsx', code);
