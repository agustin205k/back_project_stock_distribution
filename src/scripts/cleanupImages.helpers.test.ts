import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findOrphans } from './cleanupImages.helpers';

const now = new Date('2026-12-19T12:00:00Z');

describe('Limpieza de imágenes huérfanas', () => {
  it('marca solo las que nadie usa y tienen más de una hora', () => {
    const resources = [
      { public_id: 'p/usada', created_at: '2026-12-18T10:00:00Z' },
      { public_id: 'p/huerfana', created_at: '2026-12-18T10:00:00Z' },
      { public_id: 'p/reciente', created_at: '2026-12-19T11:30:00Z' },
      { public_id: 'p/fecha-rota', created_at: 'no-es-fecha' },
    ];
    const orphans = findOrphans(resources, new Set(['p/usada']), now);
    assert.deepEqual(
      orphans.map((resource) => resource.public_id),
      ['p/huerfana'],
    );
  });
});
