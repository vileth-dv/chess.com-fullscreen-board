// Fullscreen Board for Chess.com
// Resizes the board, shows the clocks and adds Resign, New Game and Game Review buttons.
// It never reads the position, suggests moves or plays.
(() => {
  if (window.__fsb) return;
  window.__fsb = true;

  const root = document.documentElement;
  let board = null, mode = null, S = 0, k = 1, left = 0;
  let btn, back, tip, clockTop, clockBottom, tipTimer, noTimer, end, newBtn, reviewBtn, resignBtn;
  let wide = false; // normal square board unless Shift+S was used
  try { wide = localStorage.getItem('fsb-stretch') === '1'; } catch {}
  const SIZES = [18, 26, 36, 13]; // clock sizes, Shift+C goes to the next one
  let size = 18;
  try { size = SIZES.find(s => s === +localStorage.getItem('fsb-clock')) || 18; } catch {}

  const el = (tag, id, cls) => {
    const e = document.createElement(tag);
    e.id = id;
    if (cls) e.className = cls;
    document.body.append(e);
    return e;
  };

  function findBoard() {
    let best = null, size = 250; // ignore small preview boards
    for (const b of document.querySelectorAll('wc-chess-board, chess-board')) {
      if (b.offsetWidth > size) { best = b; size = b.offsetWidth; }
    }
    return best;
  }

  function tag(b) {
    untag();
    board = b;
    b.setAttribute('data-fsb-board', '');
    for (let p = b.parentElement; p && p !== document.body; p = p.parentElement) p.setAttribute('data-fsb-up', '');
  }
  function untag() {
    if (board) {
      delete board.getBoundingClientRect;
      board.removeAttribute('data-fsb-board');
    }
    document.querySelectorAll('[data-fsb-up]').forEach(e => e.removeAttribute('data-fsb-up'));
    board = null;
  }

  function layout() {
    if (!mode || !board) return;
    const w = window.innerWidth, h = window.innerHeight;
    if (mode === 'wide') { S = h; k = w / h; left = 0; }
    else { S = Math.min(w, h); k = 1; left = Math.round((w - S) / 2); }
    root.style.setProperty('--fsb-s', S + 'px');
    root.style.setProperty('--fsb-k', k);
    root.style.setProperty('--fsb-x', left + 'px');
    root.toggleAttribute('data-fsb-tight', left < 160);
    // Chess.com expects a square board, so describe it as the square it was before widening.
    board.getBoundingClientRect = () => new DOMRect(left, 0, S, S);
  }

  function on() {
    const b = findBoard();
    if (!b) return;
    mode = wide ? 'wide' : 'square';
    tag(b);
    root.setAttribute('data-fsb', mode);
    layout();
    clocks();
    if (!document.fullscreenElement && root.requestFullscreen) root.requestFullscreen().catch(() => {});
    root.style.setProperty('--fsb-clock', size + 'px');
    say('Esc = exit   ·   Shift+S = stretch   ·   Shift+C = clock size');
    clearTimeout(noTimer);
    noTimer = setTimeout(() => {
      if (mode && !document.querySelector('.fsb-clock.has') && /^\/(play|game)\b/.test(location.pathname)) {
        say('No clocks found in this game. Playing a bot? Pick a time in Options before you press Play.', 8000);
      }
    }, 2600);
    settle();
  }
  function off() {
    if (!mode) return;
    mode = null; k = 1;
    root.removeAttribute('data-fsb');
    root.removeAttribute('data-fsb-tight');
    for (const v of ['--fsb-s', '--fsb-k', '--fsb-x', '--fsb-clock']) root.style.removeProperty(v);
    untag();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    settle();
  }
  function swap() {
    wide = !wide;
    try { localStorage.setItem('fsb-stretch', wide ? '1' : '0'); } catch {}
    mode = wide ? 'wide' : 'square';
    root.setAttribute('data-fsb', mode);
    layout();
    say(wide ? 'Stretched: fills the whole screen' : 'Normal board');
    settle();
  }
  // Let chess.com notice the new size.
  let settling = false;
  function settle() {
    requestAnimationFrame(() => { settling = true; window.dispatchEvent(new Event('resize')); settling = false; });
  }

  function resizeClocks() {
    size = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length];
    try { localStorage.setItem('fsb-clock', size); } catch {}
    root.style.setProperty('--fsb-clock', size + 'px');
  }

  function say(text, ms = 2500) {
    tip.textContent = text;
    tip.classList.add('show');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => tip.classList.remove('show'), ms);
  }

  // On the stretched board, convert the mouse position back to the square board's coordinates.
  function fixPointer(e) {
    if (mode !== 'wide' || k === 1 || !board || !e.isTrusted) return;
    if (!(e.target instanceof Node) || !board.contains(e.target)) return;
    const x = left + (e.clientX - left) / k, y = e.clientY;
    const set = (name, value) => Object.defineProperty(e, name, { value, configurable: true });
    set('clientX', x); set('x', x); set('pageX', x + window.scrollX);
    set('offsetX', x - left); set('offsetY', y);
  }
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerover', 'mousedown', 'mousemove',
    'mouseup', 'mouseover', 'click', 'dblclick', 'contextmenu', 'auxclick']) {
    window.addEventListener(t, fixPointer, { capture: true, passive: true });
  }

  // Clocks: chess.com names them differently in live games, bot games, etc., so look for the time itself.
  const TIME = /^\d+:\d{2}(:\d{2})?([.,]\d+)?$/;
  const seen = { top: ['', 0], bottom: ['', 0] }; // last text, and when it last changed
  function findTime(side) {
    for (const row of document.querySelectorAll(`.clock-component.clock-${side}, #board-layout-player-${side}, .board-layout-${side}`)) {
      for (const e of row.querySelectorAll('*')) {
        if (!e.childElementCount && TIME.test(e.textContent.trim())) return e;
      }
    }
    return null;
  }
  function clocks() {
    const pair = [['top', clockTop, findTime('top')], ['bottom', clockBottom, findTime('bottom')]];
    for (const [side, out, e] of pair) {
      const t = e ? e.textContent.trim() : '';
      out.classList.toggle('has', !!t);
      if (t === seen[side][0]) continue;
      seen[side] = [t, seen[side][0] ? performance.now() : 0];
      out.textContent = t;
    }
    // Whose turn: use chess.com's own marker if there is one, otherwise the clock that ticked last.
    const marked = document.querySelector('.clock-player-turn');
    for (const [side, out, e] of pair) {
      const other = side === 'top' ? 'bottom' : 'top';
      out.classList.toggle('turn', marked ? !!e && marked.contains(e) : seen[side][1] > seen[other][1]);
    }
  }

  // End of a game: find chess.com's own buttons, so ours press the real thing.
  const isBot = () => /^\/play\/computer/.test(location.pathname);
  function findReview() {
    const links = document.querySelectorAll('.game-over-modal-shell-buttons > a[href], .game-review-buttons-component a[href], .quick-analysis-wrapper-fullRow a[href]');
    return [...links].find(a => /^\/analysis\//.test(a.pathname)) || null;
  }
  function findNew() {
    if (isBot()) { // the last button there is a fresh game with the same bot
      const b = document.querySelectorAll('.quick-analysis-wrapper-splitRow button, .game-over-secondary-actions-row-component button');
      return b[b.length - 1] || null;
    }
    const list = document.querySelectorAll('.new-game-buttons-buttons > button, .game-over-secondary-actions-row-component > button');
    return [...list].find(b => !b.closest('[class*="incoming-rematch"]') &&
      !/rematch|accept|decline/i.test(b.getAttribute('aria-label') || b.textContent)) || null;
  }
  function endButtons() {
    const n = findNew(), v = findReview();
    end.classList.toggle('show', !!(n || v));
    newBtn.hidden = !n;
    reviewBtn.hidden = !v;
    if (!n) return;
    // While chess.com is searching, its button turns into a bare X that cancels.
    const label = n.textContent.trim() ? 'New Game' : 'Searching… click to cancel';
    if (newBtn.textContent !== label) newBtn.textContent = label;
    newBtn.disabled = n.disabled;
  }
  function newGame() {
    newBtn.blur();
    const n = findNew();
    if (!n) return;
    const cancel = !n.textContent.trim();
    n.click();
    if (!isBot()) say(cancel ? 'Search cancelled' : 'Looking for an opponent…', 4000);
  }
  function review() {
    const a = findReview();
    if (!a) return;
    off(); // the review needs chess.com's normal page
    a.click();
  }

  // Resign (chess.com calls it Abort in the first moves). First click asks, second click does it.
  let armed = null, armedAt = 0;
  function findResign() {
    const list = document.querySelectorAll('button.resign-button-component, button[aria-label="Resign"], button[aria-label="Abort"]');
    return [...list].find(b => !b.closest('.cc-confirmation-popover-buttons')) || null;
  }
  const nameOf = b => (b.getAttribute('aria-label') || b.textContent).trim();
  function resignButton() {
    const b = findNew() || findReview() ? null : findResign();
    const name = b ? nameOf(b) : null;
    // Never let a "yes" to Abort turn into a Resign, or carry over to another game.
    if (armed && (armed !== name || performance.now() - armedAt > 4000)) armed = null;
    resignBtn.classList.toggle('show', !!b);
    resignBtn.classList.toggle('sure', !!armed);
    if (!b) return;
    resignBtn.disabled = b.disabled || /disabled/.test(b.className);
    const word = armed ? `${name}? Click again` : name;
    if (resignBtn.lastChild.textContent !== word) resignBtn.lastChild.textContent = word;
  }
  async function resign() {
    resignBtn.blur();
    const b = findResign();
    if (!b) return;
    const name = nameOf(b), now = performance.now();
    if (armed !== name) { armed = name; armedAt = now; resignButton(); return; }
    if (now - armedAt < 350) return; // a double-click is not a yes
    armed = null;
    b.click();
    // Chess.com may ask "Are you sure?" itself. You already said yes, so answer that.
    for (let i = 0; i < 20; i++) {
      await new Promise(done => setTimeout(done, 100));
      const yes = [...document.querySelectorAll('.cc-confirmation-popover-buttons button')].find(x => x.textContent.trim() === name);
      if (yes) { yes.click(); return; }
      if (!findResign()) return;
    }
    say(`That didn't work. Press Esc and use chess.com's own ${name} button.`, 5000);
  }

  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    const t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    if (e.shiftKey && e.code === 'KeyF') { e.preventDefault(); mode ? off() : on(); }
    else if (e.shiftKey && e.code === 'KeyS' && mode) { e.preventDefault(); swap(); }
    else if (e.shiftKey && e.code === 'KeyC' && mode) { e.preventDefault(); resizeClocks(); }
    else if (e.key === 'Escape' && mode && !document.fullscreenElement) off();
  }, true);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) off(); else layout(); });
  window.addEventListener('resize', () => { if (!settling) layout(); }, true);

  function start() {
    back = el('div', 'fsb-back');
    clockTop = el('div', 'fsb-clock-top', 'fsb-clock');
    clockBottom = el('div', 'fsb-clock-bottom', 'fsb-clock');
    tip = el('div', 'fsb-tip');
    end = el('div', 'fsb-end');
    reviewBtn = el('button', 'fsb-review');
    reviewBtn.textContent = 'Game Review';
    reviewBtn.addEventListener('click', review);
    newBtn = el('button', 'fsb-new');
    newBtn.textContent = 'New Game';
    newBtn.addEventListener('click', newGame);
    end.append(reviewBtn, newBtn);
    reviewBtn.type = newBtn.type = 'button';
    resignBtn = el('button', 'fsb-resign');
    resignBtn.type = 'button';
    const word = document.createElement('span');
    word.className = 'fsb-word';
    resignBtn.append('⚑ ', word);
    resignBtn.addEventListener('click', resign);
    btn = el('button', 'fsb-btn');
    btn.type = 'button';
    btn.textContent = '⛶ Full screen board';
    btn.title = 'Shift+F';
    btn.hidden = true;
    btn.addEventListener('click', () => { btn.blur(); on(); });
    setInterval(() => {
      if (!mode) {
        // On review pages the button would cover "Start Review". Shift+F still works there.
        btn.hidden = !findBoard() || /^\/analysis\b/.test(location.pathname);
        return;
      }
      if (!board.isConnected) { // chess.com swapped the board, e.g. for a new game
        const b = findBoard();
        if (b) { tag(b); layout(); settle(); } else off();
      }
    }, 700);
    setInterval(() => { if (mode) { clocks(); endButtons(); resignButton(); } }, 100);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
