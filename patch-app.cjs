const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

// Add import
code = code.replace("import { AuthModal } from './components/AuthModal';", "import { AuthModal } from './components/AuthModal';\nimport { LandingPages } from './components/LandingPages';");

// Replace state
code = code.replace(/const \[hasAcceptedWarning, setHasAcceptedWarning\] = useState\(\(\) => \{\s*return localStorage\.getItem\('hasAcceptedWarning'\) === 'true';\s*\}\);/,
`const [appRoute, setAppRoute] = useState<'landing' | 'app'>(() => {
  return localStorage.getItem('hasSeenLanding') === 'true' ? 'app' : 'landing';
});`);

// Update persistence
code = code.replace(/localStorage\.setItem\('hasAcceptedWarning', String\(hasAcceptedWarning\)\);/, 
`if (appRoute === 'app') {
    localStorage.setItem('hasSeenLanding', 'true');
  }`);
code = code.replace(/\[hasAcceptedWarning, aiEnabled\]/, "[appRoute, aiEnabled]");

// Replace rendering
let startIdx = code.indexOf('if (!hasAcceptedWarning) {');
let endIdx = code.indexOf('return (', startIdx + 20);

const landingView = `
  if (appRoute === 'landing') {
    return (
      <LandingPages
        onEnterApp={() => setAppRoute('app')}
        onSaveProfile={handleAuthComplete}
        showToast={showToast}
      />
    );
  }

  `;

if (startIdx !== -1 && endIdx !== -1) {
    code = code.substring(0, startIdx) + landingView + code.substring(endIdx);
}

fs.writeFileSync('src/App.tsx', code);
