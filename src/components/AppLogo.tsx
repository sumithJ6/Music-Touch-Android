import React from 'react';

interface AppLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
}

export function AppLogo({ className = '', size = 'md', animate = true }: AppLogoProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-12 h-12 rounded-xl',
    lg: 'w-20 h-20 rounded-2xl',
    xl: 'w-32 h-32 rounded-[28px]',
  };

  const svgSizes = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-20 h-20',
  };

  return (
    <div className={`relative flex items-center justify-center shrink-0 border border-zinc-900/60 bg-zinc-950/60 shadow-lg-tone overflow-hidden group ${sizeClasses[size]} ${className}`}>
      {/* Soft colorized ambient grid backplate - Terracotta/Bronze hue to match the theme */}
      <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[oklch(0.7_0.15_40)]/15 via-zinc-950/20 to-transparent pointer-events-none" />
      
      {/* Outer spinning border highlight ring when animating */}
      {animate && (
        <span className="absolute inset-[-50%] bg-[conic-gradient(from_0deg,_#ea580c,_#f43f5e,_transparent,_#ca5a42)] opacity-20 blur-sm rounded-full animate-[spin_6s_linear_infinite]" />
      )}

      {/* Internal artwork block */}
      <div className="absolute inset-[1px] bg-[#121214] rounded-[inherit] z-10 flex items-center justify-center select-none overflow-hidden">
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${svgSizes[size]} text-white`}
        >
          {/* Graphic Equalizer Touch Pattern */}
          <rect x="22" y="38" width="8" height="24" rx="4" fill="url(#logo-gradient)" className={animate ? "animate-[bounce_1.4s_infinite_ease-in-out]" : ""} style={{ animationDelay: '0.1s', transformOrigin: 'center' }} />
          <rect x="36" y="24" width="8" height="52" rx="4" fill="url(#logo-gradient)" className={animate ? "animate-[bounce_1s_infinite_ease-in-out]" : ""} style={{ animationDelay: '0.3s', transformOrigin: 'center' }} />
          <rect x="50" y="16" width="8" height="68" rx="4" fill="url(#logo-gradient)" className={animate ? "animate-[bounce_1.6s_infinite_ease-in-out]" : ""} style={{ animationDelay: '0s', transformOrigin: 'center' }} />
          <rect x="64" y="30" width="8" height="40" rx="4" fill="url(#logo-gradient)" className={animate ? "animate-[bounce_1.2s_infinite_ease-in-out]" : ""} style={{ animationDelay: '0.2s', transformOrigin: 'center' }} />
          <rect x="78" y="44" width="8" height="12" rx="4" fill="url(#logo-gradient)" className={animate ? "animate-[bounce_1.5s_infinite_ease-in-out]" : ""} style={{ animationDelay: '0.4s', transformOrigin: 'center' }} />
          
          {/* Orbital rings */}
          <circle cx="50" cy="50" r="43" stroke="url(#orbit-gradient)" strokeWidth="4.5" strokeLinecap="round" className={animate ? "animate-[spin_20s_linear_infinite]" : ""} strokeDasharray="30 40 20 50" />
          
          <defs>
            <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ca5a42" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
            <linearGradient id="orbit-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ca5a42" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#fca5a5" />
              <stop offset="100%" stopColor="#fdba74" stopOpacity="0.4" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}
