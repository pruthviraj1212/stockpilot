import { timingSafeEqual } from "node:crypto";
export function access(env) {
  const users = new Map([
    ["operator", env.OPERATOR_PASSWORD],
    ["viewer", env.VIEWER_PASSWORD],
  ]);
  if (env.APP_ENV === "production" && !env.OPERATOR_PASSWORD)
    throw Error("Missing OPERATOR_PASSWORD");
  if (env.VIEWER_PASSWORD && !env.OPERATOR_PASSWORD)
    throw Error("Configure operator first");
  for (const pass of users.values())
    if (pass && Buffer.byteLength(pass) < 16)
      throw Error("Passwords must be at least 16 bytes");
  return (header) => {
    if (!env.OPERATOR_PASSWORD) return "demo";
    if (!header?.startsWith("Basic ")) return null;
    const plain = Buffer.from(header.slice(6), "base64");
    const split = plain.indexOf(58);
    if (split < 1) return null;
    const name = plain.subarray(0, split).toString(),
      expected = Buffer.from(users.get(name) || ""),
      given = plain.subarray(split + 1);
    return expected.length &&
      given.length === expected.length &&
      timingSafeEqual(expected, given)
      ? name
      : null;
  };
}
