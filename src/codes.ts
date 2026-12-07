/**
 * True when a name (a fact key, a link parameter, an environment variable) looks like it carries a code
 * or a credential: a door or gate code, a Wi-Fi password, a token, a secret. Camel case and separators
 * are read as words. One rule for every place the kit refuses a code in public or in git.
 */
export function looksLikeCode(name: string): boolean {
  const words = name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return /door|gate|lock|wi ?fi|password|passcode|code|token|secret|key|\bpin\b/i.test(words);
}
