/** Tests for ShareLinkReader applying link choices on mount and hashchange without rewriting the address. */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createLabStore } from '../state/labStore';
import { ShareLinkReader } from './ShareLinkReader';

describe('ShareLinkReader', () => {
  afterEach(() => {
    cleanup();
    window.location.hash = '';
  });

  it('applies link choices once when opened with a query and leaves the address untouched', () => {
    const address = '#/galileo?place=moon&a=hammer&b=feather&h=12&speed=0.5';
    window.location.hash = address;
    const store = createLabStore();

    render(<ShareLinkReader store={store} />);

    expect(store.getState().world.id).toBe('moon');
    expect(store.getState().bodies[0].objectId).toBe('hammer');
    expect(store.getState().bodies[1].objectId).toBe('feather');
    expect(store.getState().rigHeightM).toBe(12);
    expect(store.getState().speed).toBe(0.5);
    expect(window.location.hash).toBe(address);

    // Changing state while playing does not rewrite the address.
    store.setPlace('mars');
    expect(window.location.hash).toBe(address);
  });

  it('applies new link choices when the hash changes while open', () => {
    window.location.hash = '#/galileo';
    const store = createLabStore();

    render(<ShareLinkReader store={store} />);
    expect(store.getState().world.id).toBe('earth');

    const nextAddress = '#/galileo?place=vacuum&ma=3&h=20';
    window.location.hash = nextAddress;
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    expect(store.getState().world.id).toBe('vacuum');
    expect(store.getState().bodies[0].tuning.mass).toBe(3);
    expect(store.getState().rigHeightM).toBe(20);
    expect(window.location.hash).toBe(nextAddress);
  });

  it('shows what the sender saw, also to somebody who has already changed other things', () => {
    window.location.hash = '#/galileo?place=moon';
    const store = createLabStore();
    store.setObject(0, 'apple');
    store.setTuning(1, { mass: 5, size: 2 });
    store.setRigHeight(7);
    store.setSpeed(0.1);

    render(<ShareLinkReader store={store} />);
    const { world, bodies, rigHeightM, speed } = store.getState();
    expect([world.id, bodies[0].objectId, bodies[1].tuning.mass, bodies[1].tuning.size, rigHeightM, speed]).toEqual(['moon', 'cannonball', 1, 1, 40, 1]);
  });

  it('changes nothing for a query without a single known value', () => {
    window.location.hash = '#/galileo?from=mail';
    const store = createLabStore();
    store.setRigHeight(7);
    render(<ShareLinkReader store={store} />);
    expect(store.getState().rigHeightM).toBe(7);
  });

  it('ignores hashes for other pages', () => {
    window.location.hash = '#/eratosthenes?place=moon';
    const store = createLabStore();

    render(<ShareLinkReader store={store} />);
    expect(store.getState().world.id).toBe('earth');
  });
});
