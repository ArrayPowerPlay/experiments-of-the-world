/** Tests for turning URL hashes into routes and back. */
import { describe, expect, it } from 'vitest';
import { EXPERIMENTS, formatRoute, parseRoute } from './routes';

describe('routes', () => {
  it('survives a round trip', () => {
    expect(parseRoute('#/galileo')).toEqual({ page: 'galileo' });
    expect(formatRoute({ page: 'galileo' })).toBe('#/galileo');
    expect(parseRoute(formatRoute({ page: 'home' }))).toEqual({ page: 'home' });
  });

  it.each(EXPERIMENTS)('gives %s an address of its own', (id) => {
    expect(parseRoute(formatRoute({ page: id }))).toEqual({ page: id });
  });

  it.each(['', '#', '#/'])('treats %j as the home page', (hash) => {
    expect(parseRoute(hash)).toEqual({ page: 'home' });
  });

  it('accepts a trailing slash', () => {
    expect(parseRoute('#/galileo/')).toEqual({ page: 'galileo' });
  });

  it.each(['#/nope', '#galileo', '#/galileo/extra', '#/home'])('rejects %s', (hash) => {
    expect(parseRoute(hash)).toBeNull();
  });
});
