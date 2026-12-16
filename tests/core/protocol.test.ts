import { describe, expect, it } from "vitest";
import { voidLockDecodeBeep, voidLockDecodePacket, voidLockEncodeBeep, voidLockEncodePacket } from "../../src/void-lock/protocol";

describe("Void Lock wire identity", () => {
  it("round-trips an isolated hidden packet", () => {
    const message = voidLockEncodePacket({ name: "presence", data: { enabled: true } }, 12);
    expect(message.Content).toBe("VOID_LOCK");
    expect(voidLockDecodePacket(message)).toEqual({ name: "vl-presence", data: { enabled: true } });
  });
  it("ignores messages for other mod identities", () => {
    expect(voidLockDecodePacket({ Type: "Hidden", Content: "ULTIMATE_PADLOCK", Dictionary: [] })).toBeNull();
    expect(voidLockDecodePacket({ Type: "Hidden", Content: "VOID_LOCK", Dictionary: [{ Tag: "ModPacket", Name: "lock" }] })).toBeNull();
  });
  it("round-trips private beeps without reusing another protocol key", () => {
    const packet = { name: "status", data: { active: true } };
    expect(voidLockDecodeBeep(voidLockEncodeBeep(packet))).toEqual({ name: "vl-status", data: packet.data });
    expect(voidLockDecodeBeep(JSON.stringify({ mod: "UNRELATED_ADDON", name: "vl-status" }))).toBeNull();
  });
});
