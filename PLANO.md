# Lupa de Cores — Plano de Criação

## 1. Objetivo
Ferramenta web em que o usuário envia uma imagem, passa uma **lupa** sobre ela e obtém a **cor exata do pixel** sob o ponto central da lupa (HEX, RGB, HSL), podendo salvar várias cores em uma paleta.

## 2. Decisões de arquitetura
- **100% front-end** (HTML + CSS + JavaScript puro, sem framework e sem backend). A imagem nunca sai do navegador (privacidade) e o site pode ser hospedado no GitHub Pages, no repositório `ytalobbdev/lupadecores`.
- **Canvas 2D** para ler pixels com `getImageData`.
- Arquivos: `index.html`, `style.css`, `app.js`, `README.md`.

## 3. Funcionalidades

### MVP
1. **Upload**: botão, arrastar e soltar, e colar com Ctrl+V. Formatos PNG, JPG, WEBP, GIF, BMP e SVG.
2. **Canvas principal**: a imagem é exibida ajustada à tela. A leitura usa a imagem em resolução original.
3. **Lupa**:
   - Círculo que segue o mouse ou o dedo e mostra a região ampliada (8x a 32x).
   - Pixels ampliados sem suavização (`imageSmoothingEnabled = false`), formando uma grade de pixels.
   - Mira no pixel central.
   - Mostra a cor ao vivo (HEX) abaixo da lupa.
4. **Seleção de cor**: um clique ou toque fixa a cor. O painel mostra a amostra, HEX, RGB, HSL e o botão **Copiar**.
5. **Paleta**: guarda as cores selecionadas, com opção de copiar ou remover cada uma e de limpar tudo.

### Precisão (requisito central)
- Mapear as coordenadas da tela para o pixel real da imagem: `x_img = (x_tela - offset) * (largura_original / largura_exibida)`, considerando `devicePixelRatio`, zoom e pan.
- O canvas de leitura fica em tamanho natural, sem redimensionar e sem suavização. Assim não há interpolação e a cor é a do pixel original.
- `getContext('2d', { willReadFrequently: true })`.
- Ajuste fino com as setas do teclado, que movem a lupa 1 pixel por vez.
- Pixels transparentes: mostrar o valor alfa (RGBA) e avisar.
- Aviso sobre perfil de cor: o navegador pode converter o espaço de cor (ex.: Display P3 para sRGB), e a ferramenta informa que o valor é em sRGB.

### Extras (fase 2)
- Zoom e pan da imagem (roda do mouse e pinça).
- Exportar paleta (JSON, CSS variables, `.txt`).
- Formatos adicionais: CMYK, HSV e nome aproximado da cor.
- Contraste WCAG entre duas cores.
- Histórico salvo em `localStorage`.
- Tema claro e escuro.

## 4. Fluxo do usuário
Abrir o site → enviar a imagem → mover a lupa (cor ao vivo) → clicar para fixar → copiar ou adicionar à paleta.

## 5. Interface
```
+--------------------------------------------------+
| Lupa de Cores        [Enviar imagem]  [Zoom 16x] |
+-----------------------------------+--------------+
|                                   | Cor atual    |
|        Canvas com imagem          | [####] #FF8800|
|            (lupa)                 | RGB 255,136,0|
|                                   | HSL 32,100,50|
|                                   | [Copiar]     |
|                                   | Paleta:      |
|                                   | [] [] [] []  |
+-----------------------------------+--------------+
```
Responsivo: no celular o painel vai para baixo da imagem, e a lupa fica deslocada acima do dedo para não ser coberta por ele.

## 6. Etapas de implementação
1. **Estrutura**: HTML semântico, CSS base, layout responsivo.
2. **Upload**: `FileReader`/`createImageBitmap`, desenho no canvas, drag and drop e colar.
3. **Leitura de pixel**: função `getPixel(x, y)` e conversões HEX, RGB e HSL.
4. **Lupa**: canvas secundário circular, ampliação sem suavização, grade e mira, seguindo o ponteiro (`pointermove` para mouse e toque).
5. **Seleção e painel**: clique para fixar, copiar com `navigator.clipboard`, feedback visual.
6. **Paleta**: adicionar, remover, exportar.
7. **Precisão e acessibilidade**: teclado, rótulos ARIA, contraste, tratamento de transparência.
8. **Testes** (abaixo).
9. **Publicação**: `git init`, commit, push para `main` e GitHub Pages ativado.

## 7. Testes de validação
- Imagem sintética de 10x10 com cores conhecidas (ex.: `#FF0000`, `#00FF00`, `#0000FF`): a leitura precisa ser idêntica.
- Imagens grandes (4000 px ou mais) e pequenas (16 px) com a lupa nas bordas e nos cantos, sem erro de índice.
- Telas com DPI alto e zoom do navegador diferente de 100%.
- PNG com transparência, JPG, WEBP e GIF.
- Toque em celular e teclado.
- Comparação com um conta-gotas externo (ex.: o do Photoshop ou o do DevTools do Chrome) como referência.

## 8. Riscos e mitigação
| Risco | Mitigação |
|---|---|
| Suavização altera a cor | Desligar o smoothing e ler da imagem original |
| Imprecisão em telas HiDPI | Calcular com `devicePixelRatio` e coordenadas relativas ao canvas |
| Compressão JPG gera variação | Avisar que a cor é a do pixel decodificado |
| Imagens muito grandes | Usar `createImageBitmap` e limitar o tamanho do canvas visível |

## 9. Entrega
Repositório com `index.html`, `style.css`, `app.js` e `README.md`, publicado em `https://ytalobbdev.github.io/lupadecores/`.
