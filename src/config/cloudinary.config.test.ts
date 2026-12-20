import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCloudinaryEnv } from './cloudinary.config';

describe('Cloudinary: variables de entorno', () => {
  it('lee las tres credenciales y quita espacios', () => {
    assert.deepEqual(
      readCloudinaryEnv({
        CLOUDINARY_CLOUD_NAME: ' demo ',
        CLOUDINARY_API_KEY: '123',
        CLOUDINARY_API_SECRET: 'secret',
      }),
      { cloudName: 'demo', apiKey: '123', apiSecret: 'secret' },
    );
  });

  it('nombra las variables que faltan o están vacías', () => {
    assert.throws(
      () => readCloudinaryEnv({ CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: '  ' }),
      /CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET/,
    );
  });
});
