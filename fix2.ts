import fs from 'fs';
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

const regex1 = /isLiked\?: boolean;[\r\n]+\}/;
if (regex1.test(content)) {
  content = content.replace(regex1, 'isLiked?: boolean;\n  onDurationUpdate?: (duration: number) => void;\n}');
} else {
  console.log('REGEX 1 FAILED');
}

const regex2 = /isLiked[\r\n]+\}: PlayerProps\) \{/;
if (regex2.test(content)) {
  content = content.replace(regex2, 'isLiked,\n  onDurationUpdate\n}: PlayerProps) {');
} else {
  console.log('REGEX 2 FAILED');
}

fs.writeFileSync('src/components/Player.tsx', content);
