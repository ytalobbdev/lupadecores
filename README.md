# Lupa de Cores

Ferramenta web para enviar uma imagem e extrair a **cor exata** de qualquer pixel com o auxílio de uma lupa de alta precisão.

🔗 **Online:** https://ytalobbdev.github.io/lupadecores/

## Recursos

- **Upload flexível:** selecione um arquivo, arraste e solte em qualquer parte da página ou cole com `Ctrl+V` (PNG, JPG, WEBP, GIF, BMP e SVG).
- **Lupa sem interpolação:** ampliação de `8x`, `16x`, `24x` ou `32x` (controle segmentado), exibindo os pixels reais com grade e mira no pixel central.
- **Leitura exata em sRGB:** lê diretamente da imagem decodificada em resolução original via Canvas 2D.
- **Formatos prontos para copiar:** HEX, RGB/RGBA e HSL/HSLA, com botão de copiar animado.
- **Ajuste fino pelo teclado:** setas (`↑ ↓ ← →`) movem `1 px` por vez, ou `10 px` com `Shift`.
- **Paleta persistente:** salve as cores capturadas, recarregue as salvas no inspetor, remova individualmente e exporte como variáveis CSS, JSON ou lista de HEX. A paleta fica salva no navegador (`localStorage`).
- **Interface moderna:** ícones SVG dinâmicos, gaveta lateral retrátil com seções em acordeão, *bottom sheet* no celular, barras de rolagem customizadas e animações (com suporte a `prefers-reduced-motion`).
- **Tema claro por padrão**, com botão para alternar para **tema escuro** (preferência salva no navegador).
- **Favicon dinâmico:** a cor do ícone da aba acompanha a cor selecionada.
- **Privacidade:** 100% executado no navegador. Nenhuma imagem é enviada a servidores nem salva; apenas a paleta e o tema ficam no `localStorage`.

## Como usar localmente

Basta abrir o arquivo `index.html` no navegador ou servir a pasta com um servidor HTTP simples, por exemplo `python -m http.server`.

## Estrutura

| Arquivo | Função |
|---|---|
| `index.html` | Estrutura da interface |
| `style.css` | Estilos, temas claro/escuro e animações |
| `app.js` | Leitura de pixels, lupa, paleta e interações |
| `favicon.svg` | Ícone do site |
| `PLANO.md` / `PLANO_VISUAL.md` | Planejamento inicial e plano do redesign visual |
