const fs = require('fs');
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

content = content.replace("let color1 = 'rgba(59, 130, 246, 0.4)'; // blue-500", "let color1 = 'rgba(37, 99, 235, 0.8)'; // blue-600");
content = content.replace("let color2 = 'rgba(147, 197, 253, 0.15)'; // blue-300", "let color2 = 'rgba(59, 130, 246, 0.4)'; // blue-500");

content = content.replace("color1 = 'rgba(236, 72, 153, 0.45)'; // pink-500", "color1 = 'rgba(219, 39, 119, 0.8)'; // pink-600");
content = content.replace("color2 = 'rgba(139, 92, 246, 0.15)'; // violet-500", "color2 = 'rgba(124, 58, 237, 0.4)'; // violet-600");

content = content.replace("color1 = 'rgba(249, 115, 22, 0.45)'; // orange-500", "color1 = 'rgba(234, 88, 12, 0.8)'; // orange-600");
content = content.replace("color2 = 'rgba(234, 179, 8, 0.15)'; // yellow-500", "color2 = 'rgba(202, 138, 4, 0.4)'; // yellow-600");

content = content.replace("color1 = 'rgba(16, 185, 129, 0.45)'; // emerald-500", "color1 = 'rgba(5, 150, 105, 0.8)'; // emerald-600");
content = content.replace("color2 = 'rgba(52, 211, 153, 0.15)'; // emerald-400", "color2 = 'rgba(16, 185, 129, 0.4)'; // emerald-500");

content = content.replace("color1 = 'rgba(14, 165, 233, 0.45)'; // sky-500", "color1 = 'rgba(2, 132, 199, 0.8)'; // sky-600");
content = content.replace("color2 = 'rgba(56, 189, 248, 0.15)'; // sky-400", "color2 = 'rgba(14, 165, 233, 0.4)'; // sky-500");

// Also remove mix-blend-screen entirely if not already
content = content.replace('mix-blend-screen', '');

fs.writeFileSync('src/components/Player.tsx', content);
