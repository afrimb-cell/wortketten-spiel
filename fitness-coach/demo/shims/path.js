const join = (...p) => p.filter(Boolean).join('/').replace(/\/+/g, '/');
const path = { join, resolve: join, dirname: (p) => String(p).split('/').slice(0, -1).join('/') || '/', basename: (p) => String(p).split('/').pop(), sep: '/' };
export default path;
export const { resolve, dirname, basename, sep } = path;
export { join };
