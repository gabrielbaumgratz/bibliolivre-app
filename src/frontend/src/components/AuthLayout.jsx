import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import MarqueeAlongSvgPath from './ui/marquee-along-svg-path';
import { GlassButton } from './glass';

function generateSpiralPath(turns = 4, centerX = 420, centerY = 280) {
  const points = [];
  const numPoints = turns * 300;
  const spacing = 18;

  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * turns * 2 * Math.PI;
    const radius = spacing * angle;
    const x = (centerX + radius * Math.cos(angle)).toFixed(1);
    const y = (centerY + radius * Math.sin(angle)).toFixed(1);
    points.push(`${i === 0 ? "M" : "L"} ${x} ${y}`);
  }

  return points.join(" ");
}

const spiralPath = generateSpiralPath(4, 420, 280);

const imgs = [
  { src: "/capalivros/domcasmurro.jpg" },
  { src: "/capalivros/memoriaspostumasbrascubas.jpg" },
  { src: "/capalivros/ocortico.jpg" },
  { src: "/capalivros/oalienista.jpg" },
  { src: "/capalivros/cartomante.jpg" },
  { src: "/capalivros/ossertoes.jpg" },
  { src: "/capalivros/policarpoquaresma.jpg" },
  { src: "/capalivros/casaramires.jpg" },
  { src: "/capalivros/osaci.jpg" },
  { src: "/capalivros/euricopresbitero.jpg" },
  { src: "/capalivros/sonetos.jpg" },
  { src: "/capalivros/alienista.jpg" },
  { src: "https://cdn.cosmos.so/cd346bce-f415-4ea7-8060-99c5f7c1741a?format=jpeg" },
];

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#f5f3e6] via-[#edf3e4] to-[#f4f7ee] text-biblio-dark font-helvetica selection:bg-biblio-lightSage selection:text-[#021402] relative overflow-hidden flex flex-col md:flex-row">
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-[720px] h-[720px] bg-gradient-to-br from-biblio-medium/35 via-biblio-sage/40 to-transparent rounded-full blur-[140px] mix-blend-multiply" />
        <div className="absolute top-[25%] left-[10%] w-[600px] h-[600px] bg-gradient-to-tr from-biblio-lightSage/50 via-biblio-sage/25 to-transparent rounded-full blur-[120px] mix-blend-multiply" />
        <div className="absolute -bottom-32 left-[30%] w-[680px] h-[680px] bg-gradient-to-tl from-biblio-medium/30 via-biblio-lightSage/45 to-transparent rounded-full blur-[150px] mix-blend-multiply" />
      </div>

      <div className="fixed inset-0 w-full h-full overflow-hidden flex items-center justify-center opacity-85 z-0 pointer-events-none">
        <MarqueeAlongSvgPath
          path={spiralPath}
          viewBox="0 0 1000 600"
          baseVelocity={0.15}
          showPath={false}
          slowdownOnHover={false}
          repeat={4}
          enableRollingZIndex={false}
          className="w-full h-full transform-3d will-change-transform"
          responsive
          cssVariableInterpolation={[
            { property: "opacity", from: 0.15, to: 0.9 },
            { property: "scale", from: 0.2, to: 1 },
          ]}
        >
          {imgs.map((img, i) => (
            <div
              key={i}
              className="w-16 h-22 sm:w-20 sm:h-28 rounded-[4px] overflow-hidden shadow-[0_16px_36px_rgba(30,35,32,0.25)] border border-biblio-sage/40 bg-white will-change-transform pointer-events-none"
            >
              <img src={img.src} alt="" className="w-full h-full object-cover" draggable={false} />
            </div>
          ))}
        </MarqueeAlongSvgPath>
      </div>

      <div className="hidden md:flex flex-1 min-w-0 flex-col justify-between gap-8 p-8 lg:p-14 relative z-10">
        <Link to="/sobre" className="relative flex items-center gap-2.5 lg:gap-3.5 group self-start">
          <span aria-hidden="true" className="absolute -inset-x-10 -inset-y-8 -z-10 bg-[#f6f5e9]/80 backdrop-blur-md [mask-image:radial-gradient(closest-side,#000_70%,transparent)] [-webkit-mask-image:radial-gradient(closest-side,#000_70%,transparent)]" />
          <img
            src="/logo.png"
            alt=""
            className="w-12 h-12 lg:w-16 lg:h-16 object-contain opacity-95 group-hover:opacity-100 transition-opacity"
          />
          <span className="font-rockwell font-bold text-3xl lg:text-5xl tracking-tight text-biblio-dark group-hover:text-biblio-medium transition-colors">
            BiblioLivre
          </span>
        </Link>

        <div className="relative space-y-6 w-fit max-w-lg my-auto">
          <div
            aria-hidden="true"
            className="absolute -inset-x-10 -inset-y-8 -z-10 bg-[#f6f5e9]/80 backdrop-blur-md [mask-image:radial-gradient(closest-side,#000_70%,transparent)] [-webkit-mask-image:radial-gradient(closest-side,#000_70%,transparent)]"
          />
          <h1 className="font-rockwell text-4xl lg:text-5xl xl:text-6xl text-biblio-dark leading-tight tracking-tight">
            Sua próxima grande leitura começa aqui
          </h1>

          <p className="text-biblio-dark text-base lg:text-lg leading-relaxed">
            Clássicos de domínio público para ler de graça, dentro do próprio site. Organize sua estante e retome cada
            livro na página em que parou.
          </p>

          <GlassButton to="/sobre" variante="primario">
            Conheça o BiblioLivre <ArrowRight className="w-4 h-4" />
          </GlassButton>
        </div>

        <div className="self-start text-xs text-biblio-medium">BiblioLivre 2026</div>
      </div>

      <div className="relative z-10 w-full md:w-[440px] lg:w-[500px] xl:w-[540px] shrink-0 min-h-screen md:ml-auto flex flex-col justify-between p-6 sm:p-12 backdrop-blur-[10px] backdrop-saturate-120 bg-[#f6f7ef]/85 md:bg-white/80 border-l-0 md:border-l border-white/60 shadow-[-16px_0_40px_rgba(30,35,32,0.04)]">
        <header className="w-full flex md:hidden items-center justify-between mb-6">
          <Link to="/sobre" className="flex items-center gap-2.5 group">
            <img
              src="/logo.png"
              alt=""
              className="w-11 h-11 object-contain opacity-95 group-hover:opacity-100 transition-opacity"
            />
            <span className="font-rockwell font-bold text-2xl tracking-tight text-biblio-dark group-hover:text-biblio-medium transition-colors">
              BiblioLivre
            </span>
          </Link>
        </header>

        <main className="w-full my-auto py-6 sm:py-8">{children}</main>

        <footer className="w-full text-center text-sm text-biblio-medium py-2 md:hidden">
          <GlassButton to="/sobre">
            Conheça o BiblioLivre <ArrowRight className="w-4 h-4" />
          </GlassButton>
        </footer>
      </div>
    </div>
  );
}
