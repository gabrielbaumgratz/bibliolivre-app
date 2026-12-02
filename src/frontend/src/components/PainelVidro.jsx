import LenteVidro from './LenteVidro';

export default function PainelVidro({ className = '', children }) {
  return (
    <LenteVidro
      as="section"
      raio={16}
      borda={26}
      forca={22}
      dispersao={0.3}
      className={`mt-4 bg-white/35 ring-1 ring-white/60 shadow-[0_16px_40px_-18px_rgba(20,45,35,0.4)] px-4 py-2.5 ${className}`}
    >
      {children}
    </LenteVidro>
  );
}
