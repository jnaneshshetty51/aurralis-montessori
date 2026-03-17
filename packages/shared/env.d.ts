// Augment ImportMeta so import.meta.env is recognised in this shared package.
// Vite injects these at build time; the optional chaining (?.) ensures
// the code is safe when consumed by non-Vite toolchains (e.g. Jest, ts-node).
interface ImportMeta {
  readonly env: Record<string, string | undefined>;
}
