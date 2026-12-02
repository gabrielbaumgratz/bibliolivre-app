export default function WaveBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none">
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        viewBox="0 0 1440 900"
      >
        <defs>
          <filter id="wave-granulation-filter" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.80" numOctaves="3" result="noise" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.28  0 0 0 0 0.15  0 0 0 0.08 0" />
          </filter>

          <filter id="wave-soft-edge" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>

          <linearGradient id="wave-grad-1" x1="0%" y1="0%" x2="100%" y2="80%">
            <stop offset="0%" stopColor="#3b7a4c" stopOpacity="0.55" />
            <stop offset="30%" stopColor="#5ea16f" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#9ad5aa" stopOpacity="0.30" />
            <stop offset="90%" stopColor="#daf2e1" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
          </linearGradient>

          <linearGradient id="wave-grad-2" x1="100%" y1="10%" x2="0%" y2="90%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.80" />
            <stop offset="25%" stopColor="#b6e6c4" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#5a9c6c" stopOpacity="0.48" />
            <stop offset="85%" stopColor="#38744a" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#255532" stopOpacity="0.60" />
          </linearGradient>

          <linearGradient id="wave-grad-3" x1="15%" y1="100%" x2="85%" y2="0%">
            <stop offset="0%" stopColor="#2e643c" stopOpacity="0.50" />
            <stop offset="35%" stopColor="#529464" stopOpacity="0.40" />
            <stop offset="70%" stopColor="#92cf9f" stopOpacity="0.30" />
            <stop offset="90%" stopColor="#cdeed6" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.75" />
          </linearGradient>
        </defs>

        <path
          d="M-50,150 C280,40 520,250 890,120 C1240,-10 1420,200 1550,120 L1550,1000 L-50,1000 Z"
          fill="url(#wave-grad-1)"
          filter="url(#wave-soft-edge)"
        />

        <path
          d="M-50,350 C320,480 620,250 980,400 C1280,510 1440,290 1550,330 L1550,1000 L-50,1000 Z"
          fill="url(#wave-grad-2)"
          filter="url(#wave-soft-edge)"
        />

        <path
          d="M-50,580 C320,700 660,490 1020,640 C1340,760 1460,520 1550,560 L1550,1000 L-50,1000 Z"
          fill="url(#wave-grad-3)"
          filter="url(#wave-soft-edge)"
        />

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="#122b14"
          filter="url(#wave-granulation-filter)"
          opacity="0.08"
          style={{ mixBlendMode: 'multiply' }}
        />
      </svg>
    </div>
  );
}
