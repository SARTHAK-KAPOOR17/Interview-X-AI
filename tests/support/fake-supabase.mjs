/** A small in-memory stand-in for the parts of the Supabase client that the session code uses. */
export const database = { tables: {}, calls: [], fail: null };
export const resetDatabase = () => { database.tables = { interview_engine_sessions: new Map(), interview_session_private: new Map() }; database.calls = []; database.fail = null; };
resetDatabase();
const pause = () => new Promise((resolve) => setTimeout(resolve, 2));

class Query {
  constructor(table) { this.table = table; this.filters = []; this.action = "select"; }
  select() { return this; }
  insert(row) { this.action = "insert"; this.row = row; return this; }
  update(row) { this.action = "update"; this.row = row; return this; }
  upsert(row) { this.action = "upsert"; this.row = row; return this; }
  eq(column, value) { this.filters.push((row) => column === "updated_at" ? Date.parse(row[column]) === Date.parse(value) : row[column] === value); return this; }
  or(text) { const until = text.match(/locked_until\.lt\.(.+)$/)[1]; this.filters.push((row) => !row.locked_until || Date.parse(row.locked_until) < Date.parse(until)); return this; }
  maybeSingle() { return this; }
  then(resolve, reject) { return this.run().then(resolve, reject); }
  async run() {
    await pause();
    database.calls.push(`${this.action} ${this.table}`);
    const error = database.fail?.(this.action, this.table);
    if (error) return { data: null, error };
    const rows = database.tables[this.table];
    if (this.action === "insert" || this.action === "upsert") {
      if (this.action === "insert" && rows.has(this.row.session_id)) return { data: null, error: { code: "23505", message: "duplicate" } };
      rows.set(this.row.session_id, structuredClone({ ...rows.get(this.row.session_id), ...this.row }));
      return { data: null, error: null };
    }
    const row = [...rows.values()].find((item) => this.filters.every((test) => test(item)));
    if (row && this.action === "update") Object.assign(row, structuredClone(this.row));
    return { data: row ? structuredClone(row) : null, error: null };
  }
}
export const createAdminClient = () => ({ from: (table) => new Query(table) });
