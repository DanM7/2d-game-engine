import { createEngine } from '../../src/engine.js';

const scoreEl = document.getElementById('score')!;

await createEngine({
  parent: 'game',
  levelUrl: './assets/level.json',
  onScoreChange: (score) => {
    scoreEl.textContent = `Score: ${score}`;
  },
});
