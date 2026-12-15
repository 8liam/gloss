import { parseAppQuery } from './lib/app/app-query';
import { startGameApp } from './components/game-app/game-app.component';

// The game. The engine showcase on the dev sandbox lives at showcase.html.
const canvas = document.getElementById('gloss-canvas');
const uiHost = document.getElementById('ui-root');
if (!(canvas instanceof HTMLCanvasElement) || !uiHost) throw new Error('missing #gloss-canvas or #ui-root');
void startGameApp(canvas, uiHost, parseAppQuery(window.location.search));
