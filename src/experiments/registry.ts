/**
 * Which page belongs to which address. A new experiment adds its id in src/router/routes.ts and one line here.
 * Every experiment page is loaded on demand, so opening the home page does not download them early.
 */
import { lazy, type ComponentType } from 'react';
import type { ExperimentId } from '../router/routes';

export const PAGES: Record<ExperimentId, ComponentType> = {
  galileo: lazy(() => import('./galileo/GalileoPage').then((module) => ({ default: module.GalileoPage }))),
  eratosthenes: lazy(() => import('./eratosthenes/EratosthenesPage').then((module) => ({ default: module.EratosthenesPage }))),
  newton: lazy(() => import('./newton/NewtonPage').then((module) => ({ default: module.NewtonPage }))),
  young: lazy(() => import('./young/YoungPage').then((module) => ({ default: module.YoungPage }))),
  mendel: lazy(() => import('./mendel/MendelPage').then((module) => ({ default: module.MendelPage }))),
  rutherford: lazy(() => import('./rutherford/RutherfordPage').then((module) => ({ default: module.RutherfordPage }))),
};
