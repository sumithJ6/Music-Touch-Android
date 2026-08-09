const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const targetState = `const [aiEnabled, setAiEnabled] = useState<boolean>(() => {`;
const configState = `const [exploreConfig, setExploreConfig] = useState<{ isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean }>(() => {
    try {
      return JSON.parse(localStorage.getItem('explore_config') || '{"isBlank":false,"bgUrl":"","bgColor":"","showRecommendations":true}');
    } catch {
      return { isBlank: false, bgUrl: '', bgColor: '', showRecommendations: true };
    }
  });

  useEffect(() => {
    localStorage.setItem('explore_config', JSON.stringify(exploreConfig));
  }, [exploreConfig]);

  ${targetState}`;

appCode = appCode.replace(targetState, configState);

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

appCode = appCode.replace(exploreTarget, exploreReplacement);

const settingsTarget = `<SettingsView
               onOpenPrivateServer={() => setViewMode('private')}
               aiEnabled={aiEnabled}`;

const settingsReplacement = `<SettingsView
               onOpenPrivateServer={() => setViewMode('private')}
               exploreConfig={exploreConfig}
               setExploreConfig={setExploreConfig}
               aiEnabled={aiEnabled}`;

appCode = appCode.replace(settingsTarget, settingsReplacement);

fs.writeFileSync('src/App.tsx', appCode);
