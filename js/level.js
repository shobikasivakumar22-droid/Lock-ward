/* ==========================================================================
   LOCKED WARD — Level Runtime Wrapper
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { Door, ItemPickup, Terminal, Generator, Switch, Hazard } = LW;

  /** Runtime instance of a hospital ward floor built from a static level config. */
  class Level {
    constructor(config) {
      this.cfg = config;
      this.id = config.id;
      this.name = config.name;
      this.mapWidth = config.mapWidth;
      this.mapHeight = config.mapHeight;

      this.walls = config.walls.map((w) => ({ ...w }));
      this.furniture = config.furniture.map((f) => ({ ...f }));
      this.doors = config.doors.map((d) => new Door(d));
      this.items = config.items.map((it) => new ItemPickup(it));
      this.terminals = config.terminals.map((t) => new Terminal(t));
      this.generators = config.generators.map((g) => new Generator(g));
      this.switches = config.switches.map((s) => new Switch(s));
      this.hazards = config.hazards.map((h) => new Hazard(h));
      this.cables = config.cables || [];
      this.lights = config.lights || [];

      this.sequenceStates = {};
      if (config.sequencePuzzles) {
        Object.keys(config.sequencePuzzles).forEach((key) => {
          this.sequenceStates[key] = {
            ...config.sequencePuzzles[key],
            step: 0,
            powerAdded: 0,
            completed: false
          };
        });
      }
    }

    /** Collect all solid bounding rectangles that block player movement. */
    getSolidRects() {
      const solids = [];
      for (let i = 0; i < this.walls.length; i++) solids.push(this.walls[i]);
      for (let i = 0; i < this.furniture.length; i++) {
        if (this.furniture[i].solid) solids.push(this.furniture[i]);
      }
      for (let i = 0; i < this.doors.length; i++) {
        if (!this.doors[i].isPassable()) solids.push(this.doors[i]);
      }
      for (let i = 0; i < this.generators.length; i++) solids.push(this.generators[i]);
      return solids;
    }

    /** Look up a door entity by its configured string ID. */
    getDoorById(id) {
      return this.doors.find((d) => d.id === id) || null;
    }

    /** Update doors, generators, and hazards; return doors newly unlocked by grid power. */
    update(dt, time, power) {
      const unlockedDoors = [];
      for (const door of this.doors) {
        if (door.update(dt, time, power)) {
          unlockedDoors.push(door);
        }
      }
      for (const gen of this.generators) gen.update(dt);
      for (const hazard of this.hazards) hazard.update(dt, time);
      return unlockedDoors;
    }
  }

  LW.Level = Level;
})(typeof window !== 'undefined' ? window : globalThis);
