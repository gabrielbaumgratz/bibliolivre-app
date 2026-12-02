import { useEffect, useId, useMemo, useRef, useState } from 'react';

const chromium = typeof navigator !== 'undefined' && !!navigator.userAgentData?.brands?.some((b) => /chromium/i.test(b.brand));
const cache = new Map();

function gerar({ w, h, raio, borda, forca }) {
  const chave = [w, h, raio, borda, forca].join('|');
  if (cache.has(chave)) return cache.get(chave);

  const mapa = document.createElement('canvas');
  const brilho = document.createElement('canvas');
  mapa.width = brilho.width = w;
  mapa.height = brilho.height = h;
  const mapaImg = mapa.getContext('2d').createImageData(w, h);
  const brilhoImg = brilho.getContext('2d').createImageData(w, h);

  const meioW = w / 2 - raio;
  const meioH = h / 2 - raio;
  const luz = [-0.62, -0.78];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - meioW;
      const qy = Math.abs(py) - meioH;
      const fora = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const dentro = raio - (fora + Math.min(Math.max(qx, qy), 0));

      let nx;
      let ny;
      if (qx > 0 && qy > 0) {
        nx = (Math.sign(px) * qx) / fora;
        ny = (Math.sign(py) * qy) / fora;
      } else if (qx > qy) {
        nx = Math.sign(px);
        ny = 0;
      } else {
        nx = 0;
        ny = Math.sign(py);
      }

      const curva = Math.pow(Math.max(0, 1 - dentro / borda), 2.4);
      mapaImg.data[i] = Math.max(0, Math.min(255, 127.5 - nx * curva * 127.5));
      mapaImg.data[i + 1] = Math.max(0, Math.min(255, 127.5 - ny * curva * 127.5));
      mapaImg.data[i + 2] = 128;
      mapaImg.data[i + 3] = 255;

      const luzDireta = nx * luz[0] + ny * luz[1];
      const aro = dentro < 3 ? Math.pow(1 - dentro / 3, 1.2) : 0;
      const reflexo = aro * (Math.pow(Math.max(luzDireta, 0), 1.4) + Math.pow(Math.max(-luzDireta, 0), 2) * 0.6);
      brilhoImg.data[i] = brilhoImg.data[i + 1] = brilhoImg.data[i + 2] = 255;
      brilhoImg.data[i + 3] = Math.min(1, reflexo) * 255;
    }
  }

  mapa.getContext('2d').putImageData(mapaImg, 0, 0);
  brilho.getContext('2d').putImageData(brilhoImg, 0, 0);
  const resultado = { mapa: mapa.toDataURL(), brilho: brilho.toDataURL() };
  cache.set(chave, resultado);
  return resultado;
}

export default function LenteVidro({ as: Tag = 'div', raio = 16, borda = 24, forca = 20, dispersao = 0.3, className = '', style, children, ...props }) {
  const ref = useRef(null);
  const id = useId().replace(/:/g, '');
  const [dim, setDim] = useState(null);

  useEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(() => setDim({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const arte = useMemo(
    () => (dim && dim.w > 8 && dim.h > 8 && dim.w * dim.h < 160000 ? gerar({ w: dim.w, h: dim.h, raio, borda, forca }) : null),
    [dim?.w, dim?.h, raio, borda, forca]
  );
  const refratar = chromium && arte;
  const filtro = refratar ? `url(#${id}) saturate(1.5)` : 'blur(14px) saturate(1.5)';
  const escala = forca * 2;

  return (
    <>
      {refratar && (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <defs>
            <filter id={id} x="0" y="0" width={dim.w} height={dim.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="0.4" result="suave" />
              <feImage href={arte.mapa} x="0" y="0" width={dim.w} height={dim.h} preserveAspectRatio="none" result="mapa" />
              <feDisplacementMap in="suave" in2="mapa" scale={escala * (1 + dispersao)} xChannelSelector="R" yChannelSelector="G" result="dr" />
              <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feDisplacementMap in="suave" in2="mapa" scale={escala} xChannelSelector="R" yChannelSelector="G" result="dg" />
              <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feDisplacementMap in="suave" in2="mapa" scale={escala * (1 - dispersao)} xChannelSelector="R" yChannelSelector="G" result="db" />
              <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feBlend in="r" in2="g" mode="screen" result="rg" />
              <feBlend in="rg" in2="b" mode="screen" />
            </filter>
          </defs>
        </svg>
      )}
      <Tag
        ref={ref}
        className={`${/\b(absolute|fixed|sticky|relative)\b/.test(className) ? '' : 'relative '}isolate ${className}`}
        style={{ ...style, borderRadius: raio, backdropFilter: filtro, WebkitBackdropFilter: filtro }}
        {...props}
      >
        {arte && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ borderRadius: raio, backgroundImage: `url(${arte.brilho})`, backgroundSize: '100% 100%' }}
          />
        )}
        {children}
      </Tag>
    </>
  );
}
