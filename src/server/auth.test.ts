import { afterEach, expect, test } from "vitest";
import { isAdmin } from "./auth.ts";
import { config } from "./env.ts";

const user = (discord_id: string) => ({ id: 1, discord_id, display_name: "A" });
afterEach(() => void (config.adminDiscordId = ""));

test("only the configured Discord ID is admin, and nobody when it is unset", () => {
  expect(isAdmin(user(""))).toBe(false);
  config.adminDiscordId = "123";
  expect(isAdmin(user("123"))).toBe(true);
  expect(isAdmin(user("1234"))).toBe(false);
});
