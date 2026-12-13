import { afterEach, expect, test, vi } from "vitest";
import { api } from "./api.js";

afterEach(() => vi.unstubAllGlobals());

test("reports the HTTP status when an error response has no JSON body", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError("Unexpected end of JSON input");
      },
    }),
  );

  await expect(api("/auth/register", { method: "POST" })).rejects.toThrow(
    "Request failed (HTTP 502)",
  );
});
