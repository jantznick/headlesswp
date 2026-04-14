/**
 * Vite injects `import.meta.env` in bundled browser code. Node (`tsx scripts/prerender`) has no Vite env — access safely.
 */
export function isViteDev(): boolean {
  return (
    typeof import.meta !== "undefined" &&
    import.meta.env != null &&
    import.meta.env.DEV === true
  );
}
