import { describe, expect, it } from 'vitest';

import { localFilePath, LOCAL_DB_URL } from './env.ts';

describe('localFilePath', () => {
  it('returns the path inside a file: URL', () => {
    expect(localFilePath('file:/tmp/calator/calator.db')).toBe('/tmp/calator/calator.db');
  });

  it('resolves the default local URL to a real absolute path', () => {
    const path = localFilePath(LOCAL_DB_URL);

    expect(path).not.toBeNull();
    expect(path?.startsWith('/')).toBe(true);
    expect(path?.endsWith('db/calator.db')).toBe(true);
  });

  it('drops a query suffix — that is URL, not path', () => {
    expect(localFilePath('file:/tmp/calator.db?mode=ro')).toBe('/tmp/calator.db');
  });

  // The guard that matters: a remote URL must never be treated as a path, or the
  // connection helper would `mkdir -p` a folder named after a Turso host.
  it('returns null for a remote URL', () => {
    expect(localFilePath('libsql://calator-demo.turso.io')).toBeNull();
    expect(localFilePath('https://calator-demo.turso.io')).toBeNull();
  });

  it('does not mistake a path merely containing "file:" for a local one', () => {
    expect(localFilePath('libsql://host/file:not-a-path')).toBeNull();
  });
});
