import type { GameKey } from '@/lib/types';
import type { GameLogic } from './types';
import { roscoLogic } from './rosco/logic';
import { quienDijoLogic } from './quien-dijo/logic';
import { juicioLogic } from './juicio/logic';
import { noTeRiasLogic } from './no-te-rias/logic';
import { gymkanaLogic } from './gymkana/logic';
import { quienEsLogic } from './quien-es/logic';
import { mimicaLogic } from './mimica/logic';
import { desafioLogic } from './desafio/logic';

/** Registro de juegos: para añadir uno nuevo, crea su carpeta y regístralo aquí y en client-registry. */
export const LOGIC: Record<GameKey, GameLogic<any>> = {
  rosco: roscoLogic,
  'quien-dijo': quienDijoLogic,
  juicio: juicioLogic,
  'no-te-rias': noTeRiasLogic,
  gymkana: gymkanaLogic,
  'quien-es': quienEsLogic,
  mimica: mimicaLogic,
  desafio: desafioLogic,
};
