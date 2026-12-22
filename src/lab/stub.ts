/** Starter code for a class: the method names, with empty bodies. */
export const stub = (name: string, ...methods: string[]) =>
  `class ${name} {\n${methods.map((m) => `  ${m} {}`).join('\n')}\n}`;
