import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const site = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
const booking = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
const scene = await readFile(new URL('../website/pac-3d-scene.js', import.meta.url), 'utf8');

assert.match(site, /id="pac-site-3d"/, 'home page contains an interactive 3D SUV stage');
assert.match(site, /id="pac-transformation-3d"/, 'home page contains the scroll-led wash transformation');
assert.match(site, /pac-3d-scene\.js/, 'home page loads the shared 3D engine');
assert.match(booking, /id="pac-booking-3d"/, 'booking page contains its own interactive 3D SUV stage');
assert.match(booking, /pac-3d-scene\.js/, 'booking page loads the shared 3D engine');
assert.match(scene, /procedural-suv-v1/, '3D scene builds its SUV locally');
assert.match(scene, /new THREE\.BoxGeometry/, '3D vehicle body geometry is present');
assert.match(scene, /new THREE\.CylinderGeometry/, '3D wheel geometry is present');
assert.doesNotMatch(scene, /https?:\/\/[^'"]+\.glb/, '3D scene has no remote GLB dependency');
assert.match(site, /opacity:\.9/, 'mobile home scene is clearly visible');
assert.match(booking, /opacity:\.9/, 'mobile booking scene is clearly visible');

console.log('Public website 3D regression checks passed for desktop/mobile home and booking pages.');
