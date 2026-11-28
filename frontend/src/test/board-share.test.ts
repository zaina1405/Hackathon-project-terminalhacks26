import { afterEach, expect, it, vi } from "vitest";
import { connectBoard } from "@/lib/board-share";

afterEach(() => vi.unstubAllGlobals());

it("does not duplicate the host's own relayed strokes but accepts another device's strokes", () => {
  let receive: ((event: { data: string }) => void) | null = null;
  class Socket {
    set onmessage(handler: (event: { data: string }) => void) { receive = handler; }
    close() {}
  }
  const fetchMock = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("WebSocket", Socket);
  vi.stubGlobal("fetch", fetchMock);
  const onMessage = vi.fn();
  const connection = connectBoard("test-room", onMessage);
  const stroke = { t: "stroke" as const, s: { color: "ink", size: 4, erase: false, pts: [{ x: 0.2, y: 0.3 }] } };
  connection.send(stroke);
  const options = fetchMock.mock.calls[0]?.[1] as { body: string } | undefined;
  if (!options || !receive) throw new Error("Relay did not initialize");
  const dispatch = receive as (event: { data: string }) => void;
  dispatch({ data: JSON.stringify({ message: options.body }) });
  expect(onMessage).not.toHaveBeenCalled();
  dispatch({ data: JSON.stringify({ message: JSON.stringify({ ...stroke, sender: "tablet" }) }) });
  expect(onMessage).toHaveBeenCalledTimes(1);
  expect(onMessage).toHaveBeenCalledWith({ ...stroke, sender: "tablet" });
  connection.close();
});