const fs = require('fs');
let fileStr = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

fileStr = fileStr.replace('onSubmit={handleLoginAccount}', 'onSubmit={handleLoginSubmit}');

const handleSelectStr = `
  const handleSelectProviderPreset = (p: string) => {
    setProvider(p);
    if (p === 'NVIDIA NIM') {
      setBaseUrl('https://integrate.api.nvidia.com/v1');
      setModel('z-ai/glm-5.2');
    } else if (p === 'OpenAI') {
      setBaseUrl('https://api.openai.com/v1');
      setModel('gpt-4o-mini');
    } else if (p === 'Gemini') {
      setBaseUrl('https://generativelanguage.googleapis.com/v1beta');
      setModel('gemini-1.5-flash');
    }
  };
`;

// Insert before handleSaveConfig
fileStr = fileStr.replace(/const handleSaveConfig = \(e: React\.FormEvent\) => \{/, handleSelectStr + '\n  const handleSaveConfig = (e: React.FormEvent) => {');

fs.writeFileSync('src/components/PrivateServerView.tsx', fileStr);
