const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

content = content.replace("  isLiked?: boolean;\n}", "  isLiked?: boolean;\n  onDurationUpdate?: (duration: number) => void;\n}");
content = content.replace("  isLiked\n}: PlayerProps) {", "  isLiked,\n  onDurationUpdate\n}: PlayerProps) {");
// Also to be safe with carriage returns
content = content.replace("  isLiked?: boolean;\r\n}", "  isLiked?: boolean;\r\n  onDurationUpdate?: (duration: number) => void;\r\n}");
content = content.replace("  isLiked\r\n}: PlayerProps) {", "  isLiked,\r\n  onDurationUpdate\r\n}: PlayerProps) {");

fs.writeFileSync('src/components/Player.tsx', content);
