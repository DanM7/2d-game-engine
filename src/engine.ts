import Phaser from 'phaser';
import { World, SystemScheduler } from './ecs/world.js';
import type { EntityData, LevelData } from './loaders/levelLoader.js';
import {
  createCollisionSystem,
  createGravitySystem,
  createInputSystem,
  createIntegrationSystem,
  createMovementSystem,
} from './ecs/systems.js';
import { createPhaserGame, setupKeyboard, setupTouchControls, type EngineScene } from './rendering/phaser/gameFactory.js';

export interface EngineOptions {
  parent: string | HTMLElement;
  levelUrl: string;
  onScoreChange?: (score: number) => void;
}

export class Engine {
  private world = new World();
  private scheduler = new SystemScheduler();
  private game: Phaser.Game | null = null;
  private scene: EngineScene | null = null;
  private level: LevelData | null = null;
  private onScoreChange?: (score: number) => void;

  constructor(private options: EngineOptions) {
    this.onScoreChange = options.onScoreChange;
  }

  async start(): Promise<void> {
    const { loadLevel } = await import('./loaders/levelLoader.js');
    this.level = await loadLevel(this.options.levelUrl);

    this.scheduler.add(createInputSystem());
    this.scheduler.add(createMovementSystem());
    this.scheduler.add(createGravitySystem());
    this.scheduler.add(createIntegrationSystem());
    this.scheduler.add(createCollisionSystem());

    this.game = createPhaserGame(this.options.parent, this.level, (scene) => {
      this.scene = scene;
      this.buildWorld(this.level!);
      scene.setWorld(this.world);
      setupKeyboard(scene);
      setupTouchControls(scene);

      scene.events.on('update', (_time: number, delta: number) => {
        this.scheduler.run(this.world, delta / 1000);
        scene.syncSprites();
        this.updateScore();
      });
    });
  }

  private buildWorld(level: LevelData): void {
    for (const entity of level.entities) {
      this.spawnEntity(entity, level.mode);
    }
  }

  private spawnEntity(data: EntityData, defaultMode: 'platformer' | 'topdown'): void {
    const id = this.world.createEntity();
    const mode = data.mode ?? defaultMode;
    const color = data.color ?? '#ffffff';
    const tint = Phaser.Display.Color.HexStringToColor(color).color;

    this.world.addComponent(id, 'position', { x: data.x, y: data.y });
    this.world.addComponent(id, 'velocity', { vx: 0, vy: 0 });
    this.world.addComponent(id, 'sprite', {
      key: data.sprite ?? data.type,
      width: data.width,
      height: data.height,
      tint,
    });
    this.world.addComponent(id, 'physics', {
      width: data.width,
      height: data.height,
      gravity: data.gravity ?? (mode === 'platformer' ? 900 : 0),
      maxSpeed: data.maxSpeed ?? 200,
      jumpForce: data.jumpForce ?? 350,
      grounded: false,
      mode,
    });

    if (data.type === 'player') {
      this.world.addComponent(id, 'player', { id: data.id });
      this.world.addComponent(id, 'input', {
        left: false,
        right: false,
        up: false,
        down: false,
        jump: false,
        jumpPressed: false,
      });
      this.world.addComponent(id, 'animation', {
        current: 'idle',
        facing: 'right',
        onGround: false,
      });
      if (this.scene) {
        this.scene.syncContext.cameraTarget = id;
      }
    }

    if (data.type === 'solid') {
      this.world.addComponent(id, 'solid', { static: true });
    }

    if (data.type === 'collectible') {
      this.world.addComponent(id, 'collectible', {
        points: data.points ?? 10,
        collected: false,
      });
    }
  }

  private updateScore(): void {
    if (!this.onScoreChange) return;
    let score = 0;
    for (const id of this.world.query('collectible')) {
      const c = this.world.getComponent(id, 'collectible')!;
      if (c.collected) score += c.points;
    }
    this.onScoreChange(score);
  }

  destroy(): void {
    this.game?.destroy(true);
  }
}

export async function createEngine(options: EngineOptions): Promise<Engine> {
  const engine = new Engine(options);
  await engine.start();
  return engine;
}
