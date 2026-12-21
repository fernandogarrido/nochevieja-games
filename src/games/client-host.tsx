'use client';
import type { ComponentType } from 'react';
import type { GameKey } from '@/lib/types';
import type { GameHostProps } from '@/host/context';
import RoscoHost from './rosco/Host';
import QuienDijoHost from './quien-dijo/Host';
import JuicioHost from './juicio/Host';
import NoTeRiasHost from './no-te-rias/Host';
import GymkanaHost from './gymkana/Host';
import QuienEsHost from './quien-es/Host';
import MimicaHost from './mimica/Host';
import DesafioHost from './desafio/Host';

export const HOST: Record<GameKey, ComponentType<GameHostProps>> = {
  rosco: RoscoHost,
  'quien-dijo': QuienDijoHost,
  juicio: JuicioHost,
  'no-te-rias': NoTeRiasHost,
  gymkana: GymkanaHost,
  'quien-es': QuienEsHost,
  mimica: MimicaHost,
  desafio: DesafioHost,
};
