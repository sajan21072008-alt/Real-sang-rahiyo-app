import { describe, expect, it } from "vitest";
import { usernameError } from "@/lib/username";

describe("username rule", () => {
  it("rejects a username without an underscore", () => {
    expect(usernameError("sajan")).not.toBeNull();
  });
  it("accepts a username with an underscore", () => {
    expect(usernameError("sajan_love")).toBeNull();
  });
});
