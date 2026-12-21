'use client';
import type { ComponentType } from 'react';
import type { GameKey } from '@/lib/types';
import type { TvProps } from './tv-common';
import RoscoTv from './rosco/Tv';
import QuienDijoTv from './quien-dijo/Tv';
import JuicioTv from './juicio/Tv';
import NoTeRiasTv from './no-te-rias/Tv';
import GymkanaTv from './gymkana/Tv';
import QuienEsTv from './quien-es/Tv';
import MimicaTv from './mimica/Tv';
import DesafioTv from './desafio/Tv';

export const TV: Record<GameKey, ComponentType<TvProps>> = {
  rosco: RoscoTv,
  'quien-dijo': QuienDijoTv,
  juicio: JuicioTv,
  'no-te-rias': NoTeRiasTv,
  gymkana: GymkanaTv,
  'quien-es': QuienEsTv,
  mimica: MimicaTv,
  desafio: DesafioTv,
};
