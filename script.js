import fvAnima from './js/fvAnima.js';
import WebGLApp from './js/webgl.js';

window.addEventListener('DOMContentLoaded', async () => {
    const app = new WebGLApp();
    window.addEventListener('resize', app.resize, false);
    app.init('webgl');
    await app.load();
    await app.setup();
    app.render();
    const anima = new fvAnima()
});