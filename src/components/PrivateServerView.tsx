import React, { useState } from 'react';
import { Server, Check, Clock } from 'lucide-react';

export function PrivateServerView() {
  const [requested, setRequested] = useState(() => localStorage.getItem('privateServerRequested') === 'true');

  const handleRequest = () => {
    localStorage.setItem('privateServerRequested', 'true');
    setRequested(true);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
          <Server className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Private Server Request</h2>
          <p className="text-sm text-zinc-400">Get your own dedicated Music Touch instance</p>
        </div>
      </div>

      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-2">Why a Private Server?</h3>
        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
          Requesting a free private server ensures that your listening history, data, and traffic are completely isolated. You get a unique DNS address dedicated only to you, providing maximum privacy and zero rate-limiting.
        </p>

        {requested ? (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mb-2">
              <Check className="w-6 h-6 text-emerald-400" />
            </div>
            <h4 className="text-emerald-100 font-bold">Request Submitted Successfully</h4>
            <p className="text-emerald-400/80 text-sm flex items-center justify-center gap-2">
              <Clock className="w-4 h-4" />
              It may take 2 to 3 working days for our team to issue your server and DNS address. We will notify you here once it is ready.
            </p>
          </div>
        ) : (
          <button 
            onClick={handleRequest}
            className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
          >
            <Server className="w-4 h-4" />
            Request Free Private Server
          </button>
        )}
      </div>
    </div>
  );
}
