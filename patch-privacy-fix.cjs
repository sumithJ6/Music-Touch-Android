const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const insertStateAfter = "const [history, setHistory] = useState<ActivityLogItem[]>([]);";
code = code.replace(insertStateAfter, insertStateAfter + "\n  const [privacyMode, setPrivacyMode] = useState(false);");

fs.writeFileSync('src/App.tsx', code);
console.log("Privacy mode fixed");
