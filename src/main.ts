import { VIEW_H, VIEW_W } from './config';
import { Game } from './game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Canvas 2D no disponible');
ctx.imageSmoothingEnabled = false;

const game = new Game(ctx);
// hook de depuración (dev)
(window as unknown as { __game: Game }).__game = game;
