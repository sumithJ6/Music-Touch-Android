const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const target = `    const newUrl = \`\${window.location.pathname}?\${params.toString()}\`;
    // Prevent infinite loop by checking if it actually changed
    if (window.location.search !== \`?\${params.toString()}\` && params.toString() !== '') {
      window.history.replaceState(null, '', newUrl); // replaceState is smoother than pushState for rapid changes
    }`;

const replace = `    const searchString = params.toString();
    const newUrl = searchString ? \`\${window.location.pathname}?\${searchString}\` : window.location.pathname;
    
    // Prevent infinite loop by checking if it actually changed
    if (window.location.search !== \`?\${searchString}\` && !(window.location.search === '' && searchString === '')) {
      window.history.replaceState(null, '', newUrl); // replaceState is smoother than pushState for rapid changes
    }`;

code = code.replace(target, replace);
fs.writeFileSync('src/App.tsx', code);
