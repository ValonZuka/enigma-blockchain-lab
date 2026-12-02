// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env['PGLITE_DIR'] = mkdtempSync(join(tmpdir(), 'pg-'));
delete process.env['DATABASE_URL'];
describe('embedded db', () => {
  it('creates tables and stores a profile', async () => {
    const { db, classroomProfiles } = await import('@/lib/enigma/db');
    await db.insert(classroomProfiles).values({ id: 'a', nickname: 'ana', pinSalt: 's', pinHash: 'h', profile: { id: 'a' } as never });
    const rows = await db.select().from(classroomProfiles);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.nickname).toBe('ana');
  });
});
