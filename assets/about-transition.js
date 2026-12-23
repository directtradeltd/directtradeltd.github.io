(() => {
  const about = '/about-us';
  const destinations = new Set([
    '/deniz-aktan',
    '/company-information',
    '/organization-chart',
    '/document-portal'
  ]);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function path(entry) {
    if (!entry?.url) return null;
    const url = new URL(entry.url);
    return url.origin === location.origin ? url.pathname.replace(/\/$/, '') : null;
  }

  function scopeTransition(event, activation) {
    const from = path(activation?.from);
    const to = path(activation?.entry);
    const isHomeToAbout = from === '' && to === about;
    const isAboutTransition =
      isHomeToAbout ||
      (from === about && destinations.has(to)) ||
      (to === about && destinations.has(from));

    if (event.type === 'pagereveal') {
      const style = document.documentElement.style;
      if (event.viewTransition && isHomeToAbout && !reducedMotion.matches) {
        style.setProperty('--about-transition-duration', '450ms');
      } else {
        style.removeProperty('--about-transition-duration');
      }
    }

    if (!isAboutTransition || reducedMotion.matches) {
      event.viewTransition?.skipTransition();
    }
  }

  addEventListener('pageswap', event => scopeTransition(event, event.activation));
  addEventListener('pagereveal', event => scopeTransition(event, window.navigation?.activation));
})();
