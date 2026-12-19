import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import {
  backupFolderName,
  databaseNameFromUri,
  isBackupCollection,
  parseDocuments,
  serializeDocuments,
} from './backup.helpers';

describe('backup: serialización', () => {
  it('conserva ObjectId, fechas y números al guardar y restaurar', () => {
    const id = new mongoose.Types.ObjectId();
    const createdAt = new Date('2026-12-18T10:30:00.000Z');
    const original = [{ _id: id, name: 'Bidón', price: 5000.5, stock: 0, createdAt, tags: ['a'] }];

    const [restored] = parseDocuments(serializeDocuments(original));

    assert.ok(restored._id instanceof mongoose.Types.ObjectId);
    assert.equal(String(restored._id), String(id));
    assert.ok(restored.createdAt instanceof Date);
    assert.equal((restored.createdAt as Date).toISOString(), createdAt.toISOString());
    // Los números vuelven con su tipo BSON (Double, Int32), así se restauran sin cambiar de tipo.
    assert.equal(Number(restored.price), 5000.5);
    assert.ok(restored.price instanceof mongoose.mongo.BSON.Double);
    assert.equal(Number(restored.stock), 0);
    assert.deepEqual(restored.tags, ['a']);
  });

  it('rechaza un archivo que no es una lista de documentos', () => {
    assert.throws(() => parseDocuments('{"a":1}'), /lista de documentos/);
  });
});

describe('backup: utilidades', () => {
  it('arma un nombre de carpeta ordenable y válido en Windows', () => {
    assert.equal(backupFolderName(new Date('2026-12-18T03:00:00.123Z')), '2026-12-18T03-00-00Z');
  });

  it('ignora las colecciones internas de MongoDB', () => {
    assert.equal(isBackupCollection('products'), true);
    assert.equal(isBackupCollection('system.views'), false);
  });

  it('obtiene el nombre de la base de la URI', () => {
    assert.equal(databaseNameFromUri('mongodb+srv://u:p@c.mongodb.net/azahares?retryWrites=true'), 'azahares');
    assert.equal(databaseNameFromUri('mongodb://u:p@h1:27017,h2:27017/?ssl=true'), 'test');
    assert.equal(databaseNameFromUri('mongodb://localhost:27017'), 'test');
  });
});
