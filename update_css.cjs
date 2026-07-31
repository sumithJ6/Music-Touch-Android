const fs = require('fs');
let css = fs.readFileSync('src/index.css', 'utf-8');

// Replace colors
css = css.replace(/--surface-base: #f7f4ed;/, '--surface-base: #f4eee1;');
css = css.replace(/--surface-raised: #ede8dc;/, '--surface-raised: #eaddcb;');
css = css.replace(/--surface-elevated: #e2dbc9;/, '--surface-elevated: #d6ccb8;');
css = css.replace(/--text-primary: #1c1a16;/, '--text-primary: #3b372f;');
css = css.replace(/--text-secondary: #524d43;/, '--text-secondary: #5e594d;');
css = css.replace(/--text-muted: #888070;/, '--text-muted: #8a8374;');
css = css.replace(/--accent: #d85a38;/, '--accent: #5e7a67;'); // muted sage green
css = css.replace(/--accent-hover: #bd4828;/, '--accent-hover: #4d6655;');

css = css.replace(/--surface-base: #11100f;/, '--surface-base: #1e1d1a;');
css = css.replace(/--surface-raised: #1c1a18;/, '--surface-raised: #2a2926;');
css = css.replace(/--surface-elevated: #292623;/, '--surface-elevated: #363531;');
css = css.replace(/--text-primary: #f5f0e6;/, '--text-primary: #e3dec9;');
css = css.replace(/--text-secondary: #c2bbb0;/, '--text-secondary: #bab6a5;');
css = css.replace(/--text-muted: #827b6f;/, '--text-muted: #918e80;');
css = css.replace(/--accent: #f26849;/, '--accent: #a3b899;'); // muted light sage
css = css.replace(/--accent-hover: #ff8164;/, '--accent-hover: #b5ccaa;');

// Update keyframes
css = css.replace(/@keyframes modalSpring \{[\s\S]*?100% \{[\s\S]*?transform: scale\(1\) translateY\(0\);[\s\S]*?\}[\s\S]*?\}/, `@keyframes modalFadeIn {
  0% {
    opacity: 0;
    transform: translateY(4px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}`);

fs.writeFileSync('src/index.css', css);
