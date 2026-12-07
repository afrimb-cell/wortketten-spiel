// node:fs-Ersatz: keine Dateien im Browser
const missing = () => { const e = new Error('ENOENT'); e.code = 'ENOENT'; throw e; };
const fs = { statSync: missing, readFileSync: missing, existsSync: () => false, mkdirSync: () => {}, writeFileSync: () => {} };
export default fs;
export const { statSync, readFileSync, existsSync, mkdirSync, writeFileSync } = fs;
