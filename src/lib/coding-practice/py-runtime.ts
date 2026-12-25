/** Python side of the browser runner: argument conversion, output capture and readable errors. */
export const PY_RUNTIME = `
import json, sys, io, traceback, builtins
sys.setrecursionlimit(3000)
PRELUDE = '''
import math, heapq, bisect, itertools, functools, collections, string, re, random
from typing import *
from collections import defaultdict, deque, Counter, OrderedDict
from heapq import heappush, heappop, heapify
from bisect import bisect_left, bisect_right, insort
from functools import lru_cache, cache, reduce, cmp_to_key
from itertools import accumulate, combinations, permutations, product
from math import inf, gcd, sqrt, floor, ceil
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
'''
_state = {}
def _error(kind=None):
    etype, value, tb = sys.exc_info()
    if isinstance(value, SyntaxError) and value.filename == "solution.py":
        return f"{etype.__name__} on line {value.lineno}: {value.msg}"
    lines = [f.lineno for f in traceback.extract_tb(tb) if f.filename == "solution.py"]
    where = f" on line {lines[-1]}" if lines else ""
    text = str(value)
    return f"{etype.__name__}{where}" + (f": {text}" if text else "")
def _to_arg(kind, value, ns):
    if kind == "list":
        head = None
        for v in reversed(value): head = ns["ListNode"](v, head)
        return head
    if kind == "tree":
        if not value or value[0] is None: return None
        root = ns["TreeNode"](value[0]); queue = [root]; i = 1
        for node in queue:
            for side in ("left", "right"):
                if i < len(value):
                    if value[i] is not None:
                        child = ns["TreeNode"](value[i]); setattr(node, side, child); queue.append(child)
                    i += 1
        return root
    return value
def _to_json(kind, value):
    if kind == "list":
        out = []; seen = set()
        while value is not None:
            if id(value) in seen: raise ValueError("The returned list has a cycle.")
            seen.add(id(value)); out.append(value.val); value = value.next
        return out
    if kind == "tree":
        out = []; queue = [value] if value is not None else []
        for node in queue:
            if len(queue) > 200000: raise ValueError("The returned tree has a cycle.")
            out.append(None if node is None else node.val)
            if node is not None: queue.extend((node.left, node.right))
        while out and out[-1] is None: out.pop()
        return out
    return value
def _prepare(code, names):
    ns = {"__name__": "solution"}
    exec(PRELUDE, ns)
    out = io.StringIO(); old = sys.stdout; sys.stdout = out
    try:
        exec(compile(code, "solution.py", "exec"), ns)
        fn = None
        for name in names:
            if callable(ns.get(name)): fn = ns[name]; break
            if fn is None and isinstance(ns.get("Solution"), type) and hasattr(ns["Solution"], name): fn = getattr(ns["Solution"](), name)
        if fn is None: return f"Define a function named {names[0]}."
        _state["fn"] = fn; _state["ns"] = ns
        return ""
    except BaseException:
        return _error()
    finally:
        sys.stdout = old
def _run(args, kinds, result):
    out = io.StringIO(); old = sys.stdout; sys.stdout = out; reply = {}
    try:
        values = [_to_arg(k, v, _state["ns"]) for k, v in zip(json.loads(kinds), json.loads(args))]
        value = _to_json(result, _state["fn"](*values))
        reply["value"] = json.loads(json.dumps(value, allow_nan=False, default=lambda v: list(v)))
    except BaseException:
        reply["error"] = _error()
    finally:
        sys.stdout = old
    reply["logs"] = out.getvalue()[:4000]
    return json.dumps(reply)
`;
