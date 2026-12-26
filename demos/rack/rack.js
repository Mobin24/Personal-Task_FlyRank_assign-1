import * as THREE from 'three';

const NAMES = ['web-01', 'web-02', 'api-01', 'db-01', 'cache-01', 'backup-01'];
const FINISH = {
  graphite: { color: 0x39414f, metalness: 0.5, roughness: 0.55 },
  steel: { color: 0xaab4c2, metalness: 0.85, roughness: 0.32 },
  navy: { color: 0x1c3f73, metalness: 0.4, roughness: 0.45 }
};
const OK = 0x3ddc97, BAD = 0xff4d3d;
const $ = id => document.getElementById(id);

export function start() {
  const stage = $('stage');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); // cap the work on phones
  renderer.domElement.setAttribute('aria-hidden', 'true');  // the panel has the same controls

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8593a8, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc58a, 1.8); rim.position.set(-5, 2, -3); scene.add(rim);

  // Everything is made from boxes, so there is no model file to download.
  const rack = new THREE.Group(); scene.add(rack);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const add = (parent, material, size, pos) => {
    const m = new THREE.Mesh(box, material); m.scale.set(...size); m.position.set(...pos); parent.add(m); return m;
  };
  const frame = new THREE.MeshStandardMaterial({ color: 0x1b212b, metalness: 0.5, roughness: 0.5 });
  for (const x of [-1.08, 1.08]) for (const z of [-0.95, 0.95]) add(rack, frame, [0.12, 3.9, 0.12], [x, 0, z]);
  for (const y of [-1.95, 1.95]) add(rack, frame, [2.28, 0.12, 2.02], [0, y, 0]);
  add(rack, frame, [2.1, 3.8, 0.05], [0, 0, -0.96]);

  const finish = new THREE.MeshStandardMaterial(FINISH.graphite);
  const dark = new THREE.MeshStandardMaterial({ color: 0x0d1118, roughness: 0.8 });
  const servers = NAMES.map((name, i) => {
    const g = new THREE.Group(); g.position.y = 1.52 - i * 0.61; g.userData.index = i;
    add(g, finish, [2, 0.5, 1.8], [0, 0, 0]);
    for (let b = 0; b < 6; b++) add(g, dark, [0.2, 0.34, 0.03], [-0.42 + b * 0.24, 0, 0.91]);
    const led = new THREE.MeshBasicMaterial({ color: OK });
    add(g, led, [0.09, 0.09, 0.04], [-0.82, 0.06, 0.92]);
    add(g, led, [0.09, 0.03, 0.04], [-0.82, -0.09, 0.92]);
    rack.add(g);
    $('server').add(new Option(name, i));
    return { name, g, led, fault: false };
  });

  let selected = -1, angle = -28, shown = -28, raf = 0, last = 0;

  // Draw only while something is moving. An idle scene costs no battery.
  function tick(now) {
    const k = still ? 1 : 1 - Math.exp(-Math.min((now - last) / 1000, 0.05) * 9); last = now;
    let moving = Math.abs(angle - shown) > 0.05;
    shown += (angle - shown) * k;
    rack.rotation.y = THREE.MathUtils.degToRad(shown);
    servers.forEach((s, i) => {
      const goal = i === selected ? 0.95 : 0;
      s.g.position.z += (goal - s.g.position.z) * k;
      if (Math.abs(goal - s.g.position.z) > 0.002) moving = true;
    });
    renderer.render(scene, camera);
    raf = moving ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(tick); } };

  function report() {
    const s = servers[selected];
    const failed = servers.filter(x => x.fault).map(x => x.name);
    $('fault').disabled = !s;
    $('fault').textContent = s?.fault ? 'Clear the fault' : 'Simulate a fault';
    $('status').textContent = (s ? `${s.name} is pulled out and ${s.fault ? 'has a fault' : 'healthy'}. ` : 'All servers are in the rack. ')
      + (failed.length ? `Faults: ${failed.join(', ')}.` : 'No faults.');
  }
  function select(i) { selected = i; $('server').value = i; report(); wake(); }
  function turn(deg) { angle = Math.max(-180, Math.min(180, deg)); $('turn').value = angle; wake(); }

  $('server').addEventListener('change', e => select(Number(e.target.value)));
  $('turn').addEventListener('input', e => turn(Number(e.target.value)));
  $('finish').addEventListener('change', e => { const f = FINISH[e.target.value]; finish.color.set(f.color); finish.metalness = f.metalness; finish.roughness = f.roughness; wake(); });
  $('fault').addEventListener('click', () => { const s = servers[selected]; s.fault = !s.fault; s.led.color.set(s.fault ? BAD : OK); report(); wake(); });

  // Pointer: a drag turns the rack, a short tap selects a server.
  const el = renderer.domElement, ray = new THREE.Raycaster();
  let down = null;
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, angle, moved: false }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 5) down.moved = true;
    if (down.moved) turn(Math.round(down.angle + dx * 0.4));
  });
  el.addEventListener('pointercancel', () => { down = null; });
  el.addEventListener('pointerup', e => {
    const tap = down && !down.moved; down = null;
    if (!tap) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const hit = ray.intersectObjects(servers.map(s => s.g))[0];
    if (hit) { const i = hit.object.parent.userData.index; select(i === selected ? -1 : i); }
  });

  new ResizeObserver(() => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.set(0, 0.9, Math.max(9.3, 6.6 / camera.aspect)); // step back on narrow screens
    camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    renderer.render(scene, camera); wake();
  }).observe(stage);

  $('fallback').remove();
  stage.prepend(el);
  $('controls').disabled = false;
  report();
}
