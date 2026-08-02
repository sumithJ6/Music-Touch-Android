const fs = require('fs');
let code = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');

const bannerCode = `        {/* Private Server Pricing Banner */}
        <div className="mb-6 bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-2xl relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-500/20 blur-[50px] rounded-full pointer-events-none" />
          
          <h4 className="text-base font-black text-indigo-300 mb-2 flex items-center gap-2 relative z-10">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            Get Your Fully Custom Private Server
          </h4>
          <p className="text-xs text-indigo-200/90 leading-relaxed mb-4 relative z-10 text-balance max-w-xl">
            Want your own dedicated instance? We offer fully customized private deployment servers where you can choose your own <strong>theme</strong>, <strong>app name</strong>, and <strong>server location</strong> for maximum speed.
          </p>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between bg-[var(--surface-base)]/60 p-4 rounded-xl border border-indigo-500/20 relative z-10">
             <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
                  <CheckCircle2 className="w-3 h-3" /> Early Bird Pricing
                </span>
                <p className="text-2xl font-black text-[var(--text-primary)]">
                  ₹150 <span className="text-sm font-normal text-[var(--text-muted)] tracking-normal">(approx. $1.80 USD)</span>
                </p>
                <p className="text-[11px] text-red-300/90 font-medium">As we just released, prices will increase to ₹300 soon!</p>
             </div>
             
             <a 
               href="mailto:shadowfighter6480@gmail.com?subject=Private Server Request" 
               className="px-5 py-3.5 bg-indigo-500 hover:bg-indigo-600 active:scale-95 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
             >
               <Send className="w-4 h-4" />
               Contact shadowfighter6480@gmail.com
             </a>
          </div>
        </div>

        {/* Submit New Request Form */}`;

const targetStr = '{/* Submit New Request Form */}';
if (code.includes(targetStr) && !code.includes('Private Server Pricing Banner')) {
  code = code.replace(targetStr, bannerCode);
  fs.writeFileSync('src/components/PrivateServerView.tsx', code);
}
