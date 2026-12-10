// Hash routing (#/checklist/randys-wish-list) so the app needs no server
// rewrites and works unchanged under / and /staging/.

export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { name: parts[0] || 'home', params: parts.slice(1), query: new URLSearchParams(query) };
}

export function href(...parts) {
  return `#/${parts.map(encodeURIComponent).join('/')}`;
}

export function go(...parts) {
  location.hash = href(...parts);
}

export function onRoute(fn) {
  window.addEventListener('hashchange', () => fn(parseHash()));
  fn(parseHash());
}
