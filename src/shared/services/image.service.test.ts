import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { imageFolder, saveWithImage, type ImageFile, type StoredImage } from './image.service';

const file: ImageFile = { buffer: Buffer.from('img'), mimetype: 'image/png' };
const uploaded: StoredImage = { url: 'https://res.cloudinary.com/x.png', publicId: 'azahares-dev/products/x' };

function fakeDeps() {
  const removed: string[] = [];
  const uploads: string[] = [];
  return {
    removed,
    uploads,
    deps: {
      upload: async (_file: ImageFile, section: string) => {
        uploads.push(section);
        return uploaded;
      },
      remove: async (publicId: string) => {
        removed.push(publicId);
      },
    },
  };
}

describe('Imágenes: carpeta por entorno', () => {
  it('usa azahares-dev si no hay CLOUDINARY_FOLDER', () => {
    assert.equal(imageFolder('products', {}), 'azahares-dev/products');
  });

  it('usa CLOUDINARY_FOLDER sin barras sobrantes', () => {
    assert.equal(imageFolder('products', { CLOUDINARY_FOLDER: ' /azahares/ ' }), 'azahares/products');
  });
});

describe('Imágenes: guardar sin dejar huérfanas', () => {
  it('sube la imagen y la pasa al guardado', async () => {
    const { deps, removed, uploads } = fakeDeps();
    const result = await saveWithImage(file, 'products', async (image) => image, deps);
    assert.deepEqual(result, uploaded);
    assert.deepEqual(uploads, ['products']);
    assert.deepEqual(removed, []);
  });

  it('borra la imagen subida si el guardado falla', async () => {
    const { deps, removed } = fakeDeps();
    await assert.rejects(
      saveWithImage(file, 'products', async () => {
        throw new Error('nombre repetido');
      }, deps),
      /nombre repetido/,
    );
    assert.deepEqual(removed, [uploaded.publicId]);
  });

  it('sin archivo no sube ni borra nada', async () => {
    const { deps, removed, uploads } = fakeDeps();
    const result = await saveWithImage(undefined, 'products', async (image) => image ?? 'sin imagen', deps);
    assert.equal(result, 'sin imagen');
    assert.deepEqual(uploads, []);
    assert.deepEqual(removed, []);
  });
});
