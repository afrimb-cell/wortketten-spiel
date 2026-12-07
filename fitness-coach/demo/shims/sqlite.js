// node:sqlite-Ersatz auf Basis von sql.js (SQLite als WebAssembly bzw. asm.js)
let SQL = null;
export const setSqlJs = (s) => { SQL = s; };
let current = null;
let initial = null;
export const setInitialBytes = (b) => { initial = b; };
export const currentDb = () => current;

const norm = (params) => params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));

class Statement {
  constructor(db, sql) { this.db = db; this.sql = sql; }
  _each(params, fn) {
    const st = this.db.raw.prepare(this.sql);
    try {
      st.bind(norm(params));
      while (st.step()) if (fn(st.getAsObject()) === false) break;
    } finally { st.free(); }
  }
  get(...params) { let row; this._each(params, (r) => { row = r; return false; }); return row; }
  all(...params) { const rows = []; this._each(params, (r) => { rows.push(r); }); return rows; }
  run(...params) {
    this.db.raw.run(this.sql, norm(params));
    this.db.dirty = true;
    const changes = this.db.raw.getRowsModified();
    const id = this.db.raw.exec('SELECT last_insert_rowid()')[0].values[0][0];
    return { changes, lastInsertRowid: id };
  }
}

export class DatabaseSync {
  constructor(file, bytes) {
    this.raw = new SQL.Database(bytes || initial || undefined);
    initial = null;
    this.dirty = false;
    current = this;
  }
  exec(sql) { this.raw.exec(sql.replace(/PRAGMA journal_mode\s*=\s*WAL;?/i, '')); this.dirty = true; }
  prepare(sql) { return new Statement(this, sql); }
  export() { return this.raw.export(); }
}
export default { DatabaseSync };
