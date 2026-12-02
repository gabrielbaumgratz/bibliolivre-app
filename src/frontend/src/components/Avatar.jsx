export default function Avatar({ usuario, className = 'w-10 h-10 text-base' }) {
  const inicial = (usuario?.nome || '?').trim().charAt(0).toUpperCase();
  if (usuario?.foto) {
    return <img src={usuario.foto} alt="" className={`rounded-full object-cover shrink-0 ${className}`} />;
  }
  return (
    <span className={`rounded-full bg-brand text-white font-semibold flex items-center justify-center shrink-0 ${className}`} aria-hidden="true">
      {inicial}
    </span>
  );
}
