const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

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

appCode = appCode.replace(targetState, configState);
fs.writeFileSync('src/App.tsx', appCode);
