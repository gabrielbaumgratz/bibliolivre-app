import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { animate, motion, useMotionValue } from 'motion/react';
import { Liquid } from 'liquid-gooey';
import { Link } from 'react-router-dom';

const MOLA = { type: 'spring', stiffness: 420, damping: 34 };
const FOSCO = 'backdrop-blur-md ring-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_4px_14px_-8px_rgba(20,45,35,0.3)]';

export function GlassTabs({ opcoes, valor, onChange }) {
  const trilho = useRef(null);
  const [largura, setLargura] = useState(0);
  const x = useMotionValue(0);
  const n = opcoes.length;
  const indice = Math.max(0, opcoes.findIndex((o) => o.id === valor));
  const folga = 4;
  const larguraTab = largura ? (largura - folga * 2) / n : 0;

  useEffect(() => {
    const el = trilho.current;
    const ro = new ResizeObserver(() => setLargura(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!larguraTab) return;
    const anim = animate(x, indice * larguraTab, MOLA);
    return () => anim.stop();
  }, [indice, larguraTab, x]);

  const soltar = () => {
    const i = Math.min(n - 1, Math.max(0, Math.round(x.get() / larguraTab)));
    if (i !== indice) onChange(opcoes[i].id);
    else animate(x, indice * larguraTab, MOLA);
  };

  return (
    <div className="flex items-center max-w-full overflow-x-auto py-3 px-2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
      <div
        ref={trilho}
        className={`relative inline-grid grid-flow-col auto-cols-fr items-center p-1 rounded-xl bg-white/40 ring-white/70 select-none ${FOSCO}`}
      >
        {opcoes.map((o) => {
          const ativo = o.id === valor;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o.id)}
              className={`relative z-20 flex items-center justify-center gap-2 px-4 h-10 text-xs font-semibold tracking-wide cursor-pointer transition-colors ${
                ativo ? 'pointer-events-none text-[#021402] font-bold' : 'text-biblio-medium/80 hover:text-biblio-dark'
              }`}
            >
              <span className="whitespace-nowrap">{o.label}</span>
              {o.count !== undefined && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${ativo ? 'bg-black/10' : 'bg-black/5 text-biblio-medium'}`}>
                  {o.count}
                </span>
              )}
            </button>
          );
        })}

        {larguraTab > 0 && (
          <motion.div
            drag="x"
            dragMomentum={false}
            dragElastic={0.12}
            dragConstraints={{ left: 0, right: (n - 1) * larguraTab }}
            whileTap={{ scale: 1.03 }}
            onDragEnd={soltar}
            style={{ x, width: larguraTab, left: folga }}
            className="absolute inset-y-1 z-10 touch-none cursor-grab active:cursor-grabbing rounded-lg bg-white/90 ring-1 ring-white shadow-[0_2px_6px_-1px_rgba(20,45,35,0.25)]"
          />
        )}
      </div>
    </div>
  );
}

export function GlassSearch({ valor, onChange, onSubmit, placeholder = 'Buscar...', larguraAberta = 300, fixa = false }) {
  const inputRef = useRef(null);
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const aberta = fixa || hover || foco || valor.length > 0;

  return (
    <motion.form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      animate={{ width: aberta ? larguraAberta : 44 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26, mass: 0.6 }}
      style={{ maxWidth: '100%' }}
      className={`flex items-center h-11 rounded-xl bg-white/45 hover:bg-white/55 focus-within:bg-white/65 ring-white/70 overflow-hidden select-none ${FOSCO}`}
    >
      <button
        type="button"
        onClick={() => inputRef.current?.focus()}
        className="w-11 h-11 flex items-center justify-center shrink-0 cursor-pointer"
        aria-label="Buscar"
      >
        <Search className="w-4 h-4 text-[#021402]" />
      </button>
      <input
        ref={inputRef}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFoco(true)}
        onBlur={() => setFoco(false)}
        placeholder={placeholder}
        className="w-full pr-3 bg-transparent text-sm text-[#021402] font-medium placeholder:text-[#253524]/60 outline-none"
      />
      {valor && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          className="pr-3 text-xs font-bold text-biblio-medium hover:text-[#021402] cursor-pointer"
          aria-label="Limpar busca"
        >
          ✕
        </button>
      )}
    </motion.form>
  );
}

const VARIANTES = {
  primario: 'bg-brand/90 text-white ring-white/30 hover:bg-brand',
  neutro: 'bg-white/45 text-[#021402] ring-white/70 hover:bg-white/60',
  perigo: 'bg-red-500/10 text-[#781d1d] ring-red-200/60 hover:bg-red-500/15',
  tema: 'bg-[rgba(127,127,127,0.14)] text-inherit ring-[rgba(127,127,127,0.3)] hover:bg-[rgba(127,127,127,0.26)]',
};

export function GlassButton({ variante = 'neutro', href, to, disabled = false, className = '', children, ...props }) {
  const estilo = `inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold select-none cursor-pointer transition-colors ${FOSCO} ${VARIANTES[variante]} ${
    disabled ? 'opacity-50 pointer-events-none' : ''
  } ${className}`;

  if (to) {
    return (
      <Link to={to} className={estilo} {...props}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={estilo} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" disabled={disabled} className={estilo} {...props}>
      {children}
    </button>
  );
}

export function SugestaoBusca({ sugestao, onAceitar, onForcarExata }) {
  if (!sugestao) return null;
  return (
    <div className="mt-3 overflow-visible">
      <Liquid blur={6} contrast={18} fill="rgba(255,255,255,0.65)" shadow="0 4px 16px rgba(40,55,38,0.06)" className="relative inline-flex flex-col">
        <Liquid.Item x={0} y={0}>
          <div className="w-8 h-2 rounded-full" />
        </Liquid.Item>
        <Liquid.Item x={0} y={16} transition="bouncy" effect="morph">
          <div className="py-1.5 px-4 rounded-[14px] bg-white/50 border border-white/80 backdrop-blur-[10px] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#021402]">
            <span>
              Exibindo resultados para{' '}
              <button type="button" onClick={onAceitar} className="font-bold underline cursor-pointer">
                {sugestao.termoCorrigido}
              </button>
            </span>
            <span className="text-biblio-medium/80">
              Pesquisar por{' '}
              <button type="button" onClick={onForcarExata} className="underline cursor-pointer">
                {sugestao.termoBuscado}
              </button>
            </span>
          </div>
        </Liquid.Item>
      </Liquid>
    </div>
  );
}
