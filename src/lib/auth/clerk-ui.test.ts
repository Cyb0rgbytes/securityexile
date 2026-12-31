import { describe, expect, it } from "vitest";
import { hasSessionCookie } from "./clerk-ui";

const c = (name: string, value: string) => ({ name, value });

describe("hasSessionCookie", () => {
  it("is false for visitors", () => {
    expect(hasSessionCookie([])).toBe(false);
    expect(hasSessionCookie([c("__client_uat", "0"), c("__client_uat_AbC123", "0")])).toBe(false);
    expect(hasSessionCookie([c("__client_uat", ""), c("se-fx", "full")])).toBe(false);
    expect(hasSessionCookie([c("x__client_uat", "1790000000"), c("__client_uatx", "1")])).toBe(false);
  });

  it("is true for members, with or without the instance suffix", () => {
    expect(hasSessionCookie([c("__client_uat", "1790000000")])).toBe(true);
    expect(hasSessionCookie([c("__client_uat", "0"), c("__client_uat_Ab-1_z", "1790000000")])).toBe(true);
  });
});
