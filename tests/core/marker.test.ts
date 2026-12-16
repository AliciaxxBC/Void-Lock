import { describe, expect, it } from "vitest";
import { voidLockDeserializeMarker, voidLockMarkSerializedItem, voidLockSerializeMarker } from "../../src/void-lock/marker";

describe("Void Lock item marker serialization", () => {
  it("adds the marker only to marked items", () => {
    expect(voidLockSerializeMarker({ LockedBy: "ExclusivePadlock" }, false)).toEqual({ LockedBy: "ExclusivePadlock" });
    expect(voidLockSerializeMarker({ LockedBy: "ExclusivePadlock" }, true)).toEqual({ LockedBy: "ExclusivePadlock", VoidLock: true });
  });
  it("restores the marker after decompression", () => {
    expect(voidLockDeserializeMarker({ VoidLock: true }, { LockedBy: "ExclusivePadlock" })).toEqual({
      LockedBy: "ExclusivePadlock", VoidLock: true
    });
  });
  it("marks the actual item property without replacing other fields", () => {
    const item = { Property: { LockedBy: "ExclusivePadlock", Difficulty: 6 } };
    expect(voidLockMarkSerializedItem(item).Property).toEqual({ LockedBy: "ExclusivePadlock", Difficulty: 6, VoidLock: true });
  });
});
