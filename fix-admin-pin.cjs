const fs = require('fs');
let code = fs.readFileSync('src/components/AdminView.tsx', 'utf-8');

const changePinFunction = `
  const handleChangeUserPin = async (username: string) => {
    const newPin = prompt("Enter new 4-digit PIN for @" + username + ":");
    if (!newPin) return;
    if (!/^\\d{4}$/.test(newPin)) {
      showToast("Invalid PIN. Must be exactly 4 digits.");
      return;
    }
    
    try {
      const res = await fetch('/api/admin/update-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPin: authPin, targetUsername: username, newPin })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        // We need to refresh the data after changing pin
        // Let's just fetch everything again by re-authenticating
        handlePinSubmit();
      } else {
        showToast(data.error || 'Failed to update PIN');
      }
    } catch (e) {
      showToast("Network error updating PIN");
    }
  };
`;

code = code.replace(/const handlePinSubmit =/, changePinFunction + '\n  const handlePinSubmit =');

fs.writeFileSync('src/components/AdminView.tsx', code);
