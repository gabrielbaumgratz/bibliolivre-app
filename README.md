# BiblioLivre

Biblioteca digital para ler clássicos de domínio público de graça, direto no navegador, e organizar tudo numa estante pessoal. Você busca um livro, lê na própria página, dá nota, escreve resenha e acompanha o que já leu.

<p align="center">
  <img src="screenshots/estante.png" alt="Estante 3D com as capas e notas em estrelas" width="880">
</p>

## O que dá pra fazer

- **Ler sem sair do site.** Os livros vêm do Internet Archive e abrem num leitor próprio, com três modos: folhear (páginas virando), página única e texto corrido. O texto aceita ajuste de fonte, tamanho, entrelinha e largura. Livros escaneados, sem texto reconhecido, caem sozinhos no modo folhear.
- **Retomar de onde parou.** A página atual de cada livro fica salva.
- **Estante pessoal.** Cada livro é "Quero ler", "Lendo" ou "Concluído", com filtros por status e gênero, ordenação e busca dentro da estante.
- **Notas e resenhas.** Nota de 0,5 a 5 estrelas, resenha com até 500 caracteres, opção de publicar para outros leitores e marcação de spoiler (o texto fica escondido até o leitor tocar). Toda resenha nasce privada.
- **Página de cada livro.** Sinopse, sua nota e sua resenha lado a lado, média e distribuição das notas dos leitores (anônima) e as resenhas públicas.
- **Perfil.** Foto, estatísticas de leitura, meta anual, seus 4 livros favoritos e um diário com todas as suas avaliações, ordenável por data ou por nota.
- **Busca tolerante a erro de digitação**, com livros do Open Library e do Internet Archive.

<table>
  <tr>
    <td><img src="screenshots/livro.png" alt="Página de um livro com nota, resenha e opção de spoiler"></td>
    <td><img src="screenshots/perfil.png" alt="Perfil com favoritos e diário de avaliações"></td>
  </tr>
  <tr>
    <td><img src="screenshots/inicio.png" alt="Tela inicial com meta de leitura e sugestões"></td>
    <td><img src="screenshots/login.png" alt="Tela de entrada"></td>
  </tr>
</table>

## Tecnologias

| Camada | O que usa |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, React Router, PDF.js, StPageFlip |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt |
| Banco | MongoDB (Atlas ou local) |
| Dados de livros | Open Library e Internet Archive |

## Como rodar

Precisa de Node.js 20 ou superior.

**Backend** (`src/backend`)

```bash
cd src/backend
cp .env.example .env
npm install
npm run dev
```

Preencha `JWT_SECRET` e, se tiver, `MONGO_URI` no `.env`. Sem `MONGO_URI`, a API sobe com um MongoDB em memória, só para testar: os dados somem quando ela reinicia. A API fica em `http://localhost:5000`.

**Frontend** (`src/frontend`)

```bash
cd src/frontend
npm install
npm run dev
```

O site abre em `http://localhost:3000`. Se a API estiver em outro endereço, defina `VITE_API_URL`.

Crie uma conta em `/cadastro` e use **Explorar** para buscar livros. Os livros entram na base quando você os adiciona à estante.

## Estrutura

```
src/
  backend/    API REST: autenticação, estante, acervo, avaliações e perfil
  frontend/   Aplicação React: páginas, componentes de vidro, leitor e estante 3D
```

## Créditos

Feito por Gabriel Baumgratz de Paula Botaro e Ricardo Araújo Maciel. Os livros são obras em domínio público, entregues pelo Internet Archive.
