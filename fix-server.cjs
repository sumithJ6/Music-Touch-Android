const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const updateRoute = `  app.post("/api/auth/update", express.json(), (req, res) => {
    try {
      const { username, pin, newName, newPin, oldPin, newUsername } = req.body;
      const lookupKey = (username || '').trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      if (oldPin && newPin) {
        if (oldPin !== account.pin) {
          return res.status(400).json({ error: "Old PIN is incorrect." });
        }
        if (!/^\\d{4}$/.test(newPin)) {
          return res.status(400).json({ error: "New PIN must be exactly 4 numeric digits." });
        }
        account.pin = newPin;
      }
      
      if (newName !== undefined) {
        account.fullName = newName || "Anonymous User";
      }

      let updatedUsername = account.username;
      if (newUsername !== undefined) {
        const cleanNewUsername = newUsername.trim();
        if (cleanNewUsername.length > 18 || cleanNewUsername.length < 2) {
            return res.status(400).json({ error: "New username must be between 2 and 18 characters." });
        }
        const newLookup = cleanNewUsername.toLowerCase();
        if (newLookup !== lookupKey) {
            if (dbData.userAccounts[newLookup]) {
                return res.status(400).json({ error: "Username is already taken." });
            }
            dbData.userAccounts[newLookup] = { ...account, username: cleanNewUsername };
            delete dbData.userAccounts[lookupKey];
            updatedUsername = cleanNewUsername;
        }
      }
      
      saveDatabase();
      res.json({ success: true, message: "Profile updated successfully.", userProfile: dbData.userAccounts[updatedUsername.toLowerCase()] });
    } catch (err) {
      res.status(500).json({ error: "Failed to update profile." });
    }
  });`;

let startIndex = code.indexOf('app.post("/api/auth/update"');
let endIndex = code.indexOf('app.post("/api/auth/delete"');

if(startIndex !== -1 && endIndex !== -1) {
  code = code.substring(0, startIndex) + updateRoute + '\n\n  ' + code.substring(endIndex);
  fs.writeFileSync('server.ts', code);
}
