const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const syncCode = `
const activeSyncs = new Map();

app.post("/api/sync/create", express.json({limit: '10mb'}), (req, res) => {
  const data = req.body.data;
  if (!data) return res.status(400).json({ error: "No data provided" });
  let pin = "";
  for (let i = 0; i < 4; i++) {
    pin += Math.floor(Math.random() * 10).toString();
  }
  activeSyncs.set(pin, data);
  setTimeout(() => {
    activeSyncs.delete(pin);
  }, 5 * 60 * 1000); // 5 minute expiry
  res.json({ pin });
});

app.post("/api/sync/fetch", express.json(), (req, res) => {
  const pin = req.body.pin;
  if (!pin) return res.status(400).json({ error: "No PIN provided" });
  const data = activeSyncs.get(pin);
  if (!data) {
    return res.status(404).json({ error: "Sync session not found or expired" });
  }
  // Optional: delete after fetching once
  // activeSyncs.delete(pin);
  res.json({ data });
});
`;

code = code.replace(/app\.listen\(PORT/, syncCode + '\\n  app.listen(PORT');
fs.writeFileSync('server.ts', code);
console.log("Sync API patched");
