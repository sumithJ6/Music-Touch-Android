const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

const importStatement = `import { AdminView } from './components/AdminView';\nimport { PrivacyPolicyView, TermsView } from './components/LegalViews';`;
code = code.replace(`import { AdminView } from './components/AdminView';`, importStatement);

const renderLogic = `  if (window.location.pathname === '/privacy') {
    return <PrivacyPolicyView />;
  }
  if (window.location.pathname === '/terms') {
    return <TermsView />;
  }

  if (!enteredApp) {`;

code = code.replace(`  if (!enteredApp) {`, renderLogic);
fs.writeFileSync('src/App.tsx', code);
