(() => {
  const indicators = [...document.querySelectorAll('.footer-network-indicator')];
  if (!indicators.length) return;

  const labels = {
    ok: 'Internet connection available',
    slow: 'Slow connection to Direct Trade',
    off: 'Internet connection unavailable',
    unreachable: 'Direct Trade connection unavailable'
  };
  let measurement = 0;

  function showState(state, blinkPeriod) {
    for (const icon of indicators) {
      icon.dataset.net = state;
      icon.setAttribute('aria-label', labels[state]);
      if (blinkPeriod) icon.style.setProperty('--lb', blinkPeriod.toFixed(2) + 's');
    }
  }

  function offline() {
    measurement++;
    showState('off');
  }

  async function measure() {
    if (!navigator.onLine) {
      offline();
      return;
    }

    const attempt = ++measurement;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const start = performance.now();
    try {
      const response = await fetch('/assets/speed-probe.bin', {
        cache: 'no-store',
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Connection test failed');
      const latency = performance.now() - start;
      const payload = await response.arrayBuffer();
      if (attempt !== measurement) return;

      const seconds = Math.max((performance.now() - start) / 1000, .001);
      const mbps = payload.byteLength * 8 / 1e6 / seconds;
      const blinkPeriod = Math.min(2.6, Math.max(.7, 2.6 / (1 + Math.log10(1 + mbps))));
      showState(mbps < 1.5 || latency > 400 ? 'slow' : 'ok', blinkPeriod);
    } catch {
      if (attempt === measurement) showState(navigator.onLine ? 'unreachable' : 'off');
    } finally {
      clearTimeout(timeout);
    }
  }

  window.addEventListener('offline', offline);
  window.addEventListener('online', measure);
  measure();
})();
