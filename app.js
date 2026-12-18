(() => {
  'use strict';

  // DOM Elements
  const htmlEl = document.documentElement;
  const dynamicFavicon = document.getElementById('dynamicFavicon');
  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = document.getElementById('themeLabel');

  const workspace = document.getElementById('workspace');
  const drawerToggleBtn = document.getElementById('drawerToggleBtn');
  const inspectorPanel = document.getElementById('inspectorPanel');
  const mobileSheetHandle = document.getElementById('mobileSheetHandle');
  const mobileSwatchMini = document.getElementById('mobileSwatchMini');
  const mobileHexMini = document.getElementById('mobileHexMini');

  const fileInput = document.getElementById('fileInput');
  const dropZone = document.getElementById('dropZone');
  const dropUploadBtn = document.getElementById('dropUploadBtn');
  const dragOverlay = document.getElementById('dragOverlay');
  const stageWrapper = document.getElementById('stageWrapper');
  const displayCanvas = document.getElementById('displayCanvas');
  const displayCtx = displayCanvas.getContext('2d', { willReadFrequently: true });

  const loupe = document.getElementById('loupe');
  const loupeCanvas = document.getElementById('loupeCanvas');
  const loupeCtx = loupeCanvas.getContext('2d');
  const loupeBadge = document.getElementById('loupeBadge');
  const zoomTrack = document.getElementById('zoomTrack');
  const zoomThumb = document.getElementById('zoomThumb');
  const zoomButtons = document.querySelectorAll('.segmented-btn');

  const imageMeta = document.getElementById('imageMeta');
  const coordBadge = document.getElementById('coordBadge');
  const swatchChecker = document.getElementById('swatchChecker');
  const currentSwatch = document.getElementById('currentSwatch');
  const hexPrimary = document.getElementById('hexPrimary');
  const alphaNotice = document.getElementById('alphaNotice');

  const valHex = document.getElementById('valHex');
  const valRgb = document.getElementById('valRgb');
  const valHsl = document.getElementById('valHsl');
  const copyButtons = document.querySelectorAll('.btn-copy');

  const addPaletteBtn = document.getElementById('addPaletteBtn');
  const clearPaletteBtn = document.getElementById('clearPaletteBtn');
  const exportToggleBtn = document.getElementById('exportToggleBtn');
  const exportDrawer = document.getElementById('exportDrawer');
  const exportOptions = document.querySelectorAll('.export-option');
  const paletteList = document.getElementById('paletteList');
  const paletteEmpty = document.getElementById('paletteEmpty');
  const paletteCount = document.getElementById('paletteCount');
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');

  // Offscreen canvas holding exact original image pixels
  const sourceCanvas = document.createElement('canvas');
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });

  // Application State
  const state = {
    hasImage: false,
    width: 0,
    height: 0,
    zoom: 16,
    activePixel: null,
    lockedColor: null,
    palette: [],
    toastTimer: null,
    dragCounter: 0,
    loupeVisible: false,
  };

  // --- Theme Management (Light by default) ---
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    htmlEl.setAttribute('data-theme', isDark ? 'dark' : 'light');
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

  // --- Dynamic Favicon Update ---
  function updateDynamicFavicon(hexColor) {
    if (!dynamicFavicon) return;
    const svg = `<svg width="21" height="21" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect x="2" y="2" width="60" height="60" rx="16" fill="#0F172A"/><path d="M40.5 40.5L52 52" stroke="#CBD5E1" stroke-width="6.5" stroke-linecap="round"/><circle cx="28" cy="28" r="15" fill="${hexColor}" stroke="#FFFFFF" stroke-width="3.5"/><rect x="23" y="23" width="10" height="10" rx="2" stroke="#FFFFFF" stroke-width="2"/></svg>`;
    dynamicFavicon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  // --- Toast Helper ---
  function showToast(message) {
    toastText.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 2300);
  }

  // --- Drawers & Accordions ---
  drawerToggleBtn.addEventListener('click', () => {
    const collapsed = workspace.classList.toggle('is-drawer-collapsed');
    drawerToggleBtn.setAttribute('aria-expanded', String(!collapsed));
    drawerToggleBtn.setAttribute(
      'aria-label',
      collapsed ? 'Expandir painel lateral' : 'Recolher painel lateral'
    );
  });

  mobileSheetHandle.addEventListener('click', () => {
    const open = inspectorPanel.classList.toggle('is-mobile-open');
    mobileSheetHandle.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('[data-accordion]').forEach((accordion) => {
    const trigger = accordion.querySelector('.accordion-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', () => {
      const isOpen = accordion.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });
  });

  // --- Segmented Zoom Control ---
  function setZoom(zoomValue, index) {
    state.zoom = zoomValue;
    zoomThumb.style.transform = `translateX(${index * 100}%)`;
    zoomButtons.forEach((btn, i) => {
      const active = i === index;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (state.hasImage && state.activePixel && state.loupeVisible) {
      renderLoupe(state.activePixel.x, state.activePixel.y);
    }
  }

  zoomButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      setZoom(Number(btn.dataset.zoom) || 16, index);
    });
  });

  // Initialize thumb position on 16x (index 1)
  setZoom(16, 1);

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

  function formatHsl(r, g, b, a = 255) {
    const { h, s, l } = rgbToHsl(r, g, b);
    if (a < 255) {
      const alphaFloat = Number((a / 255).toFixed(2));
      return `hsla(${h}, ${s}%, ${l}%, ${alphaFloat})`;
    }
    return `hsl(${h}, ${s}%, ${l}%)`;
  }

  function hexToHslString(hex) {
    if (typeof hex !== 'string') return '';
    const clean = hex.replace('#', '');
    if (clean.length !== 6 && clean.length !== 8) return '';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : 255;
    if ([r, g, b, a].some(Number.isNaN)) return '';
    return formatHsl(r, g, b, a);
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
    const hsl = formatHsl(r, g, b, a);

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

      sourceCanvas.width = w;
      sourceCanvas.height = h;
      sourceCtx.imageSmoothingEnabled = false;
      sourceCtx.clearRect(0, 0, w, h);
      sourceCtx.drawImage(img, 0, 0, w, h);

      displayCanvas.width = w;
      displayCanvas.height = h;
      displayCtx.imageSmoothingEnabled = false;
      displayCtx.clearRect(0, 0, w, h);
      displayCtx.drawImage(sourceCanvas, 0, 0);

      URL.revokeObjectURL(url);

      dropZone.classList.add('hidden');
      stageWrapper.classList.remove('hidden');
      imageMeta.textContent = `${file.name || 'Imagem'} • ${w} × ${h} px`;

      const centerColor = getPixelColor(state.activePixel.x, state.activePixel.y);
      updateInspector(centerColor, false);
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
    let gridCount = Math.floor(size / zoom);
    if (gridCount % 2 === 0) gridCount = Math.max(3, gridCount - 1);
    const half = Math.floor(gridCount / 2);
    const cellSize = size / gridCount;

    loupeCtx.clearRect(0, 0, size, size);

    const startX = px - half;
    const startY = py - half;

    const sx = Math.max(0, startX);
    const sy = Math.max(0, startY);
    const ex = Math.min(state.width, startX + gridCount);
    const ey = Math.min(state.height, startY + gridCount);
    const rw = ex - sx;
    const rh = ey - sy;
    const regionData = rw > 0 && rh > 0 ? sourceCtx.getImageData(sx, sy, rw, rh).data : null;

    for (let gy = 0; gy < gridCount; gy++) {
      for (let gx = 0; gx < gridCount; gx++) {
        const imgX = startX + gx;
        const imgY = startY + gy;
        const dx = gx * cellSize;
        const dy = gy * cellSize;

        if (!regionData || imgX < sx || imgY < sy || imgX >= ex || imgY >= ey) {
          loupeCtx.fillStyle = (gx + gy) % 2 === 0 ? '#cbd5e1' : '#f1f5f9';
          loupeCtx.fillRect(dx, dy, Math.ceil(cellSize), Math.ceil(cellSize));
        } else {
          const offset = ((imgY - sy) * rw + (imgX - sx)) * 4;
          const r = regionData[offset];
          const g = regionData[offset + 1];
          const b = regionData[offset + 2];
          const a = regionData[offset + 3];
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
    loupeCtx.strokeStyle = 'rgba(128, 128, 128, 0.24)';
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

    // Center crosshair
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
    const wasHidden = !state.loupeVisible;
    state.loupeVisible = true;
    loupe.classList.remove('hidden');
    if (wasHidden) {
      loupe.classList.remove('is-entering');
      void loupe.offsetWidth;
      loupe.classList.add('is-entering');
    }
    // GPU-accelerated positioning (no layout reflow)
    loupe.style.transform = `translate3d(${clientX}px, ${clientY + offsetY}px, 0) translate(-50%, -50%)`;
  }

  function hideLoupe() {
    state.loupeVisible = false;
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
  function updateAmbientAccent(color) {
    const alpha = Math.max(0.28, color.a / 255);
    htmlEl.style.setProperty(
      '--ambient-color',
      `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.45})`
    );
  }

  function updateInspector(color, animatePulse = true) {
    state.lockedColor = color;
    coordBadge.textContent = `X: ${color.x}, Y: ${color.y}`;
    const cssRgba = `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a / 255})`;
    currentSwatch.style.backgroundColor = cssRgba;
    mobileSwatchMini.style.backgroundColor = cssRgba;
    mobileHexMini.textContent = color.hex;
    hexPrimary.textContent = color.hex;

    valHex.textContent = color.hex;
    valRgb.textContent = color.rgb;
    valHsl.textContent = color.hsl;

    updateAmbientAccent(color);
    updateDynamicFavicon(color.hex.slice(0, 7));

    if (animatePulse) {
      swatchChecker.classList.remove('is-pulsing');
      void swatchChecker.offsetWidth;
      swatchChecker.classList.add('is-pulsing');
    }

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
    updateAmbientAccent(color);
    positionLoupe(e.clientX, e.clientY, e.pointerType === 'touch');

    if (lock) {
      updateInspector(color, true);
    } else {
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
      updateAmbientAccent(state.lockedColor);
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
    updateInspector(color, false);
    renderLoupe(nx, ny);
    loupeBadge.textContent = color.hex;

    const rect = displayCanvas.getBoundingClientRect();
    const screenX = rect.left + ((nx + 0.5) / state.width) * rect.width;
    const screenY = rect.top + ((ny + 0.5) / state.height) * rect.height;
    positionLoupe(screenX, screenY, false);
  });

  // --- Copy Buttons with Animated Check ---
  async function copyText(text, btnEl = null) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copiado: ${text}`);
      if (btnEl) {
        btnEl.classList.add('is-copied');
        const label = btnEl.querySelector('.copy-text');
        if (label) label.textContent = 'Copiado';
        setTimeout(() => {
          btnEl.classList.remove('is-copied');
          if (label) label.textContent = 'Copiar';
        }, 1500);
      }
    } catch (_) {
      showToast('Não foi possível copiar automaticamente.');
    }
  }

  copyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const el = document.getElementById(targetId);
      if (el && el.textContent !== '—') {
        copyText(el.textContent, btn);
      }
    });
  });

  // --- Palette Management & Export Drawer ---
  const PALETTE_STORAGE_KEY = 'lupa_palette';

  function savePalette() {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, JSON.stringify(state.palette));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function initPalette() {
    try {
      const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        state.palette = parsed.filter(
          (item) => item && typeof item.hex === 'string' && typeof item.rgb === 'string'
        );
      }
    } catch (_) {
      state.palette = [];
    }
  }

  function renderPalette() {
    paletteList.innerHTML = '';
    const count = state.palette.length;
    paletteCount.textContent = String(count);
    clearPaletteBtn.disabled = count === 0;
    exportToggleBtn.disabled = count === 0;
    if (count === 0) closeExportDrawer();
    paletteEmpty.classList.toggle('hidden', count > 0);

    state.palette.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'palette-item';

      const selectBtn = document.createElement('button');
      selectBtn.className = 'palette-item-select';
      selectBtn.type = 'button';
      selectBtn.title = `Carregar ${item.hex} no inspetor`;
      selectBtn.addEventListener('click', () => {
        if (item.raw) {
          updateInspector(item.raw, true);
          showToast(`Cor ${item.hex} carregada`);
        }
      });

      const dot = document.createElement('span');
      dot.className = 'palette-dot';
      dot.style.backgroundColor = item.rgb;

      const code = document.createElement('span');
      code.className = 'palette-code';
      code.textContent = item.hex;

      selectBtn.appendChild(dot);
      selectBtn.appendChild(code);

      const actions = document.createElement('div');
      actions.className = 'palette-actions';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'btn-copy';
      copyBtn.type = 'button';
      copyBtn.title = `Copiar ${item.hex}`;
      copyBtn.innerHTML = `
        <svg class="icon-xs icon-clip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
        <svg class="icon-xs icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <span class="copy-text">Copiar</span>
      `;
      copyBtn.addEventListener('click', () => copyText(item.hex, copyBtn));

      const removeBtn = document.createElement('button');
      removeBtn.className = 'palette-remove';
      removeBtn.type = 'button';
      removeBtn.title = 'Remover da paleta';
      removeBtn.setAttribute('aria-label', `Remover ${item.hex}`);
      removeBtn.innerHTML = `
        <svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      `;
      removeBtn.addEventListener('click', () => {
        if (li.classList.contains('is-removing')) return;
        li.classList.add('is-removing');
        setTimeout(() => {
          const idx = state.palette.indexOf(item);
          if (idx !== -1) {
            state.palette.splice(idx, 1);
            savePalette();
          }
          renderPalette();
        }, 180);
      });

      actions.appendChild(copyBtn);
      actions.appendChild(removeBtn);

      li.appendChild(selectBtn);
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
    state.palette.unshift({ hex, rgb, raw: { ...state.lockedColor } });
    savePalette();
    renderPalette();
    showToast(`${hex} salvo na paleta!`);
  });

  clearPaletteBtn.addEventListener('click', () => {
    state.palette = [];
    savePalette();
    renderPalette();
  });

  // Export Drawer
  function closeExportDrawer() {
    exportDrawer.classList.add('hidden');
    exportToggleBtn.setAttribute('aria-expanded', 'false');
  }

  exportToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = exportDrawer.classList.toggle('hidden');
    exportToggleBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  document.addEventListener('click', (e) => {
    if (!exportDrawer.contains(e.target) && e.target !== exportToggleBtn) {
      closeExportDrawer();
    }
  });

  exportOptions.forEach((opt) => {
    opt.addEventListener('click', () => {
      if (state.palette.length === 0) return;
      const mode = opt.dataset.export;
      let output = '';
      if (mode === 'css') {
        const vars = state.palette
          .map((c, i) => `  --color-${i + 1}: ${c.hex};`)
          .join('\n');
        output = `:root {\n${vars}\n}`;
      } else if (mode === 'json') {
        output = JSON.stringify(
          state.palette.map((c) => ({
            hex: c.hex,
            rgb: c.rgb,
            hsl: c.raw?.hsl || hexToHslString(c.hex),
          })),
          null,
          2
        );
      } else {
        output = state.palette.map((c) => c.hex).join('\n');
      }
      copyText(output);
      closeExportDrawer();
    });
  });

  // --- Upload Triggers (File Input, Global Drag & Drop, Paste) ---
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadImageFile(file);
    fileInput.value = '';
  });

  dropUploadBtn.addEventListener('click', () => {
    fileInput.click();
  });

  document.addEventListener('dragenter', (e) => {
    e.preventDefault();
    state.dragCounter++;
    dragOverlay.classList.remove('hidden');
  });

  document.addEventListener('dragover', (e) => {
    e.preventDefault();
  });

  document.addEventListener('dragleave', (e) => {
    e.preventDefault();
    state.dragCounter = Math.max(0, state.dragCounter - 1);
    if (state.dragCounter === 0) {
      dragOverlay.classList.add('hidden');
    }
  });

  document.addEventListener('drop', (e) => {
    e.preventDefault();
    state.dragCounter = 0;
    dragOverlay.classList.add('hidden');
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
  initPalette();
  renderPalette();
})();
