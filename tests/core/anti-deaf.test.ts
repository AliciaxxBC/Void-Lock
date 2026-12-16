import { describe, expect, it } from "vitest";
import { voidLockFilterSpeechOriginal } from "../../src/void-lock/anti-deaf";

describe("Void Lock speech filtering", () => {
  it("removes original text while gag-garble protection is active", () => {
    const result = voidLockFilterSpeechOriginal({ Content: "mmpf", Original: "hello" }, {
      antiGarbleOff: false, antiDeafOff: true, deafLevel: 0
    });
    expect(result.message.Content).toBe("mmpf");
    expect(result.message.Original).toBeUndefined();
    expect(result.removed).toContain("Original");
  });
  it("only applies anti-deaf filtering to a deaf wearer", () => {
    const visible = voidLockFilterSpeechOriginal({ Original: "hello" }, {
      antiGarbleOff: true, antiDeafOff: false, deafLevel: 0
    });
    const hidden = voidLockFilterSpeechOriginal({ Original: "hello" }, {
      antiGarbleOff: true, antiDeafOff: false, deafLevel: 3
    });
    expect(visible.message.Original).toBe("hello");
    expect(hidden.message.Original).toBeUndefined();
  });
  it("leaves all original fields when both protections are opted out", () => {
    const result = voidLockFilterSpeechOriginal({ Original: "hello", Dictionary: { Original: "safe" } }, {
      antiGarbleOff: true, antiDeafOff: true, deafLevel: 3
    });
    expect(result.message.Original).toBe("hello");
    expect(result.message.Dictionary?.Original).toBe("safe");
  });
});
