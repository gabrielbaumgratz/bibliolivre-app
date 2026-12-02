export function normalizeText(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function damerauLevenshtein(a, b) {
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;

  const matrix = [];
  for (let i = 0; i <= al; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= bl; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + 1);
      }
    }
  }
  return matrix[al][bl];
}

function getMaxAllowedDistance(len) {
  if (len <= 2) return 0;
  if (len <= 4) return 1;
  if (len <= 8) return 2;
  return 3;
}

export function isWordFuzzyMatch(wQuery, wTarget) {
  if (wQuery === wTarget) return true;
  if (wTarget.includes(wQuery) && wQuery.length >= 3) return true;

  const maxDist = getMaxAllowedDistance(wQuery.length);
  if (maxDist === 0) return false;

  const dist = damerauLevenshtein(wQuery, wTarget);
  if (dist <= maxDist) {
    if (dist === 1 && wQuery.length === 3 && wTarget.length === 3) return true;
    const similarity = 1 - dist / Math.max(wQuery.length, wTarget.length);
    return similarity >= 0.65;
  }

  if (wTarget.length > wQuery.length && wQuery.length >= 4) {
    for (let i = 0; i <= wTarget.length - wQuery.length; i++) {
      const sub = wTarget.substring(i, i + wQuery.length);
      if (damerauLevenshtein(wQuery, sub) <= 1) return true;
    }
  }

  return false;
}

function getItemBook(item) {
  return item && item.livroId ? item.livroId : item;
}

export function matchItemDirect(item, normQuery) {
  const book = getItemBook(item);
  if (!book) return false;

  const normTitulo = normalizeText(book.titulo);
  const normAutor = normalizeText(book.autor);
  const normGenero = normalizeText(book.genero);
  const normDesc = normalizeText(book.descricao);
  const normAno = book.anoPublicacao ? String(book.anoPublicacao) : '';

  if (
    normTitulo.includes(normQuery) ||
    normAutor.includes(normQuery) ||
    normGenero.includes(normQuery) ||
    normDesc.includes(normQuery) ||
    normAno.includes(normQuery)
  ) {
    return true;
  }

  const queryWords = normQuery.split(' ').filter(Boolean);
  if (queryWords.length > 1) {
    const fullTarget = `${normTitulo} ${normAutor} ${normGenero} ${normAno}`;
    if (queryWords.every((qw) => fullTarget.includes(qw))) {
      return true;
    }
  }

  return false;
}

export function matchItemFuzzy(item, normQuery) {
  if (matchItemDirect(item, normQuery)) return true;

  const book = getItemBook(item);
  if (!book) return false;

  const queryWords = normQuery.split(' ').filter(Boolean);
  const targetWords = `${normalizeText(book.titulo)} ${normalizeText(book.autor)} ${normalizeText(book.genero)}`
    .split(' ')
    .filter(Boolean);

  return queryWords.every((qw) => {
    return targetWords.some((tw) => isWordFuzzyMatch(qw, tw));
  });
}

export function findBestCorrection(query, items) {
  const normQuery = normalizeText(query);
  if (!normQuery || normQuery.length < 3) return null;

  const candidates = [];
  const added = new Set();

  items.forEach((item) => {
    const book = getItemBook(item);
    if (!book) return;
    [book.titulo, book.autor, book.genero].forEach((val) => {
      if (val && !added.has(val)) {
        added.add(val);
        candidates.push({ original: val, norm: normalizeText(val) });
      }
    });
  });

  let best = null;
  let highestScore = 0;

  for (const cand of candidates) {
    if (cand.norm.includes(normQuery) || normQuery.includes(cand.norm)) {
      if (cand.norm !== normQuery) {
        return cand.original;
      }
    }

    const dist = damerauLevenshtein(normQuery, cand.norm);
    const maxLen = Math.max(normQuery.length, cand.norm.length);
    const score = 1 - dist / maxLen;

    const queryWords = normQuery.split(' ');
    const candWords = cand.norm.split(' ');
    let wordMatchCount = 0;

    for (const qw of queryWords) {
      if (candWords.some((cw) => isWordFuzzyMatch(qw, cw))) {
        wordMatchCount++;
      }
    }
    const tokenScore = wordMatchCount / queryWords.length;
    const combinedScore = score * 0.4 + tokenScore * 0.6;

    if (tokenScore === 1 && combinedScore > highestScore && combinedScore >= 0.7) {
      highestScore = combinedScore;
      best = cand;
    }
  }

  if (best && best.norm !== normQuery) {
    return best.original;
  }
  return null;
}

export function executeSmartSearch(query, items, forceExact = false) {
  const normQuery = normalizeText(query);
  if (!normQuery) {
    return { results: items, suggestion: null, effectiveTerm: '' };
  }

  const directResults = items.filter((item) => matchItemDirect(item, normQuery));
  if (directResults.length > 0 || forceExact) {
    return { results: directResults, suggestion: null, effectiveTerm: query };
  }

  const correction = findBestCorrection(query, items);
  if (correction) {
    const normCorrection = normalizeText(correction);
    const correctedResults = items.filter(
      (item) => matchItemDirect(item, normCorrection) || matchItemFuzzy(item, normCorrection)
    );
    if (correctedResults.length > 0) {
      return {
        results: correctedResults,
        suggestion: {
          termoCorrigido: correction,
          termoBuscado: query,
        },
        effectiveTerm: correction,
      };
    }
  }

  const fuzzyResults = items.filter((item) => matchItemFuzzy(item, normQuery));
  return {
    results: fuzzyResults,
    suggestion: null,
    effectiveTerm: query,
  };
}
