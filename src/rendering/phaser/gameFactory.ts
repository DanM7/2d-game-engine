import Phaser from 'phaser';
import type { LevelData, SpriteManifest } from '../../loaders/levelLoader.js';
import type { World } from '../../ecs/world.js';
import type { EntityId } from '../../ecs/components.js';
import { setKeyboardInput, setTouchInput, type TouchInput } from '../../ecs/systems.js';

export interface PhaserSyncContext {
  world: World;
  entitySprites: Map<EntityId, Phaser.GameObjects.Rectangle>;
  cameraTarget?: EntityId;
}

export function createPhaserGame(
  parent: string | HTMLElement,
  level: LevelData,
  onReady: (scene: EngineScene) => void,
): Phaser.Game {
  class BootScene extends Phaser.Scene {
    constructor() {
      super('boot');
    }

    preload(): void {
      generateTextures(this, level.sprites);
    }

    create(): void {
      this.scene.start('engine');
    }
  }

  class EngineSceneImpl extends Phaser.Scene implements EngineScene {
    syncContext!: PhaserSyncContext;
    level = level;
    onReady = onReady;

    constructor() {
      super('engine');
    }

    create(): void {
      this.cameras.main.setBackgroundColor(this.level.backgroundColor);
      this.cameras.main.setBounds(0, 0, this.level.width, this.level.height);
      this.syncContext = {
        world: null as unknown as World,
        entitySprites: new Map(),
      };
      this.onReady(this);
    }

    setWorld(world: World): void {
      this.syncContext.world = world;
    }

    syncSprites(): void {
      const { world, entitySprites } = this.syncContext;

      for (const id of world.getAllEntities()) {
        const position = world.getComponent(id, 'position');
        const sprite = world.getComponent(id, 'sprite');
        const collectible = world.getComponent(id, 'collectible');

        if (!position || !sprite) continue;
        if (collectible?.collected) {
          entitySprites.get(id)?.destroy();
          entitySprites.delete(id);
          continue;
        }

        let obj = entitySprites.get(id);
        if (!obj) {
          obj = this.add.rectangle(position.x, position.y, sprite.width, sprite.height, sprite.tint ?? 0xffffff);
          obj.setStrokeStyle(2, 0x000000, 0.3);
          entitySprites.set(id, obj);
        }

        obj.setPosition(position.x, position.y);
        obj.setFillStyle(sprite.tint ?? 0xffffff);

        const anim = world.getComponent(id, 'animation');
        if (anim) {
          obj.setScale(anim.facing === 'left' ? -1 : 1, 1);
        }
      }

      if (this.syncContext.cameraTarget !== undefined) {
        const target = world.getComponent(this.syncContext.cameraTarget, 'position');
        if (target) {
          this.cameras.main.centerOn(target.x, target.y);
        }
      }
    }
  }

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: Math.min(window.innerWidth, 800),
    height: Math.min(window.innerHeight, 600),
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, EngineSceneImpl],
    backgroundColor: level.backgroundColor,
  });
}

export interface EngineScene extends Phaser.Scene {
  level: LevelData;
  syncContext: PhaserSyncContext;
  setWorld(world: World): void;
  syncSprites(): void;
}

function generateTextures(scene: Phaser.Scene, sprites: SpriteManifest[]): void {
  for (const sprite of sprites) {
    const g = scene.make.graphics({ x: 0, y: 0 });
    const color = Phaser.Display.Color.HexStringToColor(sprite.color ?? '#ffffff').color;
    g.fillStyle(color, 1);
    g.fillRect(0, 0, sprite.width, sprite.height);
    g.generateTexture(sprite.key, sprite.width, sprite.height);
    g.destroy();
  }
}

export function setupKeyboard(scene: Phaser.Scene): void {
  const cursors = scene.input.keyboard!.createCursorKeys();
  const wasd = scene.input.keyboard!.addKeys({
    W: Phaser.Input.Keyboard.KeyCodes.W,
    A: Phaser.Input.Keyboard.KeyCodes.A,
    S: Phaser.Input.Keyboard.KeyCodes.S,
    D: Phaser.Input.Keyboard.KeyCodes.D,
    SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
  }) as Record<string, Phaser.Input.Keyboard.Key>;

  scene.events.on('update', () => {
    setKeyboardInput({
      left: cursors.left.isDown || wasd.A.isDown,
      right: cursors.right.isDown || wasd.D.isDown,
      up: cursors.up.isDown || wasd.W.isDown,
      down: cursors.down.isDown || wasd.S.isDown,
      jump: wasd.SPACE.isDown,
    });
  });
}

export function setupTouchControls(scene: Phaser.Scene): void {
  const width = scene.scale.width;
  const height = scene.scale.height;
  const btnSize = Math.min(70, width * 0.15);
  const pad = 20;

  const makeButton = (x: number, y: number, label: string, color: number) => {
    const bg = scene.add.circle(x, y, btnSize / 2, color, 0.35);
    bg.setScrollFactor(0).setDepth(1000).setInteractive();
    const text = scene.add.text(x, y, label, { fontSize: `${btnSize * 0.35}px`, color: '#fff' });
    text.setOrigin(0.5).setScrollFactor(0).setDepth(1001);
    return { bg, text, active: false };
  };

  const left = makeButton(pad + btnSize, height - pad - btnSize, '◀', 0x4444aa);
  const right = makeButton(pad + btnSize * 2.5, height - pad - btnSize, '▶', 0x4444aa);
  const jump = makeButton(width - pad - btnSize, height - pad - btnSize, '⬆', 0xaa4444);
  const up = makeButton(width - pad - btnSize * 2.5, height - pad - btnSize, '▲', 0x44aa44);

  const bind = (btn: ReturnType<typeof makeButton>, key: keyof TouchInput) => {
    btn.bg.on('pointerdown', () => {
      btn.active = true;
      setTouchInput({ [key]: true });
    });
    btn.bg.on('pointerup', () => {
      btn.active = false;
      setTouchInput({ [key]: false });
    });
    btn.bg.on('pointerout', () => {
      if (btn.active) {
        btn.active = false;
        setTouchInput({ [key]: false });
      }
    });
  };

  bind(left, 'left');
  bind(right, 'right');
  bind(jump, 'jump');
  bind(up, 'up');

  scene.scale.on('resize', () => {
    const w = scene.scale.width;
    const h = scene.scale.height;
    const size = Math.min(70, w * 0.15);
    left.bg.setPosition(pad + size, h - pad - size);
    left.text.setPosition(pad + size, h - pad - size);
    right.bg.setPosition(pad + size * 2.5, h - pad - size);
    right.text.setPosition(pad + size * 2.5, h - pad - size);
    jump.bg.setPosition(w - pad - size, h - pad - size);
    jump.text.setPosition(w - pad - size, h - pad - size);
    up.bg.setPosition(w - pad - size * 2.5, h - pad - size);
    up.text.setPosition(w - pad - size * 2.5, h - pad - size);
  });
}
