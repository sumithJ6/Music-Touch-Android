const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

// Add privacyMode to props
code = code.replace(/onOpenAuthModal\?: \(\) => void;/g, "onOpenAuthModal?: () => void;\\n  privacyMode?: boolean;");
code = code.replace(/onOpenAuthModal,/g, "onOpenAuthModal,\\n  privacyMode = false,");

// Update navSections based on privacy mode
code = code.replace(/const navSections = \[/g, "let navSections = [");
code = code.replace(/const mobileNavItems = \[/g, "let mobileNavItems = [");

const filterCode = `
  if (privacyMode) {
    navSections = [
      {
        title: 'Arena',
        items: [
          { id: 'search' as const, label: 'Search', icon: Search },
        ],
      },
      {
        title: 'System & Server',
        items: [
          { id: 'private' as const, label: 'Private Server', icon: Sparkles },
          { id: 'settings' as const, label: 'Settings', icon: Settings },
        ],
      }
    ];
    mobileNavItems = [
      { id: 'search', label: 'Search', icon: Search },
      { id: 'private', label: 'Private Server', icon: Sparkles },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  }
`;

code = code.replace(/let mobileNavItems = \[/g, filterCode + "\\n\\n  let mobileNavItems = [");

fs.writeFileSync('src/components/Sidebar.tsx', code);
console.log("Sidebar patched");
