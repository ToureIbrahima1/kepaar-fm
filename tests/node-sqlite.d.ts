// Déclaration minimale de node:sqlite (intégré à Node.js ≥ 22.5, absent de @types/node 20),
// utilisée seulement par les tests et les scripts de restauration hors ligne.
declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(path: string, options?: { readOnly?: boolean });
    exec(sql: string): void;
    prepare(sql: string): {
      run(...params: unknown[]): unknown;
      get(...params: unknown[]): unknown;
      all(...params: unknown[]): unknown[];
    };
    close(): void;
  }
}
