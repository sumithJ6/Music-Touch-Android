const fs = require('fs');
let css = fs.readFileSync('src/index.css', 'utf8');
css += `
/* Progress Slider */
.progress-slider {
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
}
.progress-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 0;
  height: 0;
}
.progress-slider::-moz-range-thumb {
  width: 0;
  height: 0;
  border: 0;
}
.progress-slider::-webkit-slider-runnable-track {
  -webkit-appearance: none;
  appearance: none;
}
`;
fs.writeFileSync('src/index.css', css);
