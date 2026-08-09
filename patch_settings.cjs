const fs = require('fs');

let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

const targetProps = `interface SettingsViewProps {`;
const replacementProps = `interface SettingsViewProps {
 exploreConfig?: { isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean };
 setExploreConfig?: (config: any) => void;`;
code = code.replace(targetProps, replacementProps);

const targetComp = `export function SettingsView({ aiEnabled, setAiEnabled`;
const replacementComp = `export function SettingsView({ exploreConfig, setExploreConfig, aiEnabled, setAiEnabled`;
code = code.replace(targetComp, replacementComp);

const targetSection = `{/* Account Profile Management */}`;
const replacementSection = `{/* Explore Page Customization */}
        {exploreConfig && setExploreConfig && (
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 mb-8">
            <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 mb-4">
              <Compass className="w-5 h-5 text-[var(--accent)]" />
              Explore Page Customization
            </h3>
            
            <div className="flex items-start justify-between gap-4 py-2 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Keep Completely Blank</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Hide all default content on the explore page</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input type="checkbox" checked={exploreConfig.isBlank} onChange={(e) => setExploreConfig({ ...exploreConfig, isBlank: e.target.checked })} className="sr-only peer" />
                <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
              </label>
            </div>
            
            <div className="flex items-start justify-between gap-4 py-2 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Show Activity Recommendations</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Display recommendations based on your listening history</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input type="checkbox" checked={exploreConfig.showRecommendations} onChange={(e) => setExploreConfig({ ...exploreConfig, showRecommendations: e.target.checked })} className="sr-only peer" />
                <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
              </label>
            </div>

            <div className="py-3 space-y-2">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Custom Background URL</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Set a background image for the explore page</p>
              </div>
              <input 
                type="text" 
                value={exploreConfig.bgUrl} 
                onChange={(e) => setExploreConfig({ ...exploreConfig, bgUrl: e.target.value })} 
                placeholder="https://example.com/image.jpg"
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            
            <div className="py-3 space-y-2">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Custom Background Color</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Set a color code (e.g. #ff0000 or rgba(0,0,0,0.5))</p>
              </div>
              <input 
                type="text" 
                value={exploreConfig.bgColor} 
                onChange={(e) => setExploreConfig({ ...exploreConfig, bgColor: e.target.value })} 
                placeholder="#000000"
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>
        )}

        {/* Account Profile Management */}`;
code = code.replace(targetSection, replacementSection);

const importRegex = /import \{ (.*) \} from 'lucide-react';/;
if (code.match(importRegex) && !code.includes('Compass')) {
  code = code.replace(importRegex, "import { $1, Compass } from 'lucide-react';");
}

fs.writeFileSync('src/components/SettingsView.tsx', code);
