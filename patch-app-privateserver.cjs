const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /<PrivateServerView\s+userProfile=\{userProfile\}\s+showToast=\{showToast\}\s+\/>/,
  "<PrivateServerView userProfile={userProfile} showToast={showToast} onSaveAiConfig={(config) => { localStorage.setItem('ai_provider', config.provider); localStorage.setItem('ai_base_url', config.baseUrl); localStorage.setItem('ai_model', config.model); localStorage.setItem('ai_api_key', config.apiKey); localStorage.setItem('ai_custom_dns', config.customDns); showToast('Private Server config saved locally'); }} />"
);

fs.writeFileSync('src/App.tsx', code);
console.log("App PrivateServerView patched");
