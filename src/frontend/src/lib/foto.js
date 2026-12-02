const LADO = 256;

export function prepararFoto(arquivo) {
  return new Promise((resolver, rejeitar) => {
    if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) {
      rejeitar(new Error('Use uma imagem JPG, PNG ou WebP.'));
      return;
    }
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      const lado = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = LADO;
      canvas.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, LADO, LADO);
      URL.revokeObjectURL(url);
      resolver(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rejeitar(new Error('Não foi possível ler essa imagem.'));
    };
    img.src = url;
  });
}
