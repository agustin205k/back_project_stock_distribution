export interface CloudinaryResource {
  public_id: string;
  created_at: string;
}

/** Imágenes más nuevas que esto se dejan: pueden ser de un guardado en curso. */
export const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000;

/**
 * Imágenes de Cloudinary que ningún documento usa y que tienen más de
 * `minAgeMs` de antigüedad.
 */
export function findOrphans(
  resources: CloudinaryResource[],
  usedPublicIds: Set<string>,
  now: Date = new Date(),
  minAgeMs: number = ORPHAN_MIN_AGE_MS,
): CloudinaryResource[] {
  return resources.filter((resource) => {
    if (usedPublicIds.has(resource.public_id)) return false;
    const createdAt = new Date(resource.created_at).getTime();
    return Number.isFinite(createdAt) && now.getTime() - createdAt >= minAgeMs;
  });
}
