// LimpiaReposts — quita reposts de TikTok en lotes con pausas.
(() => {
  if (window.__limpiaReposts) return;
  window.__limpiaReposts = true;

  const CFG = {
    batchSize: 100,            // reposts por lote
    batchPauseMs: 3 * 60_000,  // pausa entre lotes: 3 minutos
    minDelayMs: 1500,          // retardo aleatorio entre acciones
    maxDelayMs: 4500,
    maxMisses: 5,              // intentos fallidos seguidos antes de detenerse
  };

  // Todo lo que depende del HTML de TikTok vive aquí, para ajustarlo fácil.
  const SEL = {
    repostTab: '[data-e2e="repost-tab"], [data-e2e="reposts-tab"]',
    gridItem: '[data-e2e="user-repost-item"] a, [data-e2e="user-post-item"] a',
    nextVideo: '[data-e2e="arrow-right"], button[aria-label*="next" i], button[aria-label*="siguiente" i]',
    // Verificado en TikTok web (es): <a data-e2e="video-share-repost">.
    repostBtn: '[data-e2e="video-share-repost"]',
    // aria-label cuando el repost está activo y se puede quitar.
    activeLabel: /eliminar la publicaci|remove repost|undo repost|quitar|deshacer/i,
  };

  const state = {
    running: false,
    phase: 'idle', // idle | working | waiting | done | error
    removed: 0,
    batchCount: 0,
    waitLeft: 0,
    msg: 'Listo. Abre la pestaña Reposts de tu perfil y pulsa Iniciar.',
  };

  let loopActive = false; // impide dos bucles a la vez (Detener + Iniciar rápido)

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = () => CFG.minDelayMs + Math.random() * (CFG.maxDelayMs - CFG.minDelayMs);
  const humanDelay = () => sleep(rand());

  function findRepostButton() {
    return [...document.querySelectorAll(SEL.repostBtn)].find((b) => b.offsetParent !== null) || null;
  }

  function isActive(btn) {
    return SEL.activeLabel.test(btn.getAttribute('aria-label') || '');
  }

  function videoOpen() {
    return !!findRepostButton() && /\/(video|photo)\//.test(location.href);
  }

  async function openFirstItem() {
    const tab = document.querySelector(SEL.repostTab);
    if (tab && tab.getAttribute('aria-selected') !== 'true') {
      tab.click();
      await sleep(2000);
    }
    const first = document.querySelector(SEL.gridItem);
    if (!first) return false;
    first.click();
    await sleep(2500);
    return true;
  }

  async function goNext() {
    const next = document.querySelector(SEL.nextVideo);
    if (next) {
      next.click();
    } else {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, bubbles: true }));
    }
    await sleep(1200);
  }

  async function waitBatchPause() {
    state.phase = 'waiting';
    const end = Date.now() + CFG.batchPauseMs;
    while (state.running && Date.now() < end) {
      state.waitLeft = Math.ceil((end - Date.now()) / 1000);
      state.msg = `Lote de ${CFG.batchSize} completo. Continúa en ${state.waitLeft}s…`;
      await sleep(500);
    }
    state.waitLeft = 0;
    // Si se detuvo a mitad de la pausa, el lote sigue lleno y la pausa se repite.
    if (state.running) state.batchCount = 0;
  }

  async function run() {
    state.running = true;
    state.phase = 'working';
    let misses = 0;

    if (!videoOpen()) {
      state.msg = 'Abriendo el primer repost…';
      if (!(await openFirstItem())) {
        state.phase = 'error';
        state.running = false;
        state.msg = 'No encontré reposts. Abre tu perfil → pestaña Reposts.';
        return;
      }
    }

    while (state.running) {
      if (state.batchCount >= CFG.batchSize) {
        await waitBatchPause();
        if (!state.running) break;
        state.phase = 'working';
      }

      const btn = findRepostButton();
      if (btn && isActive(btn)) {
        btn.click();
        state.removed++;
        state.batchCount++;
        misses = 0;
        state.msg = `Quitados: ${state.removed} (lote ${state.batchCount}/${CFG.batchSize})`;
      } else {
        misses++;
        state.msg = `Sin botón de repost activo (${misses}/${CFG.maxMisses})…`;
        if (misses >= CFG.maxMisses) {
          state.phase = 'done';
          state.running = false;
          state.msg = `Terminado. Quitados: ${state.removed}.`;
          return;
        }
      }

      await humanDelay();
      await goNext();
      await humanDelay();
    }

    if (state.phase !== 'done') {
      state.phase = 'idle';
      state.msg = `Detenido. Quitados: ${state.removed}.`;
    }
  }

  chrome.runtime.onMessage.addListener((req, _sender, reply) => {
    if (req.cmd === 'start' && !state.running) {
      if (loopActive) {
        state.running = true; // el bucle anterior sigue vivo: lo reanuda
        state.phase = 'working';
      } else {
        loopActive = true;
        run().finally(() => { loopActive = false; });
      }
    }
    if (req.cmd === 'stop') state.running = false;
    reply({ ...state, batchSize: CFG.batchSize });
  });
})();
