const fs = require('fs');
let code = fs.readFileSync('src/components/AdminView.tsx', 'utf-8');

const changePinFunction = `
  const handleChangeUserPin = async (username: string) => {
    const newPin = prompt("Enter new 4-digit PIN for @" + username + ":");
    if (!newPin) return;
    if (!/^\d{4}$/.test(newPin)) {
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
        handleRefreshLogs(); // Refreshes accounts too
      } else {
        showToast(data.error || 'Failed to update PIN');
      }
    } catch (e) {
      showToast("Network error updating PIN");
    }
  };
`;

code = code.replace(/const handleClearLogs =/, changePinFunction + '\n  const handleClearLogs =');

const editPinButton = `
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-2 py-0.5 rounded-full border border-[var(--accent)]/20">
                      Global User
                    </span>
                    <button onClick={() => handleChangeUserPin(acc.username)} className="text-[9px] px-2 py-0.5 rounded-full border border-[var(--border-str)] bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] transition cursor-pointer">
                      Change PIN
                    </button>
                  </div>
`;

code = code.replace(/<div className="flex items-center justify-between mt-1">[\s\S]*?Global User[\s\S]*?<\/span>/, editPinButton);

fs.writeFileSync('src/components/AdminView.tsx', code);
