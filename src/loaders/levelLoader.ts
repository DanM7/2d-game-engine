import { z } from 'zod';

export const SpriteManifestSchema = z.object({
  key: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  color: z.string().optional(),
  tint: z.number().optional(),
});

export const AnimationManifestSchema = z.object({
  name: z.string(),
  frames: z.array(z.string()),
  frameRate: z.number().positive().default(8),
  repeat: z.number().default(-1),
});

export const EntitySchema = z.object({
  id: z.string(),
  type: z.enum(['player', 'solid', 'collectible']),
  x: z.number(),
  y: z.number(),
  width: z.number().positive().default(32),
  height: z.number().positive().default(32),
  sprite: z.string().optional(),
  color: z.string().optional(),
  points: z.number().optional(),
  gravity: z.number().optional(),
  maxSpeed: z.number().optional(),
  jumpForce: z.number().optional(),
  mode: z.enum(['platformer', 'topdown']).optional(),
});

export const LevelSchema = z.object({
  name: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  backgroundColor: z.string().default('#1a1a2e'),
  mode: z.enum(['platformer', 'topdown']).default('platformer'),
  entities: z.array(EntitySchema),
  sprites: z.array(SpriteManifestSchema).default([]),
  animations: z.array(AnimationManifestSchema).default([]),
});

export type LevelData = z.infer<typeof LevelSchema>;
export type EntityData = z.infer<typeof EntitySchema>;
export type SpriteManifest = z.infer<typeof SpriteManifestSchema>;

export async function loadLevel(url: string): Promise<LevelData> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load level: ${url}`);
  }
  const json: unknown = await response.json();
  return LevelSchema.parse(json);
}

export function validateLevel(data: unknown): LevelData {
  return LevelSchema.parse(data);
}
