import type { ComponentMap, ComponentName, EntityId } from './components.js';

export type System = (world: World, dt: number) => void;

export class World {
  private nextId = 1;
  private entities = new Set<EntityId>();
  private stores = new Map<ComponentName, Map<EntityId, ComponentMap[ComponentName]>>();
  private queryCache = new Map<string, EntityId[]>();

  createEntity(): EntityId {
    const id = this.nextId++;
    this.entities.add(id);
    this.queryCache.clear();
    return id;
  }

  destroyEntity(id: EntityId): void {
    this.entities.delete(id);
    for (const store of this.stores.values()) {
      store.delete(id);
    }
    this.queryCache.clear();
  }

  addComponent<K extends ComponentName>(id: EntityId, name: K, data: ComponentMap[K]): void {
    if (!this.stores.has(name)) {
      this.stores.set(name, new Map());
    }
    this.stores.get(name)!.set(id, data);
    this.queryCache.clear();
  }

  getComponent<K extends ComponentName>(id: EntityId, name: K): ComponentMap[K] | undefined {
    return this.stores.get(name)?.get(id) as ComponentMap[K] | undefined;
  }

  hasComponent(id: EntityId, name: ComponentName): boolean {
    return this.stores.get(name)?.has(id) ?? false;
  }

  query(...names: ComponentName[]): EntityId[] {
    const key = names.join(',');
    const cached = this.queryCache.get(key);
    if (cached) return cached;

    const [first, ...rest] = names;
    const firstStore = this.stores.get(first);
    if (!firstStore) return [];

    const result: EntityId[] = [];
    for (const id of firstStore.keys()) {
      if (rest.every((name) => this.hasComponent(id, name))) {
        result.push(id);
      }
    }
    this.queryCache.set(key, result);
    return result;
  }

  getAllEntities(): EntityId[] {
    return [...this.entities];
  }
}

export class SystemScheduler {
  private systems: System[] = [];

  add(system: System): void {
    this.systems.push(system);
  }

  run(world: World, dt: number): void {
    for (const system of this.systems) {
      system(world, dt);
    }
  }
}
