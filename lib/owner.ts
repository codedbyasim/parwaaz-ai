import { cookies } from "next/headers";
import { hashOwnerToken, newOwnerToken } from "@/lib/security";

export async function readOwnerHash(): Promise<string | null> {
  const token = (await cookies()).get("parwaaz_owner")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return hashOwnerToken(token);
}

export function ownerCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `parwaaz_owner=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}${secure}`;
}

export function clearOwnerCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `parwaaz_owner=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function currentOrNewOwner(): Promise<{ hash: string; setCookie: string | null }> {
  const existing = (await cookies()).get("parwaaz_owner")?.value;
  if (existing && /^[a-f0-9]{64}$/.test(existing)) {
    return { hash: hashOwnerToken(existing), setCookie: null };
  }
  const token = newOwnerToken();
  return { hash: hashOwnerToken(token), setCookie: ownerCookie(token) };
}
