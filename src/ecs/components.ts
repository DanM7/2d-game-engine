export type EntityId = number;

export interface ComponentMap {
  position: Position;
  velocity: Velocity;
  sprite: SpriteRef;
  animation: AnimationState;
  input: InputState;
  physics: PhysicsBody;
  player: PlayerTag;
  solid: SolidTag;
  collectible: CollectibleTag;
}

export type ComponentName = keyof ComponentMap;

export interface Position {
  x: number;
  y: number;
}

export interface Velocity {
  vx: number;
  vy: number;
}

export interface SpriteRef {
  key: string;
  width: number;
  height: number;
  tint?: number;
}

export interface AnimationState {
  current: string;
  facing: 'left' | 'right';
  onGround: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
}

export interface PhysicsBody {
  width: number;
  height: number;
  gravity: number;
  maxSpeed: number;
  jumpForce: number;
  grounded: boolean;
  mode: 'platformer' | 'topdown';
}

export interface PlayerTag {
  id: string;
}

export interface SolidTag {
  static: boolean;
}

export interface CollectibleTag {
  points: number;
  collected: boolean;
}

export interface AABB {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getAABB(position: Position, body: Pick<PhysicsBody, 'width' | 'height'>): AABB {
  return {
    x: position.x - body.width / 2,
    y: position.y - body.height / 2,
    width: body.width,
    height: body.height,
  };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
