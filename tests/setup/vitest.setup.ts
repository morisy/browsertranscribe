// jsdom provides localStorage but we want a fresh one per test
// Individual tests call localStorage.clear() in beforeEach

// Mock URL.createObjectURL for file loading tests
if (typeof URL.createObjectURL === 'undefined') {
  Object.defineProperty(URL, 'createObjectURL', {
    value: (obj: Blob | MediaSource) => `blob:mock-${Math.random()}`,
    writable: true
  });
}

if (typeof URL.revokeObjectURL === 'undefined') {
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: () => {},
    writable: true
  });
}
