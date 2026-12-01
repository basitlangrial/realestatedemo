/** Minimal local shapes; Phase 1 replaces these with generated Wrangler types. */
export interface D1PreparedStatementLike {
  first(): Promise<unknown>
  all(): Promise<{ results: unknown[] }>
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike
}

export interface Env {
  DB: D1DatabaseLike
  IMAGES: unknown
  ENVIRONMENT: string
}

export interface AppBindings {
  Bindings: Env
}
