import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig } from 'motion/react';
import { ArrowRight, Plus, Minus } from 'lucide-react';
import HeroBiblioteca from '@/components/HeroBiblioteca';
import PainelVidro from '@/components/PainelVidro';
import WaveBackground from '@/components/WaveBackground';
import { CARTAO } from '@/components/Cartao';
import { GlassButton } from '@/components/glass';
import { TEMAS, FONTES } from '@/components/leitor/ajustes';

const TRECHO = [
  'Uma noite destas, vindo da cidade para o Engenho Novo, encontrei no trem da Central um rapaz aqui do bairro, que eu conheço de vista e de chapéu.',
  'Cumprimentou-me, sentou-se ao pé de mim, falou da lua e dos ministros, e acabou recitando-me versos. A viagem era curta, e os versos pode ser que não fossem inteiramente maus.',
];

const SECOES = [
  {
    titulo: 'Sua estante',
    texto:
      'Separe os livros em Quero ler, Lendo e Concluídos, filtre por gênero, ordene por nota ou progresso e encontre um título mesmo digitando com erro. Cada livro tem página própria, com nota de meia a cinco estrelas e uma resenha que você publica se quiser.',
    imagem: '/sobre/estante.jpg',
    alt: 'Prateleira de madeira com livros avaliados por estrelas',
    largura: 1632,
    altura: 396,
    classe: 'lg:col-span-2',
    recorte: 'h-36 object-cover object-left sm:h-auto',
  },
  {
    titulo: 'Dois acervos, uma busca',
    texto:
      'A busca consulta o Open Library e o Internet Archive por título ou autor, sugere obras a partir dos autores que você já guardou e sorteia a próxima leitura.',
    imagem: '/sobre/explorar.jpg',
    alt: 'Sugestões de livros de Machado de Assis',
    largura: 1656,
    altura: 509,
    classe: 'lg:col-span-2',
    recorte: 'h-44 object-cover object-left sm:h-auto',
  },
  {
    titulo: 'Leia sem sair do site',
    texto:
      'O leitor abre o PDF no navegador, com virada de página, modo texto, quatro temas, marcadores e sumário. A página em que você parou fica salva na sua conta.',
    imagem: '/sobre/leitor.jpg',
    alt: 'Livro aberto no leitor do BiblioLivre',
    largura: 789,
    altura: 477,
  },
  {
    titulo: 'Veja a leitura andar',
    texto: 'O seu perfil soma páginas e horas de leitura, a média das suas notas e os livros concluídos mês a mês.',
    imagem: '/sobre/perfil.jpg',
    alt: 'Estatísticas de leitura e gráfico de livros concluídos por mês',
    largura: 804,
    altura: 486,
  },
];

const PERGUNTAS = [
  ['Preciso pagar alguma coisa?', 'Não. O BiblioLivre é um projeto acadêmico gratuito, sem planos pagos e sem anúncios.'],
  [
    'De onde vêm os livros?',
    'Do Open Library e do Internet Archive, duas bibliotecas abertas. O BiblioLivre busca nesses acervos e abre o arquivo que eles disponibilizam.',
  ],
  ['Para que serve a conta?', 'Para guardar sua estante, a página onde parou, suas notas e sua meta de leitura.'],
  [
    'Funciona no celular?',
    'Sim. As telas se ajustam ao tamanho do aparelho e o leitor aceita toque: deslize ou toque nas laterais para virar a página.',
  ],
  [
    'Todo livro abre no leitor?',
    'Quase todos os resultados têm PDF. Quando não há, o site leva você à página do livro no Internet Archive.',
  ],
];

const surgir = (atraso = 0) => ({
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.6, delay: atraso, ease: [0.2, 0.7, 0.2, 1] },
});

function Opcao({ ativo, className = '', ...props }) {
  return (
    <GlassButton variante={ativo ? 'primario' : 'neutro'} aria-pressed={ativo} className={`!h-10 !px-4 ${className}`} {...props} />
  );
}

function Provador() {
  const [tema, setTema] = useState('sepia');
  const [fonte, setFonte] = useState('literata');
  const [tamanho, setTamanho] = useState(20);
  const t = TEMAS[tema];

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-4 items-stretch">
      <div className={`${CARTAO} p-5 space-y-5`}>
        <fieldset>
          <legend className="font-display font-semibold mb-2">Tema</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(TEMAS).map(([id, tm]) => (
              <Opcao key={id} ativo={tema === id} onClick={() => setTema(id)}>
                {tm.nome}
              </Opcao>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-display font-semibold mb-2">Fonte</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(FONTES).map(([id, f]) => (
              <Opcao key={id} ativo={fonte === id} onClick={() => setFonte(id)}>
                {f.nome}
              </Opcao>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-display font-semibold mb-2">Tamanho da letra</legend>
          <div className="flex items-center gap-3">
            <GlassButton className="!h-10 !px-4" onClick={() => setTamanho((v) => Math.max(14, v - 2))} aria-label="Diminuir letra">
              <Minus className="w-4 h-4" />
            </GlassButton>
            <output className="w-14 text-center text-sm tabular-nums">{tamanho} px</output>
            <GlassButton className="!h-10 !px-4" onClick={() => setTamanho((v) => Math.min(30, v + 2))} aria-label="Aumentar letra">
              <Plus className="w-4 h-4" />
            </GlassButton>
          </div>
        </fieldset>
      </div>

      <figure className={`${CARTAO} p-2`}>
        <div className="h-full rounded-xl p-6 sm:p-10 transition-colors" style={{ background: t.fundo, color: t.texto }}>
          <div style={{ fontFamily: FONTES[fonte].familia, fontSize: tamanho, lineHeight: 1.65 }}>
            {TRECHO.map((p) => (
              <p key={p} className="mb-4" style={{ textIndent: '1.5em' }}>
                {p}
              </p>
            ))}
          </div>
          <figcaption className="text-sm mt-6">Machado de Assis, Dom Casmurro, 1899.</figcaption>
        </div>
      </figure>
    </div>
  );
}

export default function Sobre() {
  const logado = Boolean(localStorage.getItem('token'));
  const acao = logado ? { to: '/', texto: 'Ir para o início' } : { to: '/cadastro', texto: 'Criar conta grátis' };

  const botao = (
    <GlassButton to={acao.to} variante="primario">
      {acao.texto} <ArrowRight className="w-4 h-4" />
    </GlassButton>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-white via-white to-[#f3f7f1] text-biblio-dark font-sans">
        <div className="opacity-30">
          <WaveBackground />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[360px] overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, #000 38%, transparent 90%), linear-gradient(to right, transparent 36%, #000 76%)',
            maskImage: 'linear-gradient(to bottom, #000 38%, transparent 90%), linear-gradient(to right, transparent 36%, #000 76%)',
            WebkitMaskComposite: 'source-in',
            maskComposite: 'intersect',
          }}
        >
          <HeroBiblioteca />
        </div>

        <header className="fixed inset-x-0 top-0 z-40 h-16 bg-white/45 border-b border-white/60 backdrop-blur-xl flex items-center gap-4 px-4 md:px-6">
          <Link to="/sobre" className="flex items-center gap-2.5 shrink-0">
            <img src="/logo.png" alt="" className="w-9 h-9 object-contain" />
            <span className="font-display font-bold text-2xl text-brand-dark">BiblioLivre</span>
          </Link>
          <GlassButton to={logado ? '/' : '/login'} className="ml-auto !h-10 !px-4">
            {logado ? 'Abrir' : 'Entrar'}
          </GlassButton>
        </header>

        <main className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 pt-24">
          <motion.div {...surgir()}>
            <h1 className="font-display font-bold text-3xl">Conheça o BiblioLivre</h1>
            <p className="mt-1 text-sm text-biblio-medium">Clássicos de graça, no navegador</p>
          </motion.div>
          <PainelVidro className="!p-5 flex flex-col md:flex-row md:items-center gap-4 md:justify-between">
            <p className="text-sm leading-relaxed max-w-xl">
              O BiblioLivre reúne obras de domínio público, abre cada uma em um leitor próprio e guarda o seu progresso em
              uma estante pessoal.
            </p>
            {botao}
          </PainelVidro>

          <div className="mt-8 grid lg:grid-cols-2 gap-4">
            {SECOES.map((s, i) => (
              <motion.section key={s.titulo} {...surgir((i % 2) * 0.09)} className={`${CARTAO} p-5 flex flex-col ${s.classe || ''}`}>
                <h2 className="font-display font-semibold text-xl">{s.titulo}</h2>
                <p className="mt-1 mb-4 text-sm leading-relaxed text-biblio-medium max-w-3xl">{s.texto}</p>
                <img
                  src={s.imagem}
                  alt={s.alt}
                  width={s.largura}
                  height={s.altura}
                  loading="lazy"
                  className={`mt-auto block w-full rounded-xl border border-black/5 ${s.recorte || 'h-auto'}`}
                />
              </motion.section>
            ))}
          </div>

          <section className="mt-10">
            <h2 className="font-display font-semibold text-2xl">Ajuste a página ao seu olho</h2>
            <p className="mt-2 mb-6 text-biblio-medium">Teste aqui, sem conta, os mesmos temas e fontes do modo texto do leitor.</p>
            <motion.div {...surgir(0.1)}>
              <Provador />
            </motion.div>
          </section>

          <section className="mt-10">
            <h2 className="font-display font-semibold text-2xl">Perguntas comuns</h2>
            <p className="mt-2 mb-6 max-w-3xl leading-relaxed text-biblio-medium">
              No Brasil, uma obra entra em domínio público, em regra, 70 anos após a morte do autor (Lei nº 9.610/1998). É
              esse tipo de leitura que o projeto quer aproximar das pessoas, em linha com o ODS 4, Educação de Qualidade.
            </p>
            <dl className="grid md:grid-cols-2 gap-4">
              {PERGUNTAS.map(([p, r]) => (
                <div key={p} className={`${CARTAO} p-5 last:md:col-span-2`}>
                  <dt className="font-display font-semibold text-lg">{p}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-biblio-medium">{r}</dd>
                </div>
              ))}
            </dl>
          </section>
        </main>

        <footer className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 mt-10 pb-8">
          <div className={`${CARTAO} p-6`}>
            <h2 className="font-display font-semibold text-2xl mb-4">Comece o próximo livro</h2>
            {botao}
            <p className="mt-8 text-sm leading-relaxed text-biblio-medium">
              BiblioLivre, feito por Gabriel Baumgratz de Paula
              Botaro e Ricardo Araújo Maciel. 2026.
            </p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
