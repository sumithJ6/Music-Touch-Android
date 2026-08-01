const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const adminUpdatePinRoute = `
  app.post("/api/admin/update-pin", express.json(), (req, res) => {
    try {
      const { adminPin, targetUsername, newPin } = req.body;
      if (adminPin !== dbData.adminPin) {
        return res.status(401).json({ error: "Unauthorized admin access." });
      }
      const lookupKey = (targetUsername || '').trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account) {
        return res.status(404).json({ error: "Account not found." });
      }
      if (!/^\d{4}$/.test(newPin)) {
        return res.status(400).json({ error: "New PIN must be exactly 4 numeric digits." });
      }
      account.pin = newPin;
      saveDatabase();
      res.json({ success: true, message: "PIN updated successfully for @" + targetUsername });
    } catch (err) {
      res.status(500).json({ error: "Failed to update PIN." });
    }
  });
`;

code = code.replace(/app\.post\("\/api\/admin\/auth"/, adminUpdatePinRoute + '\n  app.post("/api/admin/auth"');

fs.writeFileSync('server.ts', code);
