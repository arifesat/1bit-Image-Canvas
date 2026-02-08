(function () {
  const PIXEL_SIZE = 20;
  const MAX_SIZE = 256;
  const LANG_STORAGE = '1bit-canvas-lang';

  const translations = {
    en: {
      pageTitle: '1-Bit Image Canvas Editor',
      appTitle: '1-Bit Image Canvas Editor',
      language: 'Language',
      size: 'Size',
      width: 'Width',
      height: 'Height',
      apply: 'Apply',
      tools: 'Tools',
      invert: 'Invert',
      clear: 'Clear',
      decodeTitle: 'Decode (Hex → Canvas)',
      load: 'Load',
      hexOutput: 'Hex Output',
      binaryOutput: 'Binary Output',
      copy: 'Copy',
      copied: 'Copied!',
      enterHexData: 'Enter hex data.',
      byteCountMismatch: 'Byte count mismatch. Expected: {n} bytes.'
    },
    tr: {
      pageTitle: '1-Bit Görsel Tuval Düzenleyici',
      appTitle: '1-Bit Görsel Tuval Düzenleyici',
      language: 'Dil',
      size: 'Boyut',
      width: 'Genişlik',
      height: 'Yükseklik',
      apply: 'Uygula',
      tools: 'Araçlar',
      invert: 'Tersle',
      clear: 'Temizle',
      decodeTitle: 'Decode (Hex → Canvas)',
      load: 'Yükle',
      hexOutput: 'Hex Çıktı',
      binaryOutput: 'Binary Çıktı',
      copy: 'Kopyala',
      copied: 'Kopyalandı!',
      enterHexData: 'Hex verisi girin.',
      byteCountMismatch: 'Byte sayısı uyuşmuyor. Beklenen: {n} byte.'
    }
  };

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const colLabels = document.getElementById('colLabels');
  const rowLabels = document.getElementById('rowLabels');
  const inputWidth = document.getElementById('inputWidth');
  const inputHeight = document.getElementById('inputHeight');
  const btnApply = document.getElementById('btnApply');
  const btnInvert = document.getElementById('btnInvert');
  const btnClear = document.getElementById('btnClear');
  const inputHex = document.getElementById('inputHex');
  const decodeWidth = document.getElementById('decodeWidth');
  const decodeHeight = document.getElementById('decodeHeight');
  const btnDecode = document.getElementById('btnDecode');
  const outputHex = document.getElementById('outputHex');
  const outputBinary = document.getElementById('outputBinary');
  const btnCopyHex = document.getElementById('btnCopyHex');
  const btnCopyBinary = document.getElementById('btnCopyBinary');

  let width = 16;
  let height = 16;
  let data = [];
  let isDrawing = false;
  let modifiedThisStroke = new Set();
  let currentLang = (localStorage.getItem(LANG_STORAGE) || 'en').replace(/^tr$/i, 'tr') === 'tr' ? 'tr' : 'en';

  function t(key, subs) {
    const str = translations[currentLang][key] || translations.en[key] || key;
    if (subs && typeof subs.n !== 'undefined') return str.replace('{n}', subs.n);
    return str;
  }

  function applyLanguage() {
    document.documentElement.lang = currentLang === 'tr' ? 'tr' : 'en';
    document.title = t('pageTitle');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      if (translations[currentLang][key] !== undefined) el.textContent = translations[currentLang][key];
    });
    document.getElementById('langSelect').value = currentLang;
  }

  function initData() {
    data = [];
    for (let y = 0; y < height; y++) {
      data[y] = [];
      for (let x = 0; x < width; x++) {
        data[y][x] = 0;
      }
    }
  }

  function updateLabels() {
    document.documentElement.style.setProperty('--pixel-size', PIXEL_SIZE + 'px');
    document.documentElement.style.setProperty('--label-width', (String(height - 1).length * 7 + 10) + 'px');
    colLabels.innerHTML = '';
    for (let x = 0; x < width; x++) {
      const span = document.createElement('span');
      span.textContent = x;
      colLabels.appendChild(span);
    }
    rowLabels.innerHTML = '';
    for (let y = 0; y < height; y++) {
      const span = document.createElement('span');
      span.textContent = y;
      rowLabels.appendChild(span);
    }
  }

  function resizeCanvas() {
    const w = Math.min(Math.max(1, parseInt(inputWidth.value, 10) || 16), MAX_SIZE);
    const h = Math.min(Math.max(1, parseInt(inputHeight.value, 10) || 16), MAX_SIZE);
    width = w;
    height = h;
    inputWidth.value = w;
    inputHeight.value = h;
    initData();
    canvas.width = width * PIXEL_SIZE;
    canvas.height = height * PIXEL_SIZE;
    updateLabels();
    draw();
    updateOutput();
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[y][x]) {
          ctx.fillRect(x * PIXEL_SIZE, y * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
        }
      }
    }
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let i = 0; i <= width; i++) {
      ctx.beginPath();
      ctx.moveTo(i * PIXEL_SIZE, 0);
      ctx.lineTo(i * PIXEL_SIZE, canvas.height);
      ctx.stroke();
    }
    for (let i = 0; i <= height; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * PIXEL_SIZE);
      ctx.lineTo(canvas.width, i * PIXEL_SIZE);
      ctx.stroke();
    }
  }

  function getGridCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    const x = Math.floor((clientX - rect.left) * scaleX / PIXEL_SIZE);
    const y = Math.floor((clientY - rect.top) * scaleY / PIXEL_SIZE);
    return { x, y };
  }

  function setPixel(x, y, value) {
    if (x >= 0 && x < width && y >= 0 && y < height) {
      data[y][x] = value ? 1 : 0;
    }
  }

  function pixelKey(x, y) {
    return y * width + x;
  }

  function togglePixel(x, y, forceAllow) {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const key = pixelKey(x, y);
    if (!forceAllow && modifiedThisStroke.has(key)) return;
    modifiedThisStroke.add(key);
    data[y][x] = data[y][x] ? 0 : 1;
    draw();
    updateOutput();
  }

  function handlePointerDown(e) {
    e.preventDefault();
    const { x, y } = getGridCoords(e);
    isDrawing = true;
    modifiedThisStroke.clear();
    togglePixel(x, y, true);
  }

  function handlePointerMove(e) {
    if (!isDrawing) return;
    e.preventDefault();
    const { x, y } = getGridCoords(e);
    togglePixel(x, y, false);
  }

  function handlePointerUp(e) {
    e.preventDefault();
    isDrawing = false;
  }

  function invert() {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        data[y][x] = data[y][x] ? 0 : 1;
      }
    }
    draw();
    updateOutput();
  }

  function clearCanvas() {
    initData();
    draw();
    updateOutput();
  }

  function encodeHex() {
    const bytesPerRow = Math.ceil(width / 8);
    const hexBytes = [];
    for (let y = 0; y < height; y++) {
      for (let byteCol = 0; byteCol < bytesPerRow; byteCol++) {
        let byte = 0;
        for (let b = 0; b < 8; b++) {
          const x = byteCol * 8 + b;
          if (x < width && data[y][x]) byte |= (0x80 >> b);
        }
        hexBytes.push('0x' + byte.toString(16).padStart(2, '0').toUpperCase());
      }
    }
    return hexBytes.join(', ');
  }

  function encodeBinary() {
    const bytesPerRow = Math.ceil(width / 8);
    const lines = [];
    for (let y = 0; y < height; y++) {
      let line = '';
      for (let byteCol = 0; byteCol < bytesPerRow; byteCol++) {
        let byte = 0;
        for (let b = 0; b < 8; b++) {
          const x = byteCol * 8 + b;
          if (x < width && data[y][x]) byte |= (0x80 >> b);
        }
        line += byte.toString(2).padStart(8, '0');
      }
      lines.push(line);
    }
    return lines.join('\n');
  }

  function updateOutput() {
    outputHex.value = encodeHex();
    outputBinary.value = encodeBinary();
  }

  function decodeHex(hexStr, w, h) {
    const bytes = hexStr.match(/0x[0-9a-fA-F]+/g);
    if (!bytes) return false;
    const arr = bytes.map(s => parseInt(s, 16));
    const bytesPerRow = Math.ceil(w / 8);
    const expected = bytesPerRow * h;
    if (arr.length !== expected) return false;
    const newData = [];
    let idx = 0;
    for (let y = 0; y < h; y++) {
      newData[y] = [];
      for (let byteCol = 0; byteCol < bytesPerRow; byteCol++) {
        const b = arr[idx++];
        for (let i = 0; i < 8; i++) {
          const x = byteCol * 8 + i;
          if (x < w) newData[y][x] = (b & (0x80 >> i)) ? 1 : 0;
        }
      }
    }
    width = w;
    height = h;
    inputWidth.value = w;
    inputHeight.value = h;
    decodeWidth.value = w;
    decodeHeight.value = h;
    data = newData;
    canvas.width = width * PIXEL_SIZE;
    canvas.height = height * PIXEL_SIZE;
    updateLabels();
    draw();
    updateOutput();
    return true;
  }

  function doDecode() {
    const w = Math.min(Math.max(1, parseInt(decodeWidth.value, 10) || 16), MAX_SIZE);
    const h = Math.min(Math.max(1, parseInt(decodeHeight.value, 10) || 16), MAX_SIZE);
    const hexStr = inputHex.value.trim();
    if (!hexStr) {
      alert(t('enterHexData'));
      return;
    }
    if (!decodeHex(hexStr, w, h)) {
      const expected = Math.ceil(w / 8) * h;
      alert(t('byteCountMismatch', { n: expected }));
    }
  }

  function copyToClipboard(textareaId, btn) {
    const el = document.getElementById(textareaId);
    const text = el.value;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = t('copied');
        setTimeout(() => { btn.textContent = t('copy'); }, 1200);
      });
    } else {
      el.select();
      document.execCommand('copy');
      btn.textContent = t('copied');
      setTimeout(() => { btn.textContent = t('copy'); }, 1200);
    }
  }

  document.getElementById('langSelect').addEventListener('change', function () {
    currentLang = this.value === 'tr' ? 'tr' : 'en';
    localStorage.setItem(LANG_STORAGE, currentLang);
    applyLanguage();
  });

  btnApply.addEventListener('click', resizeCanvas);
  btnInvert.addEventListener('click', invert);
  btnClear.addEventListener('click', clearCanvas);
  btnDecode.addEventListener('click', doDecode);
  btnCopyHex.addEventListener('click', () => copyToClipboard('outputHex', btnCopyHex));
  btnCopyBinary.addEventListener('click', () => copyToClipboard('outputBinary', btnCopyBinary));

  canvas.addEventListener('mousedown', handlePointerDown);
  canvas.addEventListener('mousemove', handlePointerMove);
  canvas.addEventListener('mouseup', handlePointerUp);
  canvas.addEventListener('mouseleave', handlePointerUp);
  canvas.addEventListener('touchstart', handlePointerDown, { passive: false });
  canvas.addEventListener('touchmove', handlePointerMove, { passive: false });
  canvas.addEventListener('touchend', handlePointerUp, { passive: false });

  applyLanguage();
  resizeCanvas();
})();
