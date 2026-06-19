import fs from 'fs';
let content = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

// Replace lucide imports to include PanelLeftClose and PanelLeftOpen
content = content.replace("import { Search, History, Settings, Clock, Sparkles, Download, Library, Disc, Music, Compass } from 'lucide-react';",
"import { Search, History, Settings, Clock, Sparkles, Download, Library, Disc, Music, Compass, PanelLeftClose, PanelLeftOpen } from 'lucide-react';\nimport { useState, useEffect } from 'react';");

// Inject state
content = content.replace("export function Sidebar({",
`export function Sidebar({`);

content = content.replace("  const navItems = [",
`  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(isCollapsed));
  }, [isCollapsed]);

  const navItems = [`);

// Modify aside width
content = content.replace('w-[72px] md:w-64', '${isCollapsed ? \'w-[72px]\' : \'w-[72px] md:w-64\'}');
content = content.replace('className="w-[72px]', 'className={`w-[72px]');
content = content.replace(' duration-300">', ' duration-300`}>');

// Modify brand header layout to accommodate button
content = content.replace(
  '<div className="p-4 border-b border-[var(--border-subtle)] flex flex-col items-center md:items-start gap-1">',
  `<div className={\`p-4 border-b border-[var(--border-subtle)] flex flex-col items-center \${isCollapsed ? '' : 'md:items-start'} gap-1 relative\`}>`
);

content = content.replace(
  '<div className="min-w-0 hidden md:block">',
  '<div className={`min-w-0 hidden ${isCollapsed ? \'\' : \'md:block\'}`}>'
);

content = content.replace(
  '<div className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest text-center md:text-left md:px-2.5 mb-2 hidden md:block">',
  '<div className={`text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest text-center ${isCollapsed ? \'\' : \'md:text-left md:px-2.5\'} mb-2 hidden ${isCollapsed ? \'\' : \'md:block\'}`}>'
);

content = content.replace(
  '<span className="hidden md:block text-left flex-1" style={{ paddingBottom: \'8px\' }}>{item.label}</span>',
  '<span className={`hidden ${isCollapsed ? \'\' : \'md:block\'} text-left flex-1`} style={{ paddingBottom: \'8px\' }}>{item.label}</span>'
);

content = content.replace(
  '<span className={`hidden md:inline-flex text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 border transition ${',
  '<span className={`hidden ${isCollapsed ? \'\' : \'md:inline-flex\'} text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 border transition ${'
);

content = content.replace(
  '<span className="hidden md:block text-left">Settings</span>',
  '<span className={`hidden ${isCollapsed ? \'\' : \'md:block\'} text-left`}>Settings</span>'
);

// Add toggle button to settings/footer section
content = content.replace(
  `{/* Footer Settings Link */}`,
  `{/* Footer Settings Link */}
      <div className="px-2 md:px-4 pt-2 hidden md:flex items-center justify-center relative">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-zinc-500 hover:text-zinc-300 transition-colors p-2 rounded-xl hover:bg-zinc-800/50 flex w-full justify-center"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>`
);

fs.writeFileSync('src/components/Sidebar.tsx', content);
