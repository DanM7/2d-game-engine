import { describe, it, expect } from 'vitest';
import { validateLevel } from '../src/loaders/levelLoader.js';
import { World } from '../src/ecs/world.js';
import { aabbOverlap } from '../src/ecs/components.js';

describe('levelLoader', () => {
  it('validates a minimal level', () => {
    const level = validateLevel({
      name: 'Test',
      width: 100,
      height: 100,
      entities: [{ id: 'p', type: 'player', x: 0, y: 0 }],
    });
    expect(level.name).toBe('Test');
    expect(level.mode).toBe('platformer');
  });
});

describe('World', () => {
  it('queries entities with required components', () => {
    const world = new World();
    const id = world.createEntity();
    world.addComponent(id, 'position', { x: 0, y: 0 });
    world.addComponent(id, 'velocity', { vx: 1, vy: 0 });
    expect(world.query('position', 'velocity')).toEqual([id]);
    expect(world.query('position', 'input')).toEqual([]);
  });
});

describe('aabbOverlap', () => {
  it('detects overlapping boxes', () => {
    expect(aabbOverlap({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
    expect(aabbOverlap({ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 20, width: 10, height: 10 })).toBe(false);
  });
});
