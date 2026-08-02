const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// 1. SkipBack
code = code.replace(
  /className="text-\[var\(--text-muted\)\] hover:text-\[var\(--text-primary\)\] transition disabled:opacity-20 disabled:pointer-events-none min-w-\[44px\] min-h-\[44px\] w-12 h-12 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-\[var\(--surface-elevated\)\]"/,
  'className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition disabled:opacity-20 disabled:pointer-events-none min-w-[32px] min-h-[32px] w-8 h-8 sm:min-w-[36px] sm:min-h-[36px] sm:w-10 sm:h-10 md:min-w-[44px] md:min-h-[44px] md:w-12 md:h-12 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-[var(--surface-elevated)]"'
);

// 2. Play/Pause
code = code.replace(
  /className="min-w-\[48px\] min-h-\[48px\] w-14 h-14 flex items-center justify-center rounded-full bg-\[var\(--accent\)\] text-\[var\(--text-on-accent\)\] transition active:-translate-y-0 hover:-translate-y-1 hover:shadow-lg-tone cursor-pointer shadow-sm-tone focus-ring"/,
  'className="min-w-[36px] min-h-[36px] w-10 h-10 sm:min-w-[40px] sm:min-h-[40px] sm:w-11 sm:h-11 md:min-w-[48px] md:min-h-[48px] md:w-14 md:h-14 flex items-center justify-center rounded-full bg-[var(--accent)] text-[var(--text-on-accent)] transition active:-translate-y-0 hover:-translate-y-1 hover:shadow-lg-tone cursor-pointer shadow-sm-tone focus-ring"'
);

// 3. SkipForward
code = code.replace(
  /className="text-\[var\(--text-muted\)\] hover:text-\[var\(--text-primary\)\] transition disabled:opacity-20 disabled:pointer-events-none min-w-\[44px\] min-h-\[44px\] w-12 h-12 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-\[var\(--surface-elevated\)\]"/,
  'className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition disabled:opacity-20 disabled:pointer-events-none min-w-[32px] min-h-[32px] w-8 h-8 sm:min-w-[36px] sm:min-h-[36px] sm:w-10 sm:h-10 md:min-w-[44px] md:min-h-[44px] md:w-12 md:h-12 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-[var(--surface-elevated)]"'
);

// 4. Queue (ListMusic)
code = code.replace(
  /className=\{`min-w-\[44px\] min-h-\[44px\] w-12 h-12 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \$\{isQueueVisible \? 'text-\[var\(--accent\)\] bg-\[var\(--accent\)\]\/10 border border-\[var\(--accent\)\]\/20' : 'text-\[var\(--text-muted\)\] hover:text-\[var\(--text-primary\)\] hover:bg-\[var\(--surface-elevated\)\] border border-transparent'\}`\}/,
  'className={`min-w-[32px] min-h-[32px] w-8 h-8 sm:min-w-[36px] sm:min-h-[36px] sm:w-10 sm:h-10 md:min-w-[44px] md:min-h-[44px] md:w-12 md:h-12 flex items-center justify-center rounded-xl transition shrink-0 focus-ring ${isQueueVisible ? \'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20\' : \'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent\'}`}'
);

// 5. Video button
code = code.replace(
  /className=\{`min-w-\[44px\] min-h-\[44px\] w-12 h-12 flex items-center justify-center rounded-xl transition shrink-0 focus-ring \$\{isVideoViewOpen \? 'text-\[var\(--accent\)\] bg-\[var\(--accent\)\]\/10 border border-\[var\(--accent\)\]\/20' : 'text-\[var\(--text-muted\)\] hover:text-\[var\(--text-primary\)\] hover:bg-\[var\(--surface-elevated\)\] border border-transparent'\}`\}/,
  'className={`min-w-[32px] min-h-[32px] w-8 h-8 sm:min-w-[36px] sm:min-h-[36px] sm:w-10 sm:h-10 md:min-w-[44px] md:min-h-[44px] md:w-12 md:h-12 flex items-center justify-center rounded-xl transition shrink-0 focus-ring ${isVideoViewOpen ? \'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20\' : \'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent\'}`}'
);

// 6. Options button
code = code.replace(
  /className="min-w-\[44px\] min-h-\[44px\] w-12 h-12 flex md:hidden items-center justify-center text-\[var\(--accent\)\] hover:text-\[var\(--text-primary\)\] transition rounded-xl focus-ring cursor-pointer"/,
  'className="min-w-[32px] min-h-[32px] w-8 h-8 sm:min-w-[36px] sm:min-h-[36px] sm:w-10 sm:h-10 flex md:hidden items-center justify-center text-[var(--accent)] hover:text-[var(--text-primary)] transition rounded-xl focus-ring cursor-pointer"'
);

fs.writeFileSync('src/components/Player.tsx', code);
