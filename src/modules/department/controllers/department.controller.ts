import type { Request, Response } from 'express';
import { TUCUMAN_DEPARTMENTS } from '../data/tucumanDepartments.data';
import { TUCUMAN_MUNICIPALITIES } from '../data/tucumanMunicipalities.data';

// Los límites no cambian: el navegador puede guardarlos un día.
const CACHE_ONE_DAY = 'private, max-age=86400';

export const departmentController = {
  /** Los 17 departamentos con sus límites, para dibujarlos en el mapa. */
  list: (_req: Request, res: Response) => {
    res.set('Cache-Control', CACHE_ONE_DAY);
    res.json(TUCUMAN_DEPARTMENTS);
  },

  /** Los 112 municipios y comunas rurales, con su departamento y sus límites. */
  listMunicipalities: (_req: Request, res: Response) => {
    res.set('Cache-Control', CACHE_ONE_DAY);
    res.json(TUCUMAN_MUNICIPALITIES);
  },
};
