(() => {
  'use strict';

  // DOM Elements
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const themeLabel = document.getElementById('themeLabel');

  const fileInput = document.getElementById('fileInput');
  const dropZone = document.getElementById('dropZone');
  const dropUploadBtn = document.getElementById('dropUploadBtn');
  const stageWrapper = document.getElementById('stageWrapper');
  const displayCanvas = document.getElementById('displayCanvas');
  const displayCtx = displayCanvas.getContext('2d', { willReadFrequently: true });

  const loupe = document.getElementById('loupe');
  const loupeCanvas = document.getElementById('loupeCanvas');
  const loupeCtx = loupeCanvas.getContext('2d');
  const loupeBadge = document.getElementById('loupeBadge');
  const zoomSelect = document.getElementById('zoomSelect');

  const imageMeta = document.getElementById('imageMeta');
  const coordBadge = document.getElementById('coordBadge');
  const currentSwatch = document.getElementById('currentSwatch');
  const hexPrimary = document.getElementById('hexPrimary');
  const alphaNotice = document.getElementById('alphaNotice');

  const valHex = document.getElementById('valHex');
  const valRgb = document.getElementById('valRgb');
  const valHsl = document.getElementById('valHsl');
  const copyButtons = document.querySelectorAll('.btn-copy');

  const addPaletteBtn = document.getElementById('addPaletteBtn');
  const clearPaletteBtn = document.getElementById('clearPaletteBtn');
  const paletteList = document.getElementById('paletteList');
  const paletteEmpty = document.getElementById('paletteEmpty');
  const paletteCount = document.getElementById('paletteCount');
  const toast = document.getElementById('toast');

  // Offscreen canvas holding exact original image pixels
  const sourceCanvas = document.createElement('canvas');
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });

  // Application State
  const state = {
    hasImage: false,
    width: 0,
    height: 0,
    zoom: Number(zoomSelect.value) || 16,
    activePixel: null, // { x, y }
    lockedColor: null, // { r, g, b, a, hex, rgb, hsl, x, y }
    palette: [],
    toastTimer: null,
  };

  // --- Theme Management (Light by default) ---
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    htmlEl.setAttribute('data-theme', isDark ? 'dark' : 'light');
    themeIcon.textContent = isDark ? '☀️' : '🌙';
    themeLabel.textContent = isDark ? 'Tema claro' : 'Tema escuro';
    themeToggle.setAttribute(
      'aria-label',
      isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'
    );
    try {
      localStorage.setItem('lupa_theme', isDark ? 'dark' : 'light');
    } catch (_) {
      // Ignore storage errors
    }
  }

  function initTheme() {
    let saved = 'light';
    try {
      const stored = localStorage.getItem('lupa_theme');
      if (stored === 'dark' || stored === 'light') {
        saved = stored;
      }
    } catch (_) {
      saved = 'light';
    }
    applyTheme(saved);
  }

  themeToggle.addEventListener('click', () => {
    const current = htmlEl.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // --- Toast Helper ---
  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 2200);
  }

  // --- Color Conversion Helpers ---
  function toHexByte(n) {
    return n.toString(16).padStart(2, '0').toUpperCase();
  }

  function rgbToHex(r, g, b, a) {
    const base = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
    return a < 255 ? `${base}${toHexByte(a)}` : base;
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = (gn - bn) / d + (gn < bn ? 6 : 0);
          break;
        case gn:
          h = (bn - rn) / d + 2;
          break;
        case bn:
          h = (rn - gn) / d + 4;
          break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }

  function getPixelColor(x, y) {
    const clampedX = Math.max(0, Math.min(state.width - 1, x));
    const clampedY = Math.max(0, Math.min(state.height - 1, y));
    const data = sourceCtx.getImageData(clampedX, clampedY, 1, 1).data;
    const r = data[0];
    const g = data[1];
    const b = data[2];
    const a = data[3];
    const hex = rgbToHex(r, g, b, a);
    const alphaPct = Math.round((a / 255) * 100);
    const alphaFloat = Number((a / 255).toFixed(2));
    const rgb = a < 255 ? `rgba(${r}, ${g}, ${b}, ${alphaFloat})` : `rgb(${r}, ${g}, ${b})`;
    const hslObj = rgbToHsl(r, g, b);
    const hsl =
      a < 255
        ? `hsla(${hslObj.h}, ${hslObj.s}%, ${hslObj.l}%, ${alphaFloat})`
        : `hsl(${hslObj.h}, ${hslObj.s}%, ${hslObj.l}%)`;

    return { x: clampedX, y: clampedY, r, g, b, a, alphaPct, hex, rgb, hsl };
  }

  // --- Image Loading ---
  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Selecione um arquivo de imagem válido.');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;

      if (!w || !h) {
        URL.revokeObjectURL(url);
        showToast('Não foi possível ler as dimensões da imagem.');
        return;
      }

      state.width = w;
      state.height = h;
      state.hasImage = true;
      state.activePixel = { x: Math.floor(w / 2), y: Math.floor(h / 2) };

      // Draw exact pixels to offscreen source canvas without smoothing
      sourceCanvas.width = w;
      sourceCanvas.height = h;
      sourceCtx.imageSmoothingEnabled = false;
      sourceCtx.clearRect(0, 0, w, h);
      sourceCtx.drawImage(img, 0, 0, w, h);

      // Draw to visible display canvas at native resolution (CSS scales visually)
      displayCanvas.width = w;
      displayCanvas.height = h;
      displayCtx.imageSmoothingEnabled = false;
      displayCtx.clearRect(0, 0, w, h);
      displayCtx.drawImage(sourceCanvas, 0, 0);

      URL.revokeObjectURL(url);

      dropZone.classList.add('hidden');
      stageWrapper.classList.remove('hidden');
      imageMeta.textContent = `${file.name || 'Imagem'} • ${w} × ${h} px`;

      // Inspect center pixel initially
      const centerColor = getPixelColor(state.activePixel.x, state.activePixel.y);
      updateInspector(centerColor);
      showToast('Imagem carregada! Passe a lupa e clique para fixar.');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Erro ao carregar a imagem.');
    };

    img.src = url;
  }

  // --- Loupe Rendering ---
  function renderLoupe(px, py) {
    const size = loupeCanvas.width; // 160
    const zoom = state.zoom;
    // Odd grid size so there is always an exact center pixel
    let gridCount = Math.floor(size / zoom);
    if (gridCount % 2 === 0) gridCount = Math.max(3, gridCount - 1);
    const half = Math.floor(gridCount / 2);
    const cellSize = size / gridCount;

    loupeCtx.clearRect(0, 0, size, size);

    const startX = px - half;
    const startY = py - half;

    // Draw each pixel directly to avoid any browser interpolation
    for (let gy = 0; gy < gridCount; gy++) {
      for (let gx = 0; gx < gridCount; gx++) {
        const imgX = startX + gx;
        const imgY = startY + gy;
        const dx = gx * cellSize;
        const dy = gy * cellSize;

        if (imgX < 0 || imgY < 0 || imgX >= state.width || imgY >= state.height) {
          // Out-of-bounds checkerboard
          loupeCtx.fillStyle = (gx + gy) % 2 === 0 ? '#cbd5e1' : '#f1f5f9';
          loupeCtx.fillRect(dx, dy, Math.ceil(cellSize), Math.ceil(cellSize));
        } else {
          const [r, g, b, a] = sourceCtx.getImageData(imgX, imgY, 1, 1).data;
          if (a < 255) {
            loupeCtx.fillStyle = (gx + gy) % 2 === 0 ? '#d8dee9' : '#ffffff';
            loupeCtx.fillRect(dx, dy, Math.ceil(cellSize), Math.ceil(cellSize));
          }
          loupeCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
          loupeCtx.fillRect(dx, dy, Math.ceil(cellSize), Math.ceil(cellSize));
        }
      }
    }

    // Subtle pixel grid
    loupeCtx.strokeStyle = 'rgba(128, 128, 128, 0.25)';
    loupeCtx.lineWidth = 1;
    for (let i = 1; i < gridCount; i++) {
      const pos = Math.round(i * cellSize) + 0.5;
      loupeCtx.beginPath();
      loupeCtx.moveTo(pos, 0);
      loupeCtx.lineTo(pos, size);
      loupeCtx.stroke();

      loupeCtx.beginPath();
      loupeCtx.moveTo(0, pos);
      loupeCtx.lineTo(size, pos);
      loupeCtx.stroke();
    }

    // Center crosshair box around exact target pixel
    const cx = half * cellSize;
    const cy = half * cellSize;
    loupeCtx.strokeStyle = '#000000';
    loupeCtx.lineWidth = 2;
    loupeCtx.strokeRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1);

    loupeCtx.strokeStyle = '#ffffff';
    loupeCtx.lineWidth = 1.5;
    loupeCtx.strokeRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
  }

  function positionLoupe(clientX, clientY, isTouch) {
    const offsetY = isTouch ? -95 : 0;
    loupe.style.left = `${clientX}px`;
    loupe.style.top = `${clientY + offsetY}px`;
    loupe.classList.remove('hidden');
  }

  function hideLoupe() {
    loupe.classList.add('hidden');
  }

  function getCanvasCoordsFromClient(clientX, clientY) {
    const rect = displayCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    const x = Math.max(0, Math.min(state.width - 1, Math.floor(relX * state.width)));
    const y = Math.max(0, Math.min(state.height - 1, Math.floor(relY * state.height)));
    return { x, y };
  }

  // --- Inspector UI ---
  function updateInspector(color) {
    state.lockedColor = color;
    coordBadge.textContent = `X: ${color.x}, Y: ${color.y}`;
    currentSwatch.style.backgroundColor = `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a / 255})`;
    hexPrimary.textContent = color.hex;

    valHex.textContent = color.hex;
    valRgb.textContent = color.rgb;
    valHsl.textContent = color.hsl;

    if (color.a < 255) {
      alphaNotice.textContent = `Pixel semitransparente (Alfa: ${color.alphaPct}%)`;
      alphaNotice.classList.remove('hidden');
    } else {
      alphaNotice.classList.add('hidden');
    }

    copyButtons.forEach((btn) => {
      btn.disabled = false;
    });
    addPaletteBtn.disabled = false;
  }

  // --- Pointer Events on Canvas ---
  function handlePointerInspect(e, lock) {
    if (!state.hasImage) return;
    const coords = getCanvasCoordsFromClient(e.clientX, e.clientY);
    if (!coords) return;

    state.activePixel = coords;
    const color = getPixelColor(coords.x, coords.y);
    renderLoupe(coords.x, coords.y);
    loupeBadge.textContent = color.hex;
    positionLoupe(e.clientX, e.clientY, e.pointerType === 'touch');

    if (lock) {
      updateInspector(color);
    } else {
      // Live coordinate & preview badge update while hovering
      coordBadge.textContent = `X: ${color.x}, Y: ${color.y}`;
    }
  }

  displayCanvas.addEventListener('pointerenter', (e) => {
    handlePointerInspect(e, false);
  });

  displayCanvas.addEventListener('pointermove', (e) => {
    handlePointerInspect(e, false);
  });

  displayCanvas.addEventListener('pointerdown', (e) => {
    displayCanvas.focus();
    handlePointerInspect(e, true);
  });

  displayCanvas.addEventListener('pointerleave', () => {
    hideLoupe();
    if (state.lockedColor) {
      coordBadge.textContent = `X: ${state.lockedColor.x}, Y: ${state.lockedColor.y}`;
    }
  });

  // --- Keyboard Fine-Tuning (1px or 10px with Shift) ---
  displayCanvas.addEventListener('keydown', (e) => {
    if (!state.hasImage || !state.activePixel) return;
    const step = e.shiftKey ? 10 : 1;
    let dx = 0;
    let dy = 0;

    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;

    e.preventDefault();
    const nx = Math.max(0, Math.min(state.width - 1, state.activePixel.x + dx));
    const ny = Math.max(0, Math.min(state.height - 1, state.activePixel.y + dy));
    state.activePixel = { x: nx, y: ny };

    const color = getPixelColor(nx, ny);
    updateInspector(color);
    renderLoupe(nx, ny);
    loupeBadge.textContent = color.hex;

    // Position loupe over the corresponding pixel on screen
    const rect = displayCanvas.getBoundingClientRect();
    const screenX = rect.left + ((nx + 0.5) / state.width) * rect.width;
    const screenY = rect.top + ((ny + 0.5) / state.height) * rect.height;
    positionLoupe(screenX, screenY, false);
  });

  // --- Zoom Control ---
  zoomSelect.addEventListener('change', () => {
    state.zoom = Number(zoomSelect.value) || 16;
    if (state.hasImage && state.activePixel && !loupe.classList.contains('hidden')) {
      renderLoupe(state.activePixel.x, state.activePixel.y);
    }
  });

  // --- Copy Buttons ---
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copiado: ${text}`);
    } catch (_) {
      showToast('Não foi possível copiar automaticamente.');
    }
  }

  copyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const el = document.getElementById(targetId);
      if (el && el.textContent !== '—') {
        copyText(el.textContent);
      }
    });
  });

  // --- Palette Management ---
  function renderPalette() {
    paletteList.innerHTML = '';
    paletteCount.textContent = String(state.palette.length);
    clearPaletteBtn.disabled = state.palette.length === 0;
    paletteEmpty.classList.toggle('hidden', state.palette.length > 0);

    state.palette.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'palette-item';

      const left = document.createElement('div');
      left.className = 'palette-item-left';

      const dot = document.createElement('span');
      dot.className = 'palette-dot';
      dot.style.backgroundColor = item.rgb;

      const code = document.createElement('span');
      code.className = 'palette-code';
      code.textContent = item.hex;

      left.appendChild(dot);
      left.appendChild(code);

      const actions = document.createElement('div');
      actions.className = 'palette-actions';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'btn-copy';
      copyBtn.type = 'button';
      copyBtn.textContent = 'Copiar';
      copyBtn.addEventListener('click', () => copyText(item.hex));

      const removeBtn = document.createElement('button');
      removeBtn.className = 'palette-remove';
      removeBtn.type = 'button';
      removeBtn.title = 'Remover da paleta';
      removeBtn.setAttribute('aria-label', `Remover ${item.hex}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        state.palette.splice(index, 1);
        renderPalette();
      });

      actions.appendChild(copyBtn);
      actions.appendChild(removeBtn);

      li.appendChild(left);
      li.appendChild(actions);
      paletteList.appendChild(li);
    });
  }

  addPaletteBtn.addEventListener('click', () => {
    if (!state.lockedColor) return;
    const { hex, rgb } = state.lockedColor;
    if (state.palette.some((c) => c.hex === hex)) {
      showToast(`${hex} já está na paleta.`);
      return;
    }
    state.palette.unshift({ hex, rgb });
    renderPalette();
    showToast(`${hex} salvo na paleta!`);
  });

  clearPaletteBtn.addEventListener('click', () => {
    state.palette = [];
    renderPalette();
  });

  // --- Upload Triggers (File Input, Drag & Drop, Paste) ---
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadImageFile(file);
    fileInput.value = '';
  });

  dropUploadBtn.addEventListener('click', () => {
    fileInput.click();
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
    });
  });

  document.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadImageFile(file);
  });

  document.addEventListener('paste', (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          loadImageFile(file);
          break;
        }
      }
    }
  });

  // Initialize
  initTheme();
  renderPalette();
})();
