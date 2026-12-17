import "fake-indexeddb/auto";

// Minimal localStorage for modules that remember small preferences.
class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}
const storage = new MemoryStorage();
Object.defineProperty(globalThis, "localStorage", { value: new Proxy(storage, { ownKeys: (t) => [...(t as unknown as { map: Map<string, string> }).map.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }), configurable: true });
