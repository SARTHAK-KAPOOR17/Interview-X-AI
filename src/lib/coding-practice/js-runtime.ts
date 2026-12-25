/**
 * Plain JavaScript shared by the browser runner, the bank builder and the tests.
 * It turns stored JSON arguments into lists and trees, and results back into JSON.
 */
export const JS_RUNTIME = `
class ListNode { constructor(val = 0, next = null) { this.val = val; this.next = next; } }
class TreeNode { constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; } }
function __toArg(type, value) {
  if (type === "list") { const head = new ListNode(); let at = head; for (const v of value) at = at.next = new ListNode(v); return head.next; }
  if (type === "tree") {
    if (!value.length || value[0] === null) return null;
    const root = new TreeNode(value[0]); const queue = [root]; let i = 1;
    for (let q = 0; q < queue.length && i < value.length; q++) {
      for (const side of ["left", "right"]) { if (i < value.length) { const v = value[i++]; if (v !== null) queue.push(queue[q][side] = new TreeNode(v)); } }
    }
    return root;
  }
  return value;
}
function __toJson(type, value) {
  if (type === "list") { const out = []; const seen = new Set(); for (let n = value; n; n = n.next) { if (seen.has(n)) throw new Error("The returned list has a cycle."); seen.add(n); out.push(n.val); } return out; }
  if (type === "tree") {
    const out = []; const queue = value ? [value] : [];
    for (let q = 0; q < queue.length; q++) { if (queue.length > 200000) throw new Error("The returned tree has a cycle."); const n = queue[q]; out.push(n ? n.val : null); if (n) queue.push(n.left ?? null, n.right ?? null); }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  }
  if (value === undefined) return null;
  if (typeof value === "bigint") return Number(value);
  return value;
}
`;
