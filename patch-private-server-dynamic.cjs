const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

const dynamicPriceState = `  // Address Availability state
  const [availability, setAvailability] = useState<{
    checking: boolean;
    available?: boolean;
    message?: string;
    formattedAddress?: string;
  } | null>(null);

  // Dynamic pricing
  const [localPrice, setLocalPrice] = useState('₹150');
  const [localFuturePrice, setLocalFuturePrice] = useState('₹300');
  
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') {
        setLocalPrice('₹150');
        setLocalFuturePrice('₹300');
      } else if (tz.startsWith('Europe/')) {
        setLocalPrice('€1.70');
        setLocalFuturePrice('€3.40');
      } else if (tz.startsWith('America/')) {
        setLocalPrice('$1.80');
        setLocalFuturePrice('$3.60');
      } else {
        setLocalPrice('₹150 (~$1.80 USD)');
        setLocalFuturePrice('₹300 (~$3.60 USD)');
      }
    } catch(e) {}
  }, []);`;

code = code.replace(/  \/\/ Address Availability state[\s\S]*?\} \| null>\(null\);/, dynamicPriceState);

const priceDisplay = `<p className="text-2xl font-black text-[var(--text-primary)]">
                  {localPrice}
                </p>
                <p className="text-[11px] text-red-300/90 font-medium">As we just released, prices will increase to {localFuturePrice} soon!</p>`;

code = code.replace(/<p className="text-2xl font-black text-\[var\(--text-primary\)\]">[\s\S]*?soon!<\/p>/, priceDisplay);

fs.writeFileSync('src/components/PrivateServerView.tsx', code);
