# Plano Detalhado de Evolução Visual e UX — Lupa de Cores

Este plano descreve o redesign completo da interface da **Lupa de Cores**, transformando o MVP funcional em uma aplicação web moderna, elegante, fluida e com acabamento de nível profissional (estilo Figma / Linear / Raycast), mantendo a leveza de HTML, CSS e JavaScript puros.

---

## 1. Sistema de Design (Design Tokens & Atmosfera)

### 1.1. Paleta de Superfícies e Profundidade
- **Tema Claro (padrão):**
  - Fundo com textura sutil (gradiente radial suave ou grade pontilhada `radial-gradient` discreta na área do workspace, remetendo a ferramentas de design).
  - Cartões e barra superior com **glassmorphism sutil** (`backdrop-filter: blur(12px)` e transparência controlada `rgba(255, 255, 255, 0.84)`).
  - Sombras em múltiplas camadas (*layered shadows*) para dar sensação de elevação física real, sem peso excessivo.
  - Bordas refinadas com contraste suave (`1px solid rgba(15, 23, 42, 0.08)`).
- **Tema Escuro:**
  - Fundo em ardósia profunda (`#0B0F17`) com superfícies elevadas (`#121824` e `#182132`) e bordas translúcidas (`rgba(255, 255, 255, 0.08)`) com destaque superior sutil (*inner highlight* `inset 0 1px 0 rgba(255, 255, 255, 0.05)`).
- **Acento Dinâmico (Adaptive Accent):**
  - Um brilho ambiente sutil (*ambient glow*) atrás da amostra de cor selecionada e na borda do card principal que reflete suavemente a **cor capturada no momento**, deixando a interface viva sem comprometer a legibilidade.

### 1.2. Tipografia e Hierarquia
- Fonte principal moderna (`Inter`, fallback `system-ui`) para textos e controles, com `letter-spacing: -0.015em` em títulos.
- Fonte monoespaçada (`JetBrains Mono` ou `ui-monospace`) com `font-variant-numeric: tabular-nums` para códigos HEX, RGB, HSL e coordenadas `X/Y`, evitando que os números "pulem" enquanto o usuário move a lupa.

---

## 2. Ícones Dinâmicos (Substituição Total de Emojis)

Substituir todos os emojis estáticos (`🌙`, `☀️`, `🖼️`, `🔒`, `×`) por um conjunto coeso de **ícones SVG inline (stroke `1.75px`, `linecap="round"`, `linejoin="round"`)** com animações próprias:

1. **Botão de Tema (Sol ↔ Lua):**
   - Ícone SVG composto com transição suave de rotação (`rotate(180deg)`), escala dos raios do sol e morphing/opacidade da lua ao alternar entre claro e escuro.
2. **Botões de Copiar (Clipboard → Check ✓):**
   - Ao clicar em **Copiar**, o ícone de prancheta faz *scale-out* e dá lugar a um ícone de **check (✓)** desenhado com animação de traço (`stroke-dashoffset`) em verde esmeralda por 1,5 s, retornando suavemente depois.
3. **Upload / Drop Zone:**
   - Ícone vetorial de imagem/nuvem que "flutua" sutilmente ao passar o mouse e reage quando um arquivo é arrastado sobre a tela (expansão do tracejado + pulso suave).
4. **Zoom da Lupa:**
   - Substituir o `<select>` nativo por um **Segmented Control** (controle segmentado com pílula deslizante animada) para `8x`, `16x`, `24x` e `32x`, com transição suave do indicador ativo.
5. **Logo e Favicon Dinâmico (Opcional/Extra):**
   - Além do `favicon.svg` estático já criado, opção de atualizar dinamicamente a cor do pixel central do favicon na aba do navegador quando o usuário captura uma cor.
6. **Ações da Paleta:**
   - Ícones SVG minimalistas para copiar, aplicar/visualizar cor, exportar e remover item (com transição de cor para vermelho no hover).

---

## 3. Gavetas (Drawers), Painéis e Organização do Espaço

### 3.1. Gaveta Lateral Retrátil (Desktop)
- Transformar o painel lateral (`inspector-panel`) em uma **gaveta lateral elegante** com:
  - Botão de **recolher/expandir** no topo ou na borda da gaveta, permitindo visualizar a imagem em tela cheia quando desejado.
  - Transição fluida de largura/transformação (`cubic-bezier(0.16, 1, 0.3, 1)`).
  - **Seções colapsáveis (Acordeões suaves)** usando `grid-template-rows: 0fr -> 1fr` para animar a abertura e fechamento sem saltos:
    1. *Cor Selecionada & Formatos* (HEX, RGB, HSL).
    2. *Paleta Salva* (com busca rápida ou contador animado e botão de exportar CSS/JSON).
    3. *Atalhos e Precisão* (gaveta recolhida por padrão com dicas de teclado, zoom e perfil sRGB, mantendo o visual super limpo).

### 3.2. Gaveta Inferior Deslizante (Mobile — Bottom Sheet)
- Em telas menores (`max-width: 900px`), em vez de empurrar o painel todo lá para baixo, oferecer uma **gaveta inferior compacta** com "alça" (*drag handle*) no topo:
  - Modo compacto: mostra a amostra da cor atual + HEX + botão rápido de copiar.
  - Modo expandido: desliza suavemente para revelar RGB, HSL e toda a paleta.

### 3.3. Gaveta de Exportação / Opções da Paleta
- Um mini-drawer ou popover animado ao clicar em **Exportar paleta**, permitindo copiar rapidamente como **Variáveis CSS (`:root`)**, **JSON** ou **Lista de HEX** com um clique.

---

## 4. Barras de Scroll Customizadas e Elegantes

Aplicar estilização consistente e moderna tanto na página principal quanto em contêineres internos (lista da paleta, gaveta lateral e área do canvas):

- **Padrão Firefox / Moderno:** `scrollbar-width: thin;` e `scrollbar-color: var(--scroll-thumb) transparent;`.
- **Padrão WebKit (Chrome, Edge, Safari):**
  - Largura fina (`6px` em listas internas, `8px` na página).
  - Trilho (`::-webkit-scrollbar-track`) totalmente transparente.
  - Polegar (`::-webkit-scrollbar-thumb`) arredondado em formato de pílula (`border-radius: 999px`), com borda transparente (`background-clip: padding-box`) para dar respiro visual.
  - Efeito de destaque suave no `:hover` do polegar, adaptando-se automaticamente aos tokens do tema claro e do tema escuro.
- **Sombras de continuidade (*Scroll Shadows*):**
  - Máscara sutil de fade (`mask-image` ou pseudo-elementos) no topo/base da lista da paleta quando há muitos itens, indicando visualmente que existe conteúdo rolável.

---

## 5. Animações, Microinterações e Efeitos da Lupa

### 5.1. Lupa de Alta Precisão com Acabamento Premium
- **Anel duplo inteligente:** anel externo com a cor capturada em tempo real (halo dinâmico) + borda interna neutra de alto contraste, com sombra realista que dá a sensação de lente de vidro suspensa.
- **Entrada e saída suaves:** escala e opacidade (`scale(0.85) -> scale(1)`) ao entrar/sair da imagem, sem atrasar o rastreamento do mouse (`will-change: transform`).
- **Feedback de clique (Ripple / Pulse):** ao clicar na imagem para fixar uma cor, disparar uma microanimação de pulso na amostra do painel e no badge da lupa, confirmando visualmente a captura.

### 5.2. Microinterações de Interface
- **Botões:** leve elevação (`translateY(-1px)`) no hover e compressão tátil (`scale(0.97)`) no `:active`.
- **Itens da Paleta:**
  - Animação de entrada (*slide + fade-in*) ao salvar uma nova cor.
  - Animação de saída suave ao remover um item.
  - Clique no card da cor da paleta recarrega aquela cor no inspetor principal com transição suave na amostra.
- **Toast de Notificações:**
  - Pílula flutuante com efeito *glass*, ícone SVG dinâmico e barra de progresso discreta ou entrada com mola (*spring-like* `cubic-bezier(0.34, 1.56, 0.64, 1)`).
- **Drop Zone:**
  - Quando o usuário arrasta uma imagem sobre qualquer parte da janela, exibir um overlay elegante com blur e borda animada indicando "Solte a imagem para inspecionar".

---

## 6. Performance e Acessibilidade

- **60 FPS garantidos:** animar apenas propriedades compostas pela GPU (`transform` e `opacity`), evitando animar `width`, `top` ou `left` durante o movimento da lupa (migrar o posicionamento da lupa de `left/top` para `transform: translate3d(x, y, 0)`).
- **Respeito ao usuário (`prefers-reduced-motion`):** desativar ou reduzir automaticamente animações decorativas caso o sistema operacional esteja configurado para movimento reduzido.
- **Foco acessível:** anéis de foco (`:focus-visible`) nítidos e elegantes em todos os botões, gavetas e controles segmentados.

---

## 7. Roteiro de Implementação por Etapas

| Fase | Escopo | Arquivos afetados |
|---|---|---|
| **Fase 1** | Tokens visuais, tipografia, glassmorphism, fundo pontilhado e barras de scroll customizadas | `style.css` |
| **Fase 2** | Substituição dos emojis por ícones SVG dinâmicos + controle segmentado de zoom + transição do tema | `index.html`, `style.css`, `app.js` |
| **Fase 3** | Gaveta lateral retrátil, seções em acordeão suave, bottom-sheet mobile e menu de exportação da paleta | `index.html`, `style.css`, `app.js` |
| **Fase 4** | Animações da lupa (`translate3d`), halo dinâmico da cor, feedback de cópia (check animado), overlay de drag-and-drop e `prefers-reduced-motion` | `style.css`, `app.js` |
| **Fase 5** | Revisão visual (claro/escuro + responsivo) e publicação no GitHub Pages | `git push origin main` |
