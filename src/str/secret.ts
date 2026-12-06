const SECRET_BRAND = Symbol("secret");
const SECRET_READ = Symbol("secret-read");

/**
 * An opaque box around a credential.
 *
 * It is deliberately NOT a string. React cannot render it, a template literal
 * cannot interpolate it, and both `toString` and `toJSON` are overridden, so it
 * cannot leak by accident. The value itself lives behind a non-enumerable
 * symbol, so a spread, `Object.keys` or `JSON.stringify` never sees it.
 *
 * Only `revealSecret` opens the box, and only a signed-in arrival surface (Xenia OS) may call it.
 * `site-kit leaks` then proves the guarantee at build time by fetching
 * every public route and asserting no declared secret appears in the HTML.
 *
 * This exists because a property site once rendered a gate code and a wifi
 * password into public HTML. A noindex tag is not access control.
 */
export type Secret = {
  readonly [SECRET_BRAND]: true;
  toString(): string;
  toJSON(): string;
};

export function secret(value: string): Secret {
  const box = {
    toString: () => "[secret]",
    toJSON: () => "[secret]",
  };
  Object.defineProperty(box, SECRET_BRAND, { value: true, enumerable: false });
  Object.defineProperty(box, SECRET_READ, { value: () => value, enumerable: false });
  return box as unknown as Secret;
}

export function isSecret(v: unknown): v is Secret {
  return typeof v === "object" && v !== null && SECRET_BRAND in v;
}

export function revealSecret(s: Secret): string {
  return (s as unknown as { [SECRET_READ]: () => string })[SECRET_READ]();
}
