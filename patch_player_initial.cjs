const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(/  queue = \[\]\n\}: PlayerProps\) \{/, "  queue = [],\n  initialPosition\n}: PlayerProps) {");
code = code.replace(/const \[played, setPlayed\] = useState\(0\)\;/, "const [played, setPlayed] = useState(initialPosition || 0);");
code = code.replace(/const \[seekTo, setSeekTo\] = useState\<number \| undefined\>\(undefined\)\;/, "const [seekTo, setSeekTo] = useState<number | undefined>(initialPosition);\n\n  useEffect(() => {\n    if (initialPosition) {\n      setSeekTo(initialPosition);\n      setTimeout(() => setSeekTo(undefined), 500);\n    }\n  }, [initialPosition]);");

// Wait, the played should be reset when the track changes?
// "useEffect(() => {\n    setPlayed(0);\n    setLyrics('');"
// Let's check where it resets played
code = code.replace(/useEffect\(\(\) \=\> \{\n    setPlayed\(0\);\n    setLyrics\(''\);/, "useEffect(() => {\n    // Don't reset played immediately if we have initialPosition, but we actually do want to reset it on track change, EXCEPT the very first time.\n    // Wait, initialPosition is passed down, it changes only when App gives it. But if track changes, we want to start from 0. Let's let App handle this by changing initialPosition or by Player reacting to currentTrack change.\n    // Better: let's not replace this indiscriminately.\n");

fs.writeFileSync('patch_player_initial_check.js', code);
