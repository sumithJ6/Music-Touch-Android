const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// 1. Add initialPosition to destructured props
code = code.replace(/  queue = \[\]\n\}\: PlayerProps\) \{/, "  queue = [],\n  initialPosition\n}: PlayerProps) {");

// 2. Change played initialization
code = code.replace(/const \[played\, setPlayed\] \= useState\(0\)\;/, "const [played, setPlayed] = useState(initialPosition || 0);\n  const isFirstMount = useRef(true);");

// 3. Fix seekTo to use initialPosition initially
code = code.replace(/const \[seekTo\, setSeekTo\] \= useState\<number \| undefined\>\(undefined\)\;/, "const [seekTo, setSeekTo] = useState<number | undefined>(initialPosition);");

// 4. Update the useEffect that resets played to 0 on currentTrack change
const useEffectTrackChange = `  useEffect(() => {
    setPlayed(0);
    setLyrics('');`;

const newUseEffectTrackChange = `  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (initialPosition) {
         setPlayed(initialPosition);
         setSeekTo(initialPosition);
      }
    } else {
      setPlayed(0);
      setSeekTo(0);
    }
    setLyrics('');`;

code = code.replace(useEffectTrackChange, newUseEffectTrackChange);

// 5. Add useEffect to call onPositionChange when played changes
const useMemoLyrics = `  const parsedLyrics = useMemo(() => {`;
const newPlayedEffect = `  useEffect(() => {
    onPositionChange(played);
  }, [played, onPositionChange]);

  const parsedLyrics = useMemo(() => {`;
code = code.replace(useMemoLyrics, newPlayedEffect);

fs.writeFileSync('src/components/Player.tsx', code);
