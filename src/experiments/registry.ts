/**
 * Which page belongs to which address. A new experiment adds its id in src/router/routes.ts and one line here.
 * Galileo is still the first page of the site, so it is part of the first download; every other page comes when it is opened.
 */
import { lazy, type ComponentType } from 'react';
import type { ExperimentId } from '../router/routes';
import { GalileoPage } from './galileo/GalileoPage';

export const PAGES: Record<ExperimentId, ComponentType> = {
  galileo: GalileoPage,
  eratosthenes: lazy(() => import('./eratosthenes/EratosthenesPage').then((module) => ({ default: module.EratosthenesPage }))),
};
