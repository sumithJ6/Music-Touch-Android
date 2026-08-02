const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

// We just remove the form that submits the server request
const formStart = code.indexOf('{/* Submit New Request Form */}');
const formEnd = code.indexOf('</form>', formStart) + '</form>'.length;

if (formStart !== -1 && formEnd !== -1) {
  code = code.slice(0, formStart) + code.slice(formEnd);
}

// We should also remove the form variables if they are entirely unused, but let's see what tsc says.
fs.writeFileSync('src/components/PrivateServerView.tsx', code);
