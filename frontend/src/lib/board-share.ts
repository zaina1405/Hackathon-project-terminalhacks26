// Live board sharing: strokes are relayed through a public ntfy.sh topic so a link opened on
// another device (tablet/iPad) mirrors the board. No backend needed; anyone with the link can watch.
export type Pt = { x: number; y: number };
export type Stroke = { color: string; size: number; erase: boolean; pts: Pt[] };
export type BoardMsg =
  | { t: "req" }
  | { t: "state"; strokes: Stroke[] }
  | { t: "live"; s: Stroke }
  | { t: "stroke"; s: Stroke }
  | { t: "clear" };

const BASE = "https://ntfy.sh";
const MAX_BODY = 3200;

const roomOf = (room: string) => `quackback-board-${room}`;

/** Short id for a new board link. */
export function newRoom() {
  return Math.random().toString(36).slice(2, 8);
}

export function boardLink(room: string) {
  return `${window.location.origin}/board?room=${room}`;
}

/** Keeps a stroke inside the relay's message size by thinning out points. */
function shrink(s: Stroke): Stroke {
  const enc = (pts: Pt[]) => JSON.stringify({ color: s.color, size: s.size, erase: s.erase, pts });
  if (enc(s.pts).length <= MAX_BODY) return s;
  let pts = s.pts;
  while (pts.length > 2 && enc(pts).length > MAX_BODY) pts = pts.filter((_, i) => i % 2 === 0);
  return { ...s, pts };
}

export type BoardConn = { send: (m: BoardMsg) => void; close: () => void };

/** Connects to a board room. `onMsg` fires for every message from other devices. */
export function connectBoard(room: string, onMsg: (m: BoardMsg) => void): BoardConn {
  const topic = roomOf(room);
  const sender = crypto.randomUUID();
  let ws: WebSocket | null = null;
  let closed = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const open = () => {
    if (closed) return;
    try { ws = new WebSocket(`${BASE}/${topic}/ws?cache=no`); } catch { ws = null; }
    if (!ws) { retry = setTimeout(open, 2500); return; }
    ws.onmessage = (e) => {
      try {
        const wrapper = JSON.parse(String(e.data)) as { message?: string };
        const msg = JSON.parse(wrapper.message ?? "") as BoardMsg & { sender?: string };
        if (msg && msg.sender !== sender && typeof msg.t === "string") onMsg(msg);
      } catch { /* not one of ours */ }
    };
    ws.onclose = () => { if (!closed) retry = setTimeout(open, 2500); };
  };
  open();

  return {
    send(m: BoardMsg) {
      const body = JSON.stringify(m.t === "live" || m.t === "stroke" ? { ...m, s: shrink(m.s), sender } : { ...m, sender });
      if (body.length > MAX_BODY + 40) return;
      fetch(`${BASE}/${topic}?cache=no`, { method: "POST", body }).catch(() => { /* offline: board still works */ });
    },
    close() {
      closed = true;
      if (retry) clearTimeout(retry);
      ws?.close();
    },
  };
}
