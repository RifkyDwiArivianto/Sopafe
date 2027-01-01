export function seedDemo(conn: { query: (sql: string, values?: unknown[]) => Promise<unknown> }): Promise<{ documents: number; admin: { email: string; name: string } }>;
