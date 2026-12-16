import { describe, expect, it } from "vitest";
import { handleMcp, McpToolError, parseBody, type McpTool } from "./mcp";

const echo: McpTool = {
  description: "Echo a word",
  inputSchema: { type: "object", properties: { word: { type: "string" } }, required: ["word"] },
  parse: (a) => (a && typeof a === "object" && typeof (a as { word?: unknown }).word === "string" ? { ok: true, data: a } : { ok: false, error: "word is required" }),
  run: async (i) => ((i as { word: string }).word === "missing" ? null : { said: (i as { word: string }).word }),
};
const tools = { echo };
const call = (method: string, params?: unknown, id: number | string = 1) => handleMcp({ jsonrpc: "2.0", id, method, params }, tools, "1.0.0");

describe("handleMcp", () => {
  it("initializes, echoing a supported protocol version", async () => {
    const r = await call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
    expect(r.status).toBe(200);
    expect(r.body?.result).toMatchObject({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "security-exile", version: "1.0.0" } });
  });

  it("offers its latest version when the client's is unknown", async () => {
    const r = await call("initialize", { protocolVersion: "1999-01-01" });
    expect((r.body?.result as { protocolVersion: string }).protocolVersion).toBe("2025-11-25");
  });

  it("acknowledges notifications with 202 and no body", async () => {
    expect(await handleMcp({ jsonrpc: "2.0", method: "notifications/initialized" }, tools, "1")).toEqual({ status: 202, body: null });
  });

  it("lists tools as read-only", async () => {
    const r = await call("tools/list");
    expect(r.body?.result).toEqual({ tools: [expect.objectContaining({ name: "echo", inputSchema: echo.inputSchema, annotations: expect.objectContaining({ readOnlyHint: true }) })] });
  });

  it("calls a tool and returns JSON text", async () => {
    const r = await call("tools/call", { name: "echo", arguments: { word: "hi" } });
    expect(r.body?.result).toEqual({ content: [{ type: "text", text: JSON.stringify({ said: "hi" }, null, 2) }] });
  });

  it("reports bad arguments and missing data as tool errors", async () => {
    expect((await call("tools/call", { name: "echo", arguments: {} })).body?.result).toMatchObject({ isError: true });
    expect((await call("tools/call", { name: "echo", arguments: { word: "missing" } })).body?.result).toMatchObject({ isError: true, content: [{ text: "Not found, or not public." }] });
  });

  it("rejects unknown tools, methods, prototype keys and batches", async () => {
    expect((await call("tools/call", { name: "nope" })).body?.error?.code).toBe(-32602);
    expect((await call("tools/call", { name: "constructor" })).body?.error?.code).toBe(-32602);
    expect((await call("resources/list")).body?.error?.code).toBe(-32601);
    expect((await handleMcp([{ jsonrpc: "2.0", id: 1, method: "ping" }], tools, "1")).status).toBe(400);
    expect((await handleMcp({ id: 1, method: "ping" }, tools, "1")).body?.error?.code).toBe(-32600);
  });

  it("answers ping and reports parse errors", async () => {
    expect((await call("ping", undefined, "a")).body).toEqual({ jsonrpc: "2.0", id: "a", result: {} });
    const p = parseBody("{nope");
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.reply.body?.error?.code).toBe(-32700);
  });

  it("uses per-server text when given", async () => {
    const opts = { name: "member", title: "Member", instructions: "Own data only.", notFound: "Not yours." };
    const init = await handleMcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, tools, "1", opts);
    expect(init.body?.result).toMatchObject({ serverInfo: { name: "member", title: "Member" }, instructions: "Own data only." });
    const miss = await handleMcp({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "echo", arguments: { word: "missing" } } }, tools, "1", opts);
    expect(miss.body?.result).toMatchObject({ isError: true, content: [{ text: "Not yours." }] });
  });

  it("reports McpToolError as a tool error, anything else as an internal error", async () => {
    const throwing = (e: Error): McpTool => ({ ...echo, run: async () => { throw e; } });
    const run = (t: McpTool) => handleMcp({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "x", arguments: { word: "a" } } }, { x: t }, "1");
    expect((await run(throwing(new McpToolError("Finish onboarding")))).body?.result).toMatchObject({ isError: true, content: [{ text: "Finish onboarding" }] });
    expect((await run(throwing(new Error("db down")))).body?.error?.code).toBe(-32603);
  });
});
