const fs = require('fs');

let fileStr = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');
fileStr = fileStr.replace(/const \[userRequestStatus, setUserRequestStatus\] = useState<UserServerRequestItem \| null>\(null\);\n/, '');
fileStr = fileStr.replace(/const \[loadingStatus, setLoadingStatus\] = useState\(false\);\n/, '');
fs.writeFileSync('src/components/PrivateServerView.tsx', fileStr);
