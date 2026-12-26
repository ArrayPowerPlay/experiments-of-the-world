/** Tests for turning URL hashes into routes and back. */
import { describe, expect, it } from 'vitest';
import { EXPERIMENTS, formatRoute, parseRoute, splitHash } from './routes';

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

  it('accepts query strings and ignores unknown ones', () => {
    expect(parseRoute('#/galileo?place=moon&a=hammer')).toEqual({ page: 'galileo' });
    expect(parseRoute('#/galileo/?foo=bar')).toEqual({ page: 'galileo' });
    expect(parseRoute('#/eratosthenes?x')).toEqual({ page: 'eratosthenes' });
    expect(parseRoute('#/?unknown=1')).toEqual({ page: 'home' });
    expect(parseRoute('#?unknown=1')).toEqual({ page: 'home' });
  });

  it('splits a hash into path and query', () => {
    expect(splitHash('#/galileo?place=moon&h=10')).toEqual({ path: '#/galileo', query: 'place=moon&h=10' });
    expect(splitHash('#/galileo')).toEqual({ path: '#/galileo', query: '' });
    expect(splitHash('#/eratosthenes?x')).toEqual({ path: '#/eratosthenes', query: 'x' });
    expect(splitHash('#/?a=1')).toEqual({ path: '#/', query: 'a=1' });
  });

  it.each(['#/nope', '#/nope?place=moon', '#galileo', '#/galileo/extra', '#/home'])('rejects %s', (hash) => {
    expect(parseRoute(hash)).toBeNull();
  });
});
