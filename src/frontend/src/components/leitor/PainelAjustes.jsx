import { X } from 'lucide-react';
import { TEMAS, FONTES, PADRAO } from './ajustes';
import { GlassButton } from '@/components/glass';

function Grupo({ titulo, children }) {
  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-semibold mb-2">{titulo}</legend>
      {children}
    </fieldset>
  );
}

function Opcoes({ valor, opcoes, onChange }) {
  return (
    <div className="flex gap-2">
      {opcoes.map(([id, nome]) => (
        <GlassButton
          key={id}
          variante={valor === id ? 'primario' : 'tema'}
          onClick={() => onChange(id)}
          aria-pressed={valor === id}
          className="flex-1 !h-9 !px-2"
        >
          {nome}
        </GlassButton>
      ))}
    </div>
  );
}

function Faixa({ rotulo, valor, exibido, min, max, passo, onChange }) {
  return (
    <label className="block mt-4 text-sm">
      <span className="flex justify-between font-semibold">
        {rotulo} <span className="font-normal tabular-nums opacity-80">{exibido}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full mt-2 accent-[#2f5d4a] cursor-pointer"
      />
    </label>
  );
}

export default function PainelAjustes({ ajustes, mudar, tema, zoom, setZoom, onClose }) {
  return (
    <aside
      role="dialog"
      aria-label="Ajustes de leitura"
      className="absolute z-20 right-0 bottom-0 sm:top-14 sm:bottom-auto sm:right-3 w-full sm:w-[360px] max-h-[75vh] sm:max-h-[calc(100%-72px)] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl"
      style={{ background: tema.barra, color: tema.texto }}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-lg">Ajustes de leitura</h3>
        <button type="button" onClick={onClose} className="botao-leitor" aria-label="Fechar ajustes">
          <X className="w-4 h-4" />
        </button>
      </div>

      <Grupo titulo="Tema">
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(TEMAS).map(([id, t]) => (
            <button
              key={id}
              type="button"
              onClick={() => mudar({ tema: id })}
              aria-pressed={ajustes.tema === id}
              className={`h-16 rounded-xl flex flex-col items-center justify-center cursor-pointer ring-2 ${
                ajustes.tema === id ? 'ring-brand' : 'ring-black/10'
              }`}
              style={{ background: t.fundo, color: t.texto }}
            >
              <span className="font-display text-lg leading-none">Aa</span>
              <span className="text-[11px] mt-1">{t.nome}</span>
            </button>
          ))}
        </div>
      </Grupo>

      <Grupo titulo="Modo de leitura">
        <Opcoes
          valor={ajustes.modo}
          onChange={(modo) => mudar({ modo })}
          opcoes={[
            ['texto', 'Texto'],
            ['simples', 'Página'],
            ['folhear', 'Folhear'],
          ]}
        />
      </Grupo>

      {ajustes.modo === 'folhear' && (
        <Grupo titulo="Layout em telas largas">
          <Opcoes
            valor={ajustes.paginas}
            onChange={(paginas) => mudar({ paginas })}
            opcoes={[
              ['auto', 'Livro aberto'],
              ['uma', 'Uma página'],
            ]}
          />
        </Grupo>
      )}

      {ajustes.modo === 'simples' && (
        <Faixa rotulo="Zoom" valor={zoom} exibido={`${Math.round(zoom * 100)}%`} min={1} max={3} passo={0.25} onChange={setZoom} />
      )}

      {ajustes.modo === 'texto' && (
        <>
          <Grupo titulo="Fonte">
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(FONTES).map(([id, f]) => (
                <GlassButton
                  key={id}
                  variante={ajustes.fonte === id ? 'primario' : 'tema'}
                  onClick={() => mudar({ fonte: id })}
                  aria-pressed={ajustes.fonte === id}
                  className="!h-10 !px-2 !font-normal"
                  style={{ fontFamily: f.familia }}
                >
                  {f.nome}
                </GlassButton>
              ))}
            </div>
          </Grupo>
          <Faixa rotulo="Tamanho da letra" valor={ajustes.tamanho} exibido={`${ajustes.tamanho} px`} min={14} max={32} passo={1} onChange={(tamanho) => mudar({ tamanho })} />
          <Faixa rotulo="Espaçamento" valor={ajustes.entrelinha} exibido={ajustes.entrelinha.toFixed(2)} min={1.3} max={2.2} passo={0.05} onChange={(entrelinha) => mudar({ entrelinha })} />
          <Faixa rotulo="Largura do texto" valor={ajustes.largura} exibido={`${ajustes.largura} px`} min={420} max={900} passo={20} onChange={(largura) => mudar({ largura })} />
          <label className="mt-4 flex items-center justify-between text-sm font-semibold cursor-pointer">
            Texto justificado
            <input type="checkbox" checked={ajustes.justificar} onChange={(e) => mudar({ justificar: e.target.checked })} className="w-5 h-5 accent-[#2f5d4a]" />
          </label>
          <p className="mt-3 text-xs opacity-75">
            O texto vem do reconhecimento da digitalização e pode ter erros. Para ver a página original, use Folhear ou Página.
          </p>
        </>
      )}

      <Faixa rotulo="Brilho" valor={ajustes.brilho} exibido={`${ajustes.brilho}%`} min={50} max={100} passo={5} onChange={(brilho) => mudar({ brilho })} />

      <GlassButton variante="tema" onClick={() => mudar(PADRAO)} className="mt-5 w-full !h-10">
        Restaurar padrão
      </GlassButton>
    </aside>
  );
}
