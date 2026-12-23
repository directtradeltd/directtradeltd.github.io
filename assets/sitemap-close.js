(() => {
  const close = document.querySelector('.sitemap-close');
  const referrer = document.referrer ? new URL(document.referrer) : null;
  if (!close || !referrer || referrer.origin !== location.origin) return;
  if (referrer.pathname.replace(/\/(?:index\.html)?$/, '') === '/sitemap') return;

  close.href = referrer.href;
  close.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(window.navigation?.canGoBack ?? history.length > 1)) return;
    event.preventDefault();
    history.back();
  });
})();
