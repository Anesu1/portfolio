const toHex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));
/** Stretches the password on this device. The password itself never leaves it. */
export async function derive(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(salt.match(/../g)!.map((h) => parseInt(h, 16))), iterations: 600000 }, key, 256));
}
