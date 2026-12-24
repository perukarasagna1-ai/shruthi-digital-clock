(() => {
  const STORAGE_KEY = 'chrono_clock_settings_v1';

  const PRESET_ACCENTS = {
    midnight: '#38bdf8',
    aurora: '#34d399',
    amber: '#fbbf24',
    rose: '#fb7185',
    cyber: '#c084fc',
    daylight: '#2563eb',
  };

  const DEFAULT_STATE = {
    is24Hour: false,
    theme: 'midnight',
    customAccent: null,
    font: 'modern',
    pulse: true,
  };

  const els = {
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds'),
    ampm: document.getElementById('ampm'),
    periodCol: document.getElementById('periodCol'),
    colon1: document.getElementById('colon1'),
    colon2: document.getElementById('colon2'),
    secondsProgress: document.getElementById('secondsProgress'),
    weekday: document.getElementById('weekday'),
    fullDate: document.getElementById('fullDate'),
    dayOfYear: document.getElementById('dayOfYear'),
    weekNumber: document.getElementById('weekNumber'),
    timezoneLabel: document.getElementById('timezoneLabel'),
    btn12h: document.getElementById('btn12h'),
    btn24h: document.getElementById('btn24h'),
    themeDrawerBtn: document.getElementById('themeDrawerBtn'),
    themePanel: document.getElementById('themePanel'),
    resetThemeBtn: document.getElementById('resetThemeBtn'),
    presetChips: document.querySelectorAll('[data-theme-preset]'),
    accentPicker: document.getElementById('accentPicker'),
    accentHex: document.getElementById('accentHex'),
    fontBtns: document.querySelectorAll('[data-font]'),
    pulseToggle: document.getElementById('pulseToggle'),
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function saveSettings(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors in restricted file:// environments
    }
  }

  let state = loadSettings();

  function pad(num) {
    return String(num).padStart(2, '0');
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getContrastColor(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? '#06101c' : '#ffffff';
  }

  function getDayOfYear(date) {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date - start + (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60000;
    return Math.floor(diff / 86400000);
  }

  function getISOWeek(date) {
    const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    return Math.ceil(((tmp - yearStart) / 86400000 + 1) / 7);
  }

  function applyTheme() {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.theme);
    root.setAttribute('data-font', state.font);

    const activeAccent = state.customAccent || PRESET_ACCENTS[state.theme] || PRESET_ACCENTS.midnight;

    if (state.customAccent) {
      root.style.setProperty('--accent', activeAccent);
      root.style.setProperty('--accent-contrast', getContrastColor(activeAccent));
      root.style.setProperty('--accent-soft', hexToRgba(activeAccent, 0.16));
      root.style.setProperty('--accent-glow', hexToRgba(activeAccent, 0.36));
      root.style.setProperty('--orb-1', hexToRgba(activeAccent, 0.24));
    } else {
      root.style.removeProperty('--accent');
      root.style.setProperty('--accent-contrast', getContrastColor(activeAccent));
      root.style.removeProperty('--accent-soft');
      root.style.removeProperty('--accent-glow');
      root.style.removeProperty('--orb-1');
    }

    els.accentPicker.value = activeAccent;
    els.accentHex.textContent = activeAccent.toUpperCase();

    els.presetChips.forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.themePreset === state.theme);
    });

    els.fontBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.font === state.font));
    });

    els.pulseToggle.setAttribute('aria-pressed', String(state.pulse));
    els.pulseToggle.querySelector('.toggle-text').textContent = state.pulse ? 'On' : 'Off';
    if (!state.pulse) {
      els.colon1.classList.remove('dim');
      els.colon2.classList.remove('dim');
    }
  }

  function applyFormatUI() {
    els.btn12h.setAttribute('aria-pressed', String(!state.is24Hour));
    els.btn24h.setAttribute('aria-pressed', String(state.is24Hour));
    els.periodCol.classList.toggle('hidden', state.is24Hour);
  }

  function updateClock() {
    const now = new Date();
    let hrs = now.getHours();
    const mins = now.getMinutes();
    const secs = now.getSeconds();

    if (!state.is24Hour) {
      const period = hrs >= 12 ? 'PM' : 'AM';
      hrs = hrs % 12 || 12;
      els.ampm.textContent = period;
    }

    els.hours.textContent = pad(hrs);
    els.minutes.textContent = pad(mins);
    els.seconds.textContent = pad(secs);

    const progressPct = ((secs + 1) / 60) * 100;
    els.secondsProgress.style.width = `${progressPct}%`;

    if (state.pulse) {
      const dim = secs % 2 === 1;
      els.colon1.classList.toggle('dim', dim);
      els.colon2.classList.toggle('dim', dim);
    }

    els.weekday.textContent = now.toLocaleDateString(undefined, { weekday: 'long' });
    els.fullDate.textContent = now.toLocaleDateString(undefined, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    els.dayOfYear.textContent = `Day ${getDayOfYear(now)}`;
    els.weekNumber.textContent = `Week ${getISOWeek(now)}`;
  }

  function scheduleNextTick() {
    updateClock();
    const msUntilNextSecond = 1000 - (Date.now() % 1000);
    setTimeout(scheduleNextTick, msUntilNextSecond + 5);
  }

  function setTimezoneBadge() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        els.timezoneLabel.textContent = tz.replace(/_/g, ' ');
      }
    } catch {
      els.timezoneLabel.textContent = 'Local';
    }
  }

  // Event Listeners
  els.btn12h.addEventListener('click', () => {
    state.is24Hour = false;
    saveSettings(state);
    applyFormatUI();
    updateClock();
  });

  els.btn24h.addEventListener('click', () => {
    state.is24Hour = true;
    saveSettings(state);
    applyFormatUI();
    updateClock();
  });

  els.themeDrawerBtn.addEventListener('click', () => {
    const isHidden = els.themePanel.hasAttribute('hidden');
    if (isHidden) {
      els.themePanel.removeAttribute('hidden');
      els.themeDrawerBtn.setAttribute('aria-expanded', 'true');
    } else {
      els.themePanel.setAttribute('hidden', '');
      els.themeDrawerBtn.setAttribute('aria-expanded', 'false');
    }
  });

  els.presetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.theme = chip.dataset.themePreset;
      state.customAccent = null;
      saveSettings(state);
      applyTheme();
    });
  });

  els.accentPicker.addEventListener('input', (event) => {
    state.customAccent = event.target.value;
    saveSettings(state);
    applyTheme();
  });

  els.fontBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.font = btn.dataset.font;
      saveSettings(state);
      applyTheme();
    });
  });

  els.pulseToggle.addEventListener('click', () => {
    state.pulse = !state.pulse;
    saveSettings(state);
    applyTheme();
  });

  els.resetThemeBtn.addEventListener('click', () => {
    state = { ...DEFAULT_STATE, is24Hour: state.is24Hour };
    saveSettings(state);
    applyTheme();
  });

  // Init
  setTimezoneBadge();
  applyTheme();
  applyFormatUI();
  scheduleNextTick();
})();
