const CORES_LIVROS = ['#b5533c', '#2f5d4a', '#d9a441', '#3b5a7a', '#7a3b4e', '#e8e0cc', '#5f7f5a', '#a86f3a', '#46627d', '#c9785a'];

const sorteio = (semente) => () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function Livros({ x0, x1, base, semente }) {
  const rnd = sorteio(semente);
  const itens = [];
  let x = x0;
  while (x < x1 - 24) {
    const w = 14 + rnd() * 18;
    const h = 62 + rnd() * 54;
    const cor = CORES_LIVROS[Math.floor(rnd() * CORES_LIVROS.length)];
    const inclinado = rnd() < 0.09 && x < x1 - 100;
    itens.push(
      <g key={x} transform={inclinado ? `rotate(${6 + rnd() * 6} ${x + w} ${base})` : undefined}>
        <rect x={x} y={base - h} width={w} height={h} rx="2" fill={cor} />
        <rect x={x} y={base - h} width="3" height={h} fill="rgba(0,0,0,0.14)" />
        <rect x={x + 3} y={base - h + 10} width={w - 6} height="3" fill="rgba(255,255,255,0.55)" />
        <rect x={x + 3} y={base - h + 18} width={w - 6} height="2" fill="rgba(255,255,255,0.35)" />
        <rect x={x + 3} y={base - 18} width={w - 6} height="2" fill="rgba(255,255,255,0.3)" />
      </g>
    );
    x += w + 1.5;
  }
  return <>{itens}</>;
}

function Tabua({ x0, x1, y }) {
  return (
    <g>
      <rect x={x0 - 14} y={y + 14} width={x1 - x0 + 28} height="16" fill="rgba(0,0,0,0.22)" filter="url(#hero-desfoque)" />
      <rect x={x0 - 14} y={y} width={x1 - x0 + 28} height="14" rx="2" fill="url(#hero-madeira)" />
      <rect x={x0 - 14} y={y} width={x1 - x0 + 28} height="2" fill="rgba(255,240,215,0.7)" />
    </g>
  );
}

function Folha({ x, y, giro, escala, cor = 'url(#hero-folha)' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>
      <path d="M0 0 C 18 -52 86 -64 138 0 C 86 64 18 52 0 0 Z" fill={cor} />
      <path d="M4 0 L128 0" stroke="rgba(255,255,255,0.4)" strokeWidth="2.2" />
      <path d="M40 0 L70 -22 M40 0 L70 22 M78 0 L104 -16 M78 0 L104 16" stroke="rgba(255,255,255,0.28)" strokeWidth="1.6" fill="none" />
    </g>
  );
}

function Trepadeira({ x, comprimento, semente }) {
  const rnd = sorteio(semente);
  const folhas = [];
  for (let y = 24; y < comprimento; y += 22) {
    const lado = folhas.length % 2 ? 1 : -1;
    folhas.push(<Folha key={y} x={x + Math.sin(y / 38) * 8} y={y} giro={lado * (40 + rnd() * 30) + 90} escala={0.2 + rnd() * 0.12} cor="url(#hero-folha-escura)" />);
  }
  return (
    <g>
      <path d={`M${x} -10 C ${x + 14} ${comprimento * 0.3} ${x - 14} ${comprimento * 0.6} ${x + 4} ${comprimento}`} stroke="#356a47" strokeWidth="2.4" fill="none" />
      {folhas}
    </g>
  );
}

export default function HeroBiblioteca() {
  return (
    <svg viewBox="0 0 1600 420" preserveAspectRatio="xMaxYMin slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="hero-parede" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3f0df" />
          <stop offset="1" stopColor="#cfe3cb" />
        </linearGradient>
        <radialGradient id="hero-luz" cx="0.78" cy="0.05" r="0.6">
          <stop offset="0" stopColor="#fff4d6" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff4d6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-estante" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#35503f" />
          <stop offset="1" stopColor="#274034" />
        </linearGradient>
        <linearGradient id="hero-madeira" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9975f" />
          <stop offset="1" stopColor="#8a5a36" />
        </linearGradient>
        <linearGradient id="hero-folha" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#58a46a" />
          <stop offset="1" stopColor="#2d6b46" />
        </linearGradient>
        <linearGradient id="hero-folha-escura" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f8658" />
          <stop offset="1" stopColor="#235a3b" />
        </linearGradient>
        <linearGradient id="hero-neblina" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#dcebd8" stopOpacity="1" />
          <stop offset="0.45" stopColor="#dcebd8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#dcebd8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hero-raio" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id="hero-desfoque" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="hero-desfoque-leve" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>

      <rect width="1600" height="420" fill="url(#hero-parede)" />
      <rect width="1600" height="420" fill="url(#hero-luz)" />

      <g filter="url(#hero-desfoque)">
        <polygon points="1180,0 1300,0 1020,420 840,420" fill="url(#hero-raio)" />
        <polygon points="1360,0 1440,0 1250,420 1130,420" fill="url(#hero-raio)" />
      </g>

      <rect x="1020" y="34" width="580" height="440" rx="10" fill="url(#hero-estante)" />
      <rect x="1020" y="34" width="580" height="30" rx="10" fill="rgba(0,0,0,0.25)" filter="url(#hero-desfoque)" />

      <Livros x0={1048} x1={1330} base={190} semente={7} />
      <Livros x0={1048} x1={1330} base={330} semente={23} />
      <Livros x0={1380} x1={1580} base={190} semente={41} />
      <Livros x0={1048} x1={1330} base={470} semente={59} />
      <Tabua x0={1034} x1={1586} y={190} />
      <Tabua x0={1034} x1={1586} y={330} />

      <g transform="translate(1346 0)">
        <rect x="0" y="152" width="34" height="38" rx="5" fill="#f6f1e7" />
        <rect x="0" y="152" width="34" height="6" rx="3" fill="#e2dccd" />
        <ellipse cx="17" cy="153" rx="15" ry="3.4" fill="#6b4630" />
        <path d="M34 160 C 48 160 48 180 34 180" stroke="#f6f1e7" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M12 140 C 8 130 18 126 13 116 M22 142 C 18 132 28 126 24 118" stroke="rgba(255,255,255,0.7)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>

      <g transform="translate(1372 330)">
        <path d="M0 0 L88 0 L78 -62 L10 -62 Z" fill="#c8704b" />
        <rect x="-4" y="-66" width="96" height="10" rx="4" fill="#d98560" />
        <Folha x={44} y={-66} giro={-100} escala={0.62} />
        <Folha x={44} y={-66} giro={-70} escala={0.74} />
        <Folha x={44} y={-66} giro={-130} escala={0.58} />
        <Folha x={44} y={-66} giro={-45} escala={0.6} />
        <Folha x={44} y={-66} giro={-155} escala={0.5} />
      </g>

      <rect x="960" y="0" width="210" height="420" fill="url(#hero-neblina)" />

      <g filter="url(#hero-desfoque-leve)">
        <Trepadeira x={1040} comprimento={250} semente={3} />
        <Trepadeira x={1120} comprimento={170} semente={9} />
        <Trepadeira x={1520} comprimento={200} semente={17} />
      </g>

      <Folha x={1610} y={-18} giro={150} escala={2.1} cor="url(#hero-folha-escura)" />
      <Folha x={1610} y={-18} giro={122} escala={1.7} />
      <Folha x={1610} y={-18} giro={176} escala={1.5} cor="url(#hero-folha-escura)" />
      <Folha x={1440} y={-30} giro={112} escala={1.2} />
    </svg>
  );
}
