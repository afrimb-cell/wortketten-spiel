// Minimaler Express-Ersatz für den Browser: Router mit get/post/put/delete/use, Pfadparametern und Fehler-Middleware
function compile(path) {
  if (path instanceof RegExp) return { re: path, keys: [] };
  const keys = [];
  const re = new RegExp('^' + path.replace(/[.+*?^${}()|[\]\\]/g, '\\$&').replace(/\/:([A-Za-z_]\w*)/g, (m, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  return { re, keys };
}

function Router() {
  const stack = [];
  const add = (method) => (path, ...handlers) => {
    const { re, keys } = compile(path);
    for (const h of handlers) stack.push({ method, re, keys, h });
    return r;
  };
  const r = {
    get: add('GET'), post: add('POST'), put: add('PUT'), delete: add('DELETE'),
    use(pathOrFn, ...rest) {
      const fns = typeof pathOrFn === 'function' ? [pathOrFn, ...rest] : rest;
      for (const h of fns) stack.push({ method: '*', re: null, keys: [], h });
      return r;
    },
    handle(req, res, done) {
      let i = 0;
      const next = (err) => {
        while (i < stack.length) {
          const l = stack[i++];
          if (l.method !== '*' && l.method !== req.method) continue;
          let m = null;
          if (l.re) { m = l.re.exec(req.path); if (!m) continue; }
          const isErr = l.h.length === 4;
          if (err ? !isErr : isErr) continue;
          if (m) req.params = Object.fromEntries(l.keys.map((k, j) => [k, decodeURIComponent(m[j + 1])]));
          try {
            const out = err ? l.h(err, req, res, next) : l.h(req, res, next);
            if (out && typeof out.catch === 'function') out.catch(next);
          } catch (e) { next(e); }
          return;
        }
        done(err);
      };
      next();
    },
  };
  return r;
}

const express = () => { throw new Error('Nicht verfügbar in der Demo'); };
express.Router = Router;
express.json = () => (req, res, next) => next();
export default express;
export { Router };
