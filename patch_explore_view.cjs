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
    if (config?.showRecommendations && activityLog && activityLog.length > 0 && aiRecommendations.length === 0 && !isAiLoading) {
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
      <div className="relative z-10">`;
code = code.replace(targetReturn, replacementReturn);

// End div for relative z-10
const targetEnd = `      </div>
    </div>
  );
}`;
const replacementEnd = `      </div>
      </div>
    </div>
  );
}`;
code = code.replace(targetEnd, replacementEnd);

// Handle blank config early return inside z-10
const targetBlank = `<div className="relative z-10">`;
const replacementBlank = `<div className="relative z-10">
      {config?.isBlank ? (
        <div className="flex flex-col items-center justify-center p-12 text-[var(--text-muted)] min-h-[50vh]">
          {config?.bgUrl || config?.bgColor ? null : <p>Explore is blank.</p>}
        </div>
      ) : (
      <>`;
code = code.replace(targetBlank, replacementBlank);

// We need to close the <> block before the end.
const targetEnd2 = `      </div>
      </div>
    </div>
  );
}`;
const replacementEnd2 = `      </>
      )}
      </div>
      </div>
    </div>
  );
}`;
code = code.replace(targetEnd2, replacementEnd2);


// Replace the first AI Recommendations block if it exists
const targetAiRecs = `{aiRecommendations.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-6 px-4 md:px-8">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center shrink-0">
                <BrainCircuit className="w-5 h-5 text-[var(--accent)]" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-black tracking-tight text-[var(--text-primary)]">AI Recommended</h2>
                <p className="text-xs md:text-sm text-[var(--text-secondary)]">Based on your recent listening</p>
              </div>
            </div>`;
// Replace the entire block if config?showRecommendations is false? Well, we can just wrap the render with config check.
const targetRenderAi = `{aiRecommendations.length > 0 && (`;
const replacementRenderAi = `{(config?.showRecommendations !== false) && aiRecommendations.length > 0 && (`;
code = code.replace(targetRenderAi, replacementRenderAi);


fs.writeFileSync('src/components/ExploreView.tsx', code);
