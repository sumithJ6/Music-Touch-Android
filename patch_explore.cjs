const fs = require('fs');

let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf8');

const targetProps = `interface ExploreViewProps {`;
const replacementProps = `interface ExploreViewProps {
  config?: { isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean };`;
code = code.replace(targetProps, replacementProps);

const targetComp = `export function ExploreView({ onPlayTrack, onAddToQueue, history, activityLog, onArtistClick }: ExploreViewProps) {`;
const replacementComp = `export function ExploreView({ onPlayTrack, onAddToQueue, history, activityLog, onArtistClick, config }: ExploreViewProps) {`;
code = code.replace(targetComp, replacementComp);

const targetReturn = `return (
    <div className="flex-1 overflow-y-auto pb-32">`;
const replacementReturn = `
  useEffect(() => {
    if (config?.showRecommendations !== false && activityLog && activityLog.length > 0 && aiRecommendations.length === 0 && !isAiLoading) {
      setIsAiLoading(true);
      const recentSong = activityLog[0].song;
      const artistName = Array.isArray(recentSong.artist) ? recentSong.artist[0]?.name : recentSong.artist?.name || 'Unknown Artist';
      fetch(\`/api/radio?track=\${encodeURIComponent(recentSong.name)}&artist=\${encodeURIComponent(artistName)}\`)
        .then(r => r.json())
        .then(data => {
          if (data.results && data.results.length > 0) {
            setAiRecommendations(data.results.slice(0, 15));
          }
        })
        .catch(e => console.error(e))
        .finally(() => setIsAiLoading(false));
    }
  }, [config?.showRecommendations, activityLog]);

  const bgStyle: any = {};
  if (config?.bgUrl) {
    bgStyle.backgroundImage = \`url(\${config.bgUrl})\`;
    bgStyle.backgroundSize = 'cover';
    bgStyle.backgroundPosition = 'center';
    bgStyle.backgroundAttachment = 'fixed';
  }
  if (config?.bgColor) {
    bgStyle.backgroundColor = config.bgColor;
  }

  return (
    <div className="flex-1 overflow-y-auto pb-32 relative" style={bgStyle}>
      {config?.bgUrl && <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-0 pointer-events-none" />}
      <div className="relative z-10">
      {config?.isBlank ? (
        <div className="flex flex-col items-center justify-center p-12 text-[var(--text-muted)] min-h-[50vh]">
          {config?.bgUrl || config?.bgColor ? null : <p>Explore is blank.</p>}
        </div>
      ) : (
      <>`;
code = code.replace(targetReturn, replacementReturn);

const targetEnd = `      </div>
    </div>
  );
}`;
const replacementEnd = `      </>
      )}
      </div>
    </div>
  );
}`;
code = code.replace(targetEnd, replacementEnd);

const targetRenderAi = `{aiRecommendations.length > 0 && (`;
const replacementRenderAi = `{(config?.showRecommendations !== false) && aiRecommendations.length > 0 && (`;
code = code.replace(targetRenderAi, replacementRenderAi);

fs.writeFileSync('src/components/ExploreView.tsx', code);
