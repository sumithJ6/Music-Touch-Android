const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

// The lines 187 to 227 is handleSubmitServerRequest
code = code.replace(/const handleSubmitServerRequest = async \([^]*?setSubmittingReq\(false\);\n    }\n  };\n/g, '');

// The lines 159 to 186 is the useEffect for check-address-availability
code = code.replace(/\/\/ Check name preference availability in real-time\n  useEffect\(\(\) => \{[^]*?\}, \[cleanSlug, userProfile\?\.username\]\);\n/g, '');

// Variables:
// const [namePref, setNamePref] = useState('');
// const [reqNotesInput, setReqNotesInput] = useState('');
// const [submittingReq, setSubmittingReq] = useState(false);
code = code.replace(/const \[namePref, setNamePref\] = useState\(''\);\n/g, '');
code = code.replace(/const \[reqNotesInput, setReqNotesInput\] = useState\(''\);\n/g, '');
code = code.replace(/const \[submittingReq, setSubmittingReq\] = useState\(false\);\n/g, '');

// const [availability, setAvailability] = useState<{
//   available: boolean;
//   message: string;
//   checking: boolean;
// } | null>(null);
code = code.replace(/const \[availability, setAvailability\] = useState<\{[^]*?\} \| null>\(null\);\n/g, '');

// const cleanSlug = namePref
//   .toLowerCase()
//   .replace(/[^a-z0-9-]/g, '-')
//   .replace(/-+/g, '-')
//   .replace(/^-|-$/g, '')
//   .trim();
code = code.replace(/const cleanSlug = namePref[^]*?\.trim\(\);\n/g, '');

// const liveFormattedAddress = cleanSlug \? `musictouch\.\$\{cleanSlug\}\.onrender\.com` : 'musictouch\.<yourname>\.onrender\.com';
code = code.replace(/const liveFormattedAddress = cleanSlug \? `musictouch\.\$\{cleanSlug\}\.onrender\.com` : 'musictouch\.<yourname>\.onrender\.com';\n/g, '');

fs.writeFileSync('src/components/PrivateServerView.tsx', code);
