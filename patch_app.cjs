const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add imports
const importStatement = `import { AdminView } from './components/AdminView';\nimport { PrivacyPolicyView, TermsView } from './components/LegalViews';`;
code = code.replace(`import { AdminView } from './components/AdminView';`, importStatement);

// 2. Add route handlers
const renderLogic = `  if (window.location.pathname === '/privacy') {
    return <PrivacyPolicyView />;
  }
  if (window.location.pathname === '/terms') {
    return <TermsView />;
  }

  if (!enteredApp) {`;

code = code.replace(`  if (!enteredApp) {`, renderLogic);

// 3. Add Explore Config state
const targetState = `  const [aiEnabled, setAiEnabled] = useState(false);`;
const configState = `  const [aiEnabled, setAiEnabled] = useState(false);
  const [exploreConfig, setExploreConfig] = useState<{ isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean }>(() => {
    try {
      return JSON.parse(localStorage.getItem('explore_config') || '{"isBlank":false,"bgUrl":"","bgColor":"","showRecommendations":true}');
    } catch {
      return { isBlank: false, bgUrl: '', bgColor: '', showRecommendations: true };
    }
  });

  useEffect(() => {
    localStorage.setItem('explore_config', JSON.stringify(exploreConfig));
  }, [exploreConfig]);`;

code = code.replace(targetState, configState);

// 4. Pass explore config to ExploreView
const exploreTarget = `<ExploreView 
              onPlayTrack={handlePlayTrack}
              onAddToQueue={handleAddToQueue}
              history={history.map(h => h.song)}
              activityLog={history}
              onArtistClick={handleArtistClick}
            />`;
const exploreReplacement = `<ExploreView 
              onPlayTrack={handlePlayTrack}
              onAddToQueue={handleAddToQueue}
              history={history.map(h => h.song)}
              activityLog={history}
              onArtistClick={handleArtistClick}
              config={exploreConfig}
            />`;
code = code.replace(exploreTarget, exploreReplacement);

// 5. Pass explore config to SettingsView
const settingsTarget = `<SettingsView
               onOpenPrivateServer={() => setViewMode('private')}
               aiEnabled={aiEnabled}`;
const settingsReplacement = `<SettingsView
               onOpenPrivateServer={() => setViewMode('private')}
               exploreConfig={exploreConfig}
               setExploreConfig={setExploreConfig}
               aiEnabled={aiEnabled}`;
code = code.replace(settingsTarget, settingsReplacement);

fs.writeFileSync('src/App.tsx', code);
