import "@testing-library/jest-dom/vitest";

// Testet që importojnë modulet e serverit përdorin bazë në memorie, jo dosje në disk.
process.env["PGLITE_DIR"] ??= "memory://";

// Testet me mjedis "node" (p.sh. baza e të dhënave) nuk kanë window.
if (typeof window !== "undefined") {

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
}
