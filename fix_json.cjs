const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

function robustExtract(varName) {
  return `if (${varName}.includes('\`\`\`json')) {
        ${varName} = ${varName}.split('\`\`\`json')[1].split('\`\`\`')[0].trim();
      } else if (${varName}.includes('\`\`\`')) {
        ${varName} = ${varName}.split('\`\`\`')[1].split('\`\`\`')[0].trim();
      } else {
        const match = ${varName}.match(/\\[.*?\\]/s) || ${varName}.match(/\\{.*?\\}/s);
        if (match) {
            ${varName} = match[0];
        }
      }`;
}

code = code.replace(
  "if (aiText.includes('```json')) {\n        aiText = aiText.split('```json')[1].split('```')[0].trim();\n      } else if (aiText.includes('```')) {\n        aiText = aiText.split('```')[1].split('```')[0].trim();\n      }",
  robustExtract("aiText")
);

code = code.replace(
  "if (aiText.includes('```json')) {\n        aiText = aiText.split('```json')[1].split('```')[0].trim();\n      } else if (aiText.includes('```')) {\n        aiText = aiText.split('```')[1].split('```')[0].trim();\n      }",
  robustExtract("aiText")
);

fs.writeFileSync('server.ts', code);
