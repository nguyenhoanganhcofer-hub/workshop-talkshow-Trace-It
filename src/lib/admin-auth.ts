import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "traceit_admin";
const MAX_AGE_SECONDS = 8 * 60 * 60;

function sign(value: string) {
  const secret = process.env.ADMIN_PIN;
  if (!secret) throw new Error("Chưa cấu hình ADMIN_PIN trên server.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function verifyPin(pin: string) {
  const expected = process.env.ADMIN_PIN;
  if (!expected) throw new Error("Chưa cấu hình ADMIN_PIN trên server.");
  const actualBuffer = Buffer.from(pin);
  const expectedBuffer = Buffer.from(expected);
  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

export async function setAdminCookie() {
  const issuedAt = Math.floor(Date.now() / 1000).toString();
  const value = `${issuedAt}.${sign(issuedAt)}`;
  const store = await cookies();
  store.set(COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearAdminCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  if (!value) return false;
  const [issuedAt, signature, extra] = value.split(".");
  if (!issuedAt || !signature || extra) return false;
  const timestamp = Number(issuedAt);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(timestamp) || timestamp > now || now - timestamp > MAX_AGE_SECONDS) {
    return false;
  }

  const expected = Buffer.from(sign(issuedAt), "hex");
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

