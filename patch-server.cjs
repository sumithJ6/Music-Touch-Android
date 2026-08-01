const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const updateProfileRoute = `
  app.post("/api/auth/update", express.json(), (req, res) => {
    try {
      const { username, pin, newName, newPin, oldPin } = req.body;
      const lookupKey = (username || '').trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      if (oldPin && newPin) {
        if (oldPin !== account.pin) {
          return res.status(400).json({ error: "Old PIN is incorrect." });
        }
        if (!/^\d{4}$/.test(newPin)) {
          return res.status(400).json({ error: "New PIN must be exactly 4 numeric digits." });
        }
        account.pin = newPin;
      }
      
      if (newName !== undefined) {
        account.fullName = newName || "Anonymous User";
      }
      
      saveDatabase();
      res.json({ success: true, message: "Profile updated successfully.", userProfile: account });
    } catch (err) {
      res.status(500).json({ error: "Failed to update profile." });
    }
  });

  app.post("/api/auth/delete", express.json(), (req, res) => {
    try {
      const { username, pin } = req.body;
      const lookupKey = (username || '').trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      delete dbData.userAccounts[lookupKey];
      saveDatabase();
      res.json({ success: true, message: "Account deleted successfully." });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete account." });
    }
  });
`;

code = code.replace(/app\.post\("\/api\/auth\/login"/, updateProfileRoute + '\n  app.post("/api/auth/login"');
code = code.replace(/fullName: fullName \|\| undefined/, 'fullName: fullName || "Anonymous User"');

fs.writeFileSync('server.ts', code);
