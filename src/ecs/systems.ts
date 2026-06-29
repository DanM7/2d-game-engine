import type { World } from '../ecs/world.js';
import type { InputState } from '../ecs/components.js';

export interface KeyboardInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
}

export interface TouchInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
}

let keyboard: KeyboardInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  jumpPressed: false,
};

let touch: TouchInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  jumpPressed: false,
};

let jumpWasDown = false;

export function setKeyboardInput(input: Partial<KeyboardInput>): void {
  keyboard = { ...keyboard, ...input };
}

export function setTouchInput(input: Partial<TouchInput>): void {
  touch = { ...touch, ...input };
}

export function getCombinedInput(): InputState {
  const jumpDown = keyboard.jump || touch.jump;
  const jumpPressed = jumpDown && !jumpWasDown;
  jumpWasDown = jumpDown;

  return {
    left: keyboard.left || touch.left,
    right: keyboard.right || touch.right,
    up: keyboard.up || touch.up,
    down: keyboard.down || touch.down,
    jump: jumpDown,
    jumpPressed,
  };
}

export function createInputSystem(): (world: World) => void {
  return (world) => {
    const input = getCombinedInput();
    for (const id of world.query('input')) {
      world.addComponent(id, 'input', { ...input });
    }
  };
}

export function createMovementSystem(): (world: World, _dt: number) => void {
  return (world, _dt) => {
    for (const id of world.query('input', 'velocity', 'physics')) {
      const input = world.getComponent(id, 'input')!;
      const velocity = world.getComponent(id, 'velocity')!;
      const physics = world.getComponent(id, 'physics')!;
      const speed = physics.maxSpeed;

      if (physics.mode === 'platformer') {
        velocity.vx = 0;
        if (input.left) velocity.vx = -speed;
        if (input.right) velocity.vx = speed;
        if (input.jumpPressed && physics.grounded) {
          velocity.vy = -physics.jumpForce;
          physics.grounded = false;
        }
      } else {
        velocity.vx = 0;
        velocity.vy = 0;
        if (input.left) velocity.vx = -speed;
        if (input.right) velocity.vx = speed;
        if (input.up) velocity.vy = -speed;
        if (input.down) velocity.vy = speed;
      }

      if (world.hasComponent(id, 'animation')) {
        const anim = world.getComponent(id, 'animation')!;
        if (velocity.vx < 0) anim.facing = 'left';
        if (velocity.vx > 0) anim.facing = 'right';
        anim.onGround = physics.grounded;
        anim.current = physics.grounded
          ? Math.abs(velocity.vx) > 10
            ? 'run'
            : 'idle'
          : 'jump';
      }

      world.addComponent(id, 'velocity', velocity);
      world.addComponent(id, 'physics', physics);
    }
  };
}

export function createGravitySystem(): (world: World, dt: number) => void {
  return (world, dt) => {
    for (const id of world.query('velocity', 'physics')) {
      const velocity = world.getComponent(id, 'velocity')!;
      const physics = world.getComponent(id, 'physics')!;
      if (physics.mode === 'platformer' && physics.gravity > 0) {
        velocity.vy += physics.gravity * dt;
        world.addComponent(id, 'velocity', velocity);
      }
    }
  };
}

export function createIntegrationSystem(): (world: World, dt: number) => void {
  return (world, dt) => {
    for (const id of world.query('position', 'velocity')) {
      const position = world.getComponent(id, 'position')!;
      const velocity = world.getComponent(id, 'velocity')!;
      position.x += velocity.vx * dt;
      position.y += velocity.vy * dt;
      world.addComponent(id, 'position', position);
    }
  };
}

export function createCollisionSystem(): (world: World) => void {
  return (world) => {
    const solids = world.query('position', 'physics', 'solid');
    const movers = world.query('position', 'velocity', 'physics');

    for (const moverId of movers) {
      const position = world.getComponent(moverId, 'position')!;
      const velocity = world.getComponent(moverId, 'velocity')!;
      const physics = world.getComponent(moverId, 'physics')!;

      physics.grounded = false;

      for (const solidId of solids) {
        if (solidId === moverId) continue;

        const solidPos = world.getComponent(solidId, 'position')!;
        const solidBody = world.getComponent(solidId, 'physics')!;

        const mx = position.x - physics.width / 2;
        const my = position.y - physics.height / 2;
        const sx = solidPos.x - solidBody.width / 2;
        const sy = solidPos.y - solidBody.height / 2;

        if (
          mx < sx + solidBody.width &&
          mx + physics.width > sx &&
          my < sy + solidBody.height &&
          my + physics.height > sy
        ) {
          const overlapX =
            Math.min(mx + physics.width - sx, sx + solidBody.width - mx);
          const overlapY =
            Math.min(my + physics.height - sy, sy + solidBody.height - my);

          if (overlapX < overlapY) {
            if (mx + physics.width / 2 < sx + solidBody.width / 2) {
              position.x = sx - physics.width / 2;
            } else {
              position.x = sx + solidBody.width + physics.width / 2;
            }
            velocity.vx = 0;
          } else {
            if (my + physics.height / 2 < sy + solidBody.height / 2) {
              position.y = sy - physics.height / 2;
              velocity.vy = 0;
              physics.grounded = true;
            } else {
              position.y = sy + solidBody.height + physics.height / 2;
              velocity.vy = 0;
            }
          }
        }
      }

      world.addComponent(moverId, 'position', position);
      world.addComponent(moverId, 'velocity', velocity);
      world.addComponent(moverId, 'physics', physics);
    }

    for (const id of world.query('position', 'collectible', 'player')) {
      const collectible = world.getComponent(id, 'collectible')!;
      if (collectible.collected) continue;

      const pos = world.getComponent(id, 'position')!;
      const body = world.getComponent(id, 'physics')!;

      for (const playerId of world.query('position', 'physics', 'player')) {
        const playerPos = world.getComponent(playerId, 'position')!;
        const playerBody = world.getComponent(playerId, 'physics')!;

        const cx = pos.x - body.width / 2;
        const cy = pos.y - body.height / 2;
        const px = playerPos.x - playerBody.width / 2;
        const py = playerPos.y - playerBody.height / 2;

        if (
          cx < px + playerBody.width &&
          cx + body.width > px &&
          cy < py + playerBody.height &&
          cy + body.height > py
        ) {
          collectible.collected = true;
          world.addComponent(id, 'collectible', collectible);
        }
      }
    }
  };
}
