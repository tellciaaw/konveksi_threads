declare module 'node:test' {
  function test(name: string, fn: () => void | Promise<void>): void;
  export default test;
}

declare module 'node:assert/strict' {
  const assert: {
    equal: (actual: unknown, expected: unknown, message?: string) => void;
    deepEqual: (actual: unknown, expected: unknown, message?: string) => void;
    rejects: (fn: () => Promise<unknown>, check: (err: unknown) => boolean) => Promise<void>;
  };
  export default assert;
}
