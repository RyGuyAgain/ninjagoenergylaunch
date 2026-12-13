import './style.css';
import { GameManager } from './game/gameManager';
import { GameUI } from './ui/ui';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiRoot = document.getElementById('ui-layer') as HTMLElement | null;

if (!canvas || !uiRoot) {
  throw new Error('Missing #game-canvas or #ui-layer root elements');
}

let ui: GameUI | null = null;
const game = new GameManager(canvas, (snap) => {
  ui?.update(snap);
});
ui = new GameUI(uiRoot, game);

game.init();
