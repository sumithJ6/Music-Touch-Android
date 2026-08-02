const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

code = code.replace(
  /\s*\/\/ Clean slug helper\s*if \(\!cleanName\) \{/,
  `\n  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginUsername.replace(/@/g, '').trim();
    if (!cleanName) {`
);

fs.writeFileSync('src/components/PrivateServerView.tsx', code);
