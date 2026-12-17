// 3D perfume lab
const LAB = (() => {
  const L = {};
  let renderer, scene, camera, gfx = 'low', low = true;
  const TOP = 0.9, ORG = {x: 0, z: 0.05}, FLASK = new THREE.Vector3(0, TOP, 0.2), STAGE = new THREE.Vector3(0.78, TOP, 0.12);
  const clock = new THREE.Clock();
  let dirty = true, anims = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const VIEWS = {
    title: {pos: V(0.15, 1.5, 1.55), tgt: V(0, 1.05, -0.2)},
    organ: {pos: V(0, 1.4, 0.82), tgt: V(0, 0.97, -0.18)},
    mix: {pos: V(0.03, 1.2, 0.66), tgt: V(0, 0.99, 0.17)},
    bottle: {pos: V(0.7, 1.14, 0.55), tgt: V(0.78, 0.94, 0.08)},
    shelf: {pos: V(-0.5, 1.52, 0.3), tgt: V(-0.62, 1.42, -0.95)},
  };
  let camFrom = null, camTo = VIEWS.title, camT = 1, curTgt = VIEWS.title.tgt.clone(), titleDrift = true;

  // ---------- textures ----------
  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = low ? 2 : 8;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function marbleTex() {
    return canvasTex(1024, 1024, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1a1416'); gr.addColorStop(1, '#0f0b0d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0, .025)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
      const vein = (col, wid, a) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = wid; g.beginPath(); let x = rnd(-100, w), y = rnd(-100, 0); g.moveTo(x, y);
        for (let k = 0; k < 14; k++) { const nx = x + rnd(-40, 140), ny = y + rnd(40, 120); g.quadraticCurveTo(x + rnd(-60, 60), y + rnd(0, 60), nx, ny); x = nx; y = ny; } g.stroke(); g.globalAlpha = 1; };
      for (let i = 0; i < 7; i++) { vein('#c9a14a', rnd(2, 5), .14); vein('#e8d29a', rnd(.6, 1.4), .55); }
      for (let i = 0; i < 12; i++) vein('#ffffff', rnd(.4, 1.2), .12);
    });
  }
  function wallTex() {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#3e101a'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const cx = x * 128 + (y % 2 ? 64 : 0), cy = y * 128 + 64;
        g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.fillStyle = 'rgba(120,40,56,.22)';
        g.beginPath(); g.ellipse(cx, cy, 18, 38, 0, 0, 7); g.fill(); g.stroke();
        for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 26, cy + 14, 10, 24, s * .6, 0, 7); g.fill(); g.stroke(); }
        g.beginPath(); g.arc(cx, cy - 46, 6, 0, 7); g.fill();
      }
    }, [3, 1.6]);
  }
  function woodTex() {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#2a1810'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${rnd(10, 70)},${rnd(5, 30)},${rnd(0, 20)},${rnd(.2, .5)})`; g.lineWidth = rnd(1, 4); const y = rnd(0, h);
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd(-8, 8), w * .6, y + rnd(-8, 8), w, y + rnd(-6, 6)); g.stroke(); }
      for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, i * 64, w, 2); }
    }, [4, 4]);
  }
  function glowTex(inner = 'rgba(255,220,160,1)') {
    return canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, inner); r.addColorStop(.25, 'rgba(255,170,90,.55)'); r.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  }
  function softDot() {
    return canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  }
  function shadowTex() {
    return canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(.6, 'rgba(0,0,0,.18)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  }
  let SHADOW_T;
  function contact(x, z, r, y = TOP, o = 1) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({map: SHADOW_T, transparent: true, depthWrite: false, opacity: o}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.0008, z); m.renderOrder = 1; scene.add(m); return m;
  }

  // ---------- materials ----------
  const M = {};
  function mats() {
    M.gold = new THREE.MeshStandardMaterial({color: 0xc9a14a, metalness: 1, roughness: .22});
    M.goldSoft = new THREE.MeshStandardMaterial({color: 0xb8904a, metalness: 1, roughness: .4});
    M.lacquer = new THREE.MeshPhysicalMaterial({color: 0x120c0e, roughness: .32, clearcoat: 1, clearcoatRoughness: .15});
    M.oxblood = new THREE.MeshPhysicalMaterial({color: 0x5a1420, roughness: .5, clearcoat: .6, clearcoatRoughness: .3});
    M.marble = new THREE.MeshPhysicalMaterial({map: marbleTex(), roughness: .18, clearcoat: 1, clearcoatRoughness: .08});
    M.wall = new THREE.MeshStandardMaterial({map: wallTex(), roughness: .85});
    M.wood = new THREE.MeshStandardMaterial({map: woodTex(), roughness: .55});
    M.cork = new THREE.MeshStandardMaterial({color: 0xb08a5a, roughness: .9});
    M.rubber = new THREE.MeshPhysicalMaterial({color: 0x6a1424, roughness: .45, clearcoat: .5});
    M.glass = glassMat(0xffffff);
  }
  function glassMat(color, o = {}) {
    if (!low) return new THREE.MeshPhysicalMaterial(Object.assign({color, metalness: 0, roughness: .04, transmission: 1, thickness: .004, ior: 1.5, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: .05, specularIntensity: 1}, o));
    return new THREE.MeshPhysicalMaterial(Object.assign({color, metalness: 0, roughness: .06, transparent: true, opacity: .24, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false}, o));
  }
  L.glassMat = (c, o) => glassMat(c, o);

  // ---------- init ----------
  function init(el) {
    THREE.ColorManagement.legacyMode = false;
    try { gfx = localStorage.getItem('perfume-gfx') || 'low'; } catch (e) {}
    if (!['low', 'med', 'high'].includes(gfx)) gfx = 'low'; low = gfx === 'low'; L.gfx = gfx; L.low = low;
    renderer = new THREE.WebGLRenderer({antialias: !low, powerPreference: 'high-performance'});
    renderer.setPixelRatio(low ? Math.min(devicePixelRatio, 1) * 0.8 : gfx === 'med' ? Math.min(devicePixelRatio, 1) : Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !low; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
    renderer.localClippingEnabled = true;
    el.appendChild(renderer.domElement);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c0809); scene.fog = new THREE.Fog(0x0c0809, 3.5, 7);
    camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.02, 30);
    camera.position.copy(VIEWS.title.pos); camera.lookAt(VIEWS.title.tgt);
    addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); dirty = true; });
    SHADOW_T = shadowTex();
    env(); mats(); lights(); room(); counter(); organ(); flask(); dropper(); alcoholBottle(); stage(); decor(); shelf(); dust();
    renderer.shadowMap.needsUpdate = true;
    L.scene = scene; L.camera = camera; L.renderer = renderer;
    loop();
  }
  function env() {
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), new THREE.MeshBasicMaterial({color: 0x3a1a20, side: THREE.BackSide})));
    const panel = (c, x, y, z, w, h, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: c, side: THREE.DoubleSide})); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); es.add(p); };
    panel(0xfff0dd, 0, 2.4, 0, 3, 1.4, 0, Math.PI / 2); panel(0xffc890, 3, 1.4, -2, 2, 1.2, -Math.PI / 3); panel(0xb8c8ff, -4.9, 1.6, 0, 1.4, 1.8, Math.PI / 2);
    panel(0xffe0d0, 0, 1.2, 4.9, 4, .8, Math.PI); panel(0xff9a70, -2, .6, -4.9, 1, .5);
    scene.environment = pm.fromScene(es, .03).texture;
  }
  let candleLight;
  function lights() {
    scene.add(new THREE.HemisphereLight(0xffe8e0, 0x2a1018, .55));
    const key = new THREE.SpotLight(0xffe2c0, 2.4, 6, .62, .65, 1.3); key.position.set(.6, 2.55, .9); key.target.position.set(0, TOP, 0); scene.add(key, key.target);
    if (!low) { key.castShadow = true; key.shadow.mapSize.set(gfx === 'high' ? 2048 : 1024, gfx === 'high' ? 2048 : 1024); key.shadow.bias = -.0003; key.shadow.normalBias = .01; key.shadow.radius = 4; }
    const rim = new THREE.SpotLight(0xff9ab0, 1.2, 6, .8, .8, 1.4); rim.position.set(-1.4, 2.2, -.6); rim.target.position.set(.2, TOP, 0); scene.add(rim, rim.target);
    const moon = new THREE.DirectionalLight(0x9ab0ff, .35); moon.position.set(1.5, 2, -2); scene.add(moon);
    candleLight = new THREE.PointLight(0xffa860, .9, 1.6, 2); candleLight.position.set(-.82, TOP + .2, -.05); scene.add(candleLight);
  }
  function room() {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), M.wall); wall.position.set(0, 1.6, -1.2); scene.add(wall);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.2), M.wall); side.rotation.y = Math.PI / 2; side.position.set(-2.2, 1.6, .5); scene.add(side);
    const side2 = side.clone(); side2.rotation.y = -Math.PI / 2; side2.position.x = 2.2; scene.add(side2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), M.wood); floor.rotation.x = -Math.PI / 2; floor.position.z = .5; scene.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({color: 0x140c0e})); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.1, .5); scene.add(ceil);
    // wainscoting
    const wain = new THREE.Mesh(new THREE.BoxGeometry(6, .9, .03), M.lacquer); wain.position.set(0, .45, -1.18); scene.add(wain);
    for (let i = -6; i <= 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.36, .6, .012), M.lacquer); p.position.set(i * .44, .45, -1.16); scene.add(p);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(.38, .008, .014), M.goldSoft); fr.position.set(i * .44, .76, -1.16); scene.add(fr); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6, .03, .05), M.gold); rail.position.set(0, .92, -1.17); scene.add(rail);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(6, .08, .08), M.lacquer); crown.position.set(0, 3.04, -1.16); scene.add(crown);
    // arched window with moon
    const win = new THREE.Group(); win.position.set(1.25, 1.75, -1.17);
    const sky = canvasTex(256, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0c24'); gr.addColorStop(1, '#3a1a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.2, .9)})`; g.fillRect(rnd(0, w), rnd(0, h * .8), 1.5, 1.5); }
      const m = g.createRadialGradient(170, 90, 0, 170, 90, 60); m.addColorStop(0, 'rgba(255,248,230,1)'); m.addColorStop(.42, 'rgba(255,245,220,1)'); m.addColorStop(.5, 'rgba(255,230,200,.35)'); m.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h);
      g.fillStyle = '#070512'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 32 - 10, h); g.lineTo(i * 32 + 6, h - rnd(40, 110)); g.lineTo(i * 32 + 22, h); g.fill(); } });
    const shp = new THREE.Shape(); shp.moveTo(-.32, -.5); shp.lineTo(.32, -.5); shp.lineTo(.32, .18); shp.absarc(0, .18, .32, 0, Math.PI, false); shp.lineTo(-.32, -.5);
    const pane = new THREE.Mesh(new THREE.ShapeGeometry(shp, 24), new THREE.MeshBasicMaterial({map: sky})); const uv = pane.geometry.attributes.uv, pp = pane.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + .32) / .64, (pp.getY(i) + .5) / 1.0); win.add(pane);
    const fr = new THREE.Shape(); fr.moveTo(-.37, -.55); fr.lineTo(.37, -.55); fr.lineTo(.37, .18); fr.absarc(0, .18, .37, 0, Math.PI, false); fr.lineTo(-.37, -.55); fr.holes.push(shp);
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, {depth: .04, bevelEnabled: false, curveSegments: 24}), M.lacquer); win.add(frame);
    const mull = new THREE.Mesh(new THREE.BoxGeometry(.02, 1.0, .03), M.lacquer); mull.position.set(0, -.0, .01); win.add(mull);
    const mull2 = new THREE.Mesh(new THREE.BoxGeometry(.64, .02, .03), M.lacquer); mull2.position.set(0, .05, .01); win.add(mull2);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(.86, .03, .12), M.gold); sill.position.set(0, -.57, .05); win.add(sill);
    scene.add(win);
    // curtains
    const cm = new THREE.MeshStandardMaterial({color: 0x4a0e1a, roughness: .9, side: THREE.DoubleSide});
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(.34, 1.5, 24, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 60) * .02);
      g.computeVertexNormals(); const c = new THREE.Mesh(g, cm); c.position.set(1.25 + s * .5, 1.65, -1.1); scene.add(c); }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1.3, 8), M.gold); rod.rotation.z = Math.PI / 2; rod.position.set(1.25, 2.42, -1.1); scene.add(rod);
  }
  function counter() {
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, .05, .95), M.marble); top.position.set(0, TOP - .025, -.12); top.receiveShadow = true; scene.add(top);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.62, .012, .012), M.gold); edge.position.set(0, TOP - .05, .36); scene.add(edge);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, TOP - .05, .85), M.oxblood); body.position.set(0, (TOP - .05) / 2, -.14); scene.add(body);
    for (let i = 0; i < 5; i++) { const x = -1 + i * .5;
      const door = new THREE.Mesh(new THREE.BoxGeometry(.44, .62, .015), M.oxblood); door.position.set(x, .44, .29); scene.add(door);
      const inset = new THREE.Mesh(new THREE.BoxGeometry(.36, .52, .01), M.lacquer); inset.position.set(x, .44, .3); scene.add(inset);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.014, 16, 12), M.gold); knob.position.set(x + .15, .5, .315); scene.add(knob); }
    const kick = new THREE.Mesh(new THREE.BoxGeometry(2.5, .08, .02), M.lacquer); kick.position.set(0, .04, .3); scene.add(kick);
  }

  // ---------- perfume organ ----------
  const vial = {};
  L.vialIndex = [];
  function arcSlab(r0, r1, a0, a1, h) {
    const s = new THREE.Shape(); const N = 48;
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, x = Math.cos(a) * r1, z = Math.sin(a) * r1; i ? s.lineTo(x, -z) : s.moveTo(x, -z); }
    for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; s.lineTo(Math.cos(a) * r0, -Math.sin(a) * r0); }
    const g = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 1}); g.rotateX(-Math.PI / 2); return g;
  }
  function organ() {
    const A0 = Math.PI + .32, A1 = Math.PI * 2 - .32, tiers = [{r: .36, h: .03, tier: 'top'}, {r: .47, h: .085, tier: 'heart'}, {r: .58, h: .14, tier: 'base'}];
    const g = new THREE.Group(); g.position.set(ORG.x, TOP, ORG.z); scene.add(g);
    tiers.forEach(t => { const s = new THREE.Mesh(arcSlab(t.r - .055, t.r + .055, A0, A1, t.h), M.lacquer); s.receiveShadow = true; s.castShadow = !low; g.add(s);
      const trim = new THREE.Mesh(arcSlab(t.r + .05, t.r + .056, A0, A1, .006), M.gold); trim.position.y = t.h - .003; g.add(trim); });
    // vials (instanced)
    const prof = [[0, 0], [.0125, 0], [.0145, .003], [.0145, .046], [.0125, .054], [.0058, .059], [.0058, .068], [0, .068]].map(([x, y]) => new THREE.Vector2(x, y));
    const liqProf = [[0, .002], [.0128, .002], [.0128, .036], [0, .036]].map(([x, y]) => new THREE.Vector2(x, y));
    const glassG = new THREE.LatheGeometry(prof, 20), liqG = new THREE.LatheGeometry(liqProf, 16), capG = new THREE.CylinderGeometry(.0072, .0072, .016, 16).translate(0, .074, 0);
    const tagG = new THREE.PlaneGeometry(.018, .011).translate(0, .025, .0152);
    const items = []; tiers.forEach(t => { const ns = NOTES.filter(n => n.tier === t.tier); const k = Math.min(1, t.r * (A1 - A0 - .12) / ns.length / .034); ns.forEach((n, i) => { const a = A0 + .06 + (A1 - A0 - .12) * (i + .5) / ns.length; items.push({n, a, t, k}); }); });
    const cnt = items.length;
    const liqMat = new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: .1, transparent: low, opacity: .85, clearcoat: 1});
    vial.glass = new THREE.InstancedMesh(glassG, glassMat(0xffffff, low ? {opacity: .3} : {}), cnt);
    vial.liq = new THREE.InstancedMesh(liqG, liqMat, cnt); vial.cap = new THREE.InstancedMesh(capG, M.gold, cnt);
    vial.tag = new THREE.InstancedMesh(tagG, new THREE.MeshStandardMaterial({color: 0xf4ead8, roughness: .8}), cnt);
    vial.base = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
    items.forEach((it, i) => { const p = V(ORG.x + Math.cos(it.a) * it.t.r, TOP + it.t.h, ORG.z + Math.sin(it.a) * it.t.r);
      q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-p.x, .9 - p.z));
      sc.setScalar(it.k); vial.base.push({p, q: q.clone(), k: it.k}); m4.compose(p, q, sc);
      [vial.glass, vial.liq, vial.cap, vial.tag].forEach(im => im.setMatrixAt(i, m4)); vial.liq.setColorAt(i, new THREE.Color(it.n.color)); L.vialIndex.push(it.n.id); });
    vial.liq.instanceColor.needsUpdate = true; vial.glass.renderOrder = 2;
    [vial.glass, vial.liq, vial.cap, vial.tag].forEach(im => { im.castShadow = false; scene.add(im); });
    L.vialPick = vial.glass; vial.lift = new Float32Array(cnt);
    contact(ORG.x, ORG.z - .35, .9, TOP, .6);
  }
  let selIdx = -1;
  L.selectNote = id => { selIdx = L.vialIndex.indexOf(id); dirty = true; };
  function vialTick(dt) {
    if (!vial.base) return; let ch = false; const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (let i = 0; i < vial.lift.length; i++) { const tg = i === selIdx ? 1 : i === hoverIdx ? .35 : 0, v = vial.lift[i] + (tg - vial.lift[i]) * Math.min(1, dt * 10);
      if (Math.abs(v - vial.lift[i]) > .0005) { vial.lift[i] = v; ch = true; p.copy(vial.base[i].p); p.y += v * .03; sc.setScalar(vial.base[i].k); m4.compose(p, vial.base[i].q, sc); [vial.glass, vial.liq, vial.cap, vial.tag].forEach(im => im.setMatrixAt(i, m4)); } }
    if (ch) { [vial.glass, vial.liq, vial.cap, vial.tag].forEach(im => im.instanceMatrix.needsUpdate = true); dirty = true; }
  }
  let hoverIdx = -1; L.setHover = i => { if (hoverIdx !== i) { hoverIdx = i; dirty = true; } };

  // ---------- flask ----------
  const fl = {};
  const FPROF = [[0, 0], [.058, 0], [.064, .006], [.062, .02], [.022, .118], [.019, .124], [.019, .168], [.023, .172], [.019, .174]];
  function flaskR(y) { for (let i = 1; i < FPROF.length; i++) if (y <= FPROF[i][1]) { const [x0, y0] = FPROF[i - 1], [x1, y1] = FPROF[i]; return x0 + (x1 - x0) * (y - y0) / Math.max(1e-6, y1 - y0); } return .019; }
  const FL_MAX = .112;
  function flask() {
    const g = new THREE.Group(); g.position.copy(FLASK); scene.add(g); fl.g = g;
    fl.glass = new THREE.Mesh(new THREE.LatheGeometry(FPROF.map(([x, y]) => new THREE.Vector2(x, y)), 48), glassMat(0xffffff, {side: THREE.DoubleSide})); fl.glass.renderOrder = 3; g.add(fl.glass);
    fl.liqMat = new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: .05, transparent: low, opacity: .8, clearcoat: 1, side: THREE.DoubleSide});
    fl.liq = new THREE.Mesh(new THREE.BufferGeometry(), fl.liqMat); fl.liq.renderOrder = 2; g.add(fl.liq);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.07, .004, 10, 48), M.gold); ring.rotation.x = Math.PI / 2; ring.position.y = .002; g.add(ring);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(.11, .115, .008, 48), M.gold); tray.position.y = -.002; g.add(tray);
    fl.line = new THREE.Mesh(new THREE.TorusGeometry(1, .0018, 6, 48), new THREE.MeshBasicMaterial({color: 0xf2c96a})); fl.line.rotation.x = Math.PI / 2; fl.line.visible = false; g.add(fl.line);
    fl.ripple = new THREE.Mesh(new THREE.RingGeometry(.6, 1, 32), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false}));
    fl.ripple.rotation.x = -Math.PI / 2; g.add(fl.ripple);
    contact(FLASK.x, FLASK.z, .13, TOP + .004, .8);
    fl.level = 0; L.flaskPick = fl.glass; setLiquid(0, '#ffffff', 0);
  }
  function liquidGeo(h) {
    const pts = [new THREE.Vector2(0, .003)]; const N = 14;
    for (let i = 0; i <= N; i++) { const y = .003 + (h - .003) * i / N; pts.push(new THREE.Vector2(Math.max(.001, flaskR(y) - .003), y)); }
    pts.push(new THREE.Vector2(0, h)); return new THREE.LatheGeometry(pts, 40);
  }
  function setLiquid(frac, color, tint) {
    const h = .004 + Math.min(1, frac) * FL_MAX; fl.level = h; fl.liq.visible = frac > .001;
    if (fl.liq.visible) { fl.liq.geometry.dispose(); fl.liq.geometry = liquidGeo(h); }
    const c = new THREE.Color(color); c.lerp(new THREE.Color(0xfff8f4), 1 - tint); fl.liqMat.color.copy(c); fl.liqMat.opacity = .3 + tint * .5; dirty = true;
  }
  L.setLiquid = setLiquid;
  L.showLine = frac => { if (frac == null) { fl.line.visible = false; dirty = true; return; } const h = .004 + Math.min(1, frac) * FL_MAX; fl.line.visible = true; fl.line.position.y = h; fl.line.scale.setScalar(flaskR(h) + .0015); dirty = true; };
  L.swirl = () => anims.push({t: 0, d: 1.6, f: (k) => { const e = Math.sin(k * Math.PI); fl.g.rotation.z = Math.sin(k * 26) * .07 * e; fl.g.rotation.x = Math.cos(k * 26) * .07 * e; fl.liq.rotation.y = k * 20; if (k >= 1) fl.g.rotation.set(0, 0, 0); }});

  // ---------- dropper ----------
  const dr = {};
  function dropper() {
    const g = new THREE.Group(); g.visible = false; scene.add(g); dr.g = g;
    const tube = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.0012, 0], [.0035, .018], [.0042, .03], [.0042, .085], [0, .085]].map(([x, y]) => new THREE.Vector2(x, y)), 16), glassMat(0xffffff)); g.add(tube);
    dr.liq = new THREE.Mesh(new THREE.CylinderGeometry(.0034, .0026, .03, 12), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .2})); dr.liq.position.y = .03; g.add(dr.liq);
    const bulb = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(.008, .018, 6, 14) : new THREE.SphereGeometry(.01, 14, 10), M.rubber); bulb.position.y = .1; g.add(bulb);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .008, 16), M.gold); collar.position.y = .086; g.add(collar);
    dr.drop = new THREE.Mesh(new THREE.SphereGeometry(.0035, 12, 8), new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: .05, clearcoat: 1})); dr.drop.visible = false; scene.add(dr.drop);
  }
  L.showDropper = (color) => { if (!color) { dr.g.visible = false; dirty = true; return; } dr.g.visible = true; dr.g.position.set(FLASK.x + .002, FLASK.y + .2, FLASK.z); dr.liq.material.color.set(color); dr.drop.material.color.set(color); dirty = true; };
  L.drip = (color, done) => {
    dr.drop.visible = true; dr.drop.material.color.set(color); const y0 = FLASK.y + .198, y1 = FLASK.y + fl.level;
    anims.push({t: 0, d: .42, f: k => { dr.g.position.y = FLASK.y + .2 - Math.sin(Math.min(1, k * 3) * Math.PI) * .004; dr.drop.scale.set(1, 1 + k * .6, 1);
      dr.drop.position.set(FLASK.x, y0 - (y0 - y1) * k * k, FLASK.z); if (k >= 1) { dr.drop.visible = false; ripple(); done && done(); } }});
  };
  function ripple() { const r = fl.ripple; r.position.y = fl.level + .0006; anims.push({t: 0, d: .5, f: k => { const s = .004 + k * (flaskR(fl.level) - .006); r.scale.setScalar(s); r.material.opacity = .5 * (1 - k); }}); }

  // ---------- perfumer's alcohol ----------
  const al = {};
  function alcoholBottle() {
    const g = new THREE.Group(); g.position.set(.3, TOP, .12); scene.add(g); al.g = g; al.home = g.position.clone();
    const prof = [[0, 0], [.04, 0], [.043, .004], [.043, .13], [.034, .155], [.014, .165], [.014, .19], [0, .19]].map(([x, y]) => new THREE.Vector2(x, y));
    const b = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), glassMat(0xb06a30, low ? {opacity: .55} : {attenuationColor: new THREE.Color(0xa05a20), attenuationDistance: .05, thickness: .02})); g.add(b);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(.039, .039, .11, 28), new THREE.MeshPhysicalMaterial({color: 0xd8a060, transparent: low, opacity: .4, roughness: .1})); liq.position.y = .06; g.add(liq);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .02, 20), M.lacquer); cap.position.y = .2; g.add(cap);
    const lab = canvasTex(256, 160, (x, w, h) => { x.fillStyle = '#f4ead8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a1424'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = '#6a1424'; x.textAlign = 'center'; x.font = 'italic 700 30px Georgia'; x.fillText("Perfumer's", w / 2, 66); x.fillText('Alcohol', w / 2, 104); x.font = '18px Georgia'; x.fillText('190 proof', w / 2, 134); });
    const label = new THREE.Mesh(new THREE.CylinderGeometry(.0435, .0435, .07, 32, 1, true, -.9, 1.8), new THREE.MeshStandardMaterial({map: lab, roughness: .7})); label.position.y = .07; g.add(label);
    contact(.3, .12, .07, TOP, .8);
    al.stream = new THREE.Mesh(new THREE.CylinderGeometry(.002, .0025, 1, 8), new THREE.MeshPhysicalMaterial({color: 0xfff4e8, transparent: true, opacity: .55, roughness: .05})); al.stream.visible = false; scene.add(al.stream);
    al.pour = 0;
  }
  L.pouring = on => { al.on = on; };
  function alTick(dt) {
    const tg = al.on ? 1 : 0; if (Math.abs(al.pour - tg) < .001 && !al.on) { if (al.stream.visible) { al.stream.visible = false; dirty = true; } return; }
    al.pour += (tg - al.pour) * Math.min(1, dt * 6); const k = al.pour;
    al.g.position.set(al.home.x - k * .11, al.home.y + k * .27, al.home.z + (FLASK.z - al.home.z) * k); al.g.rotation.z = k * 1.9;
    al.stream.visible = k > .9; if (al.stream.visible) { const top = FLASK.y + .21, bot = FLASK.y + fl.level; al.stream.scale.y = top - bot; al.stream.position.set(FLASK.x + .005, (top + bot) / 2, FLASK.z); }
    dirty = true;
  }

  // ---------- finished bottles ----------
  function bottleGeo(shape) {
    const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
    if (shape === 'mist') return {g: lathe([[0, 0], [.026, 0], [.03, .004], [.03, .15], [.027, .162], [.012, .17], [.012, .178], [0, .178]]), neck: .178, h: .15, r: .03};
    if (shape === 'round') { const p = [[0, 0]]; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + Math.PI * i / 20; p.push([Math.cos(a) * .05 + (i === 20 ? 0 : 0), .05 + Math.sin(a) * .05]); } p[p.length - 1] = [.012, .1]; p.push([.012, .11], [0, .11]); return {g: lathe(p), neck: .11, h: .095, r: .05}; }
    if (shape === 'vintage') return {g: lathe([[0, 0], [.03, 0], [.04, .012], [.046, .04], [.04, .08], [.022, .096], [.01, .104], [.01, .112], [0, .112]], 8), neck: .112, h: .09, r: .046};
    const s = new THREE.Shape();
    if (shape === 'heart') { s.moveTo(0, 0); s.bezierCurveTo(-.012, .012, -.058, .04, -.052, .075); s.bezierCurveTo(-.046, .1, -.012, .104, 0, .08); s.bezierCurveTo(.012, .104, .046, .1, .052, .075); s.bezierCurveTo(.058, .04, .012, .012, 0, 0); }
    else { const w = .03, h = .13, r = .008; s.moveTo(-w + r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, r); s.quadraticCurveTo(-w, 0, -w + r, 0); }
    const d = shape === 'heart' ? .026 : .022, g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 4, curveSegments: 24}); g.translate(0, .006, -d / 2);
    return shape === 'heart' ? {g, neck: .092, h: .08, r: .058, flat: true, top: .09} : {g, neck: .142, h: .13, r: .036, flat: true, top: .142};
  }
  function labelTex(name, glassCol) {
    return canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f6eee2'; g.beginPath(); g.roundRect ? g.roundRect(8, 8, w - 16, h - 16, 26) : g.rect(8, 8, w - 16, h - 16); g.fill();
      g.strokeStyle = '#c9a14a'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#6a1424'; g.lineWidth = 2; g.strokeRect(28, 28, w - 56, h - 56);
      g.fillStyle = '#4a0e1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 64; g.font = `italic 700 ${fs}px Georgia`;
      while (g.measureText(name).width > w - 90 && fs > 22) { fs -= 4; g.font = `italic 700 ${fs}px Georgia`; } g.fillText(name || 'Untitled', w / 2, h / 2 - 8);
      g.font = '22px Georgia'; g.fillStyle = '#8a5a3a'; g.fillText('PERFUME FACTORY', w / 2, h - 52); });
  }
  function buildBottle(o) {
    const grp = new THREE.Group(), info = bottleGeo(o.shape);
    const glass = new THREE.Mesh(info.g, glassMat(new THREE.Color(o.glass), low ? {opacity: .35, side: THREE.DoubleSide} : {attenuationColor: new THREE.Color(o.glass), attenuationDistance: .06, thickness: .01})); glass.renderOrder = 3; grp.add(glass);
    const plane = new THREE.Plane(V(0, -1, 0), 0); grp.userData.clip = plane; grp.userData.fillY = o.fill == null ? .8 : o.fill; grp.userData.info = info;
    const liqC = new THREE.Color(o.liquid || '#f8e0e8');
    const liq = new THREE.Mesh(info.g, new THREE.MeshPhysicalMaterial({color: liqC, roughness: .05, transparent: low, opacity: .5, clippingPlanes: [plane], side: THREE.DoubleSide, clearcoat: 1}));
    liq.scale.set(.86, .9, .82); liq.position.y = .006; liq.renderOrder = 2; grp.add(liq);
    const capM = o.cap === '#c9a14a' ? M.gold : new THREE.MeshPhysicalMaterial({color: o.cap, metalness: ['#c8ccd2', '#d89a8a'].includes(o.cap) ? 1 : 0, roughness: .25, clearcoat: 1});
    const ny = info.flat ? info.top : info.neck;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.011, .012, .012, 24), capM); collar.position.y = ny + .004; grp.add(collar);
    if (o.shape === 'vintage') {
      const tube = new THREE.Mesh(new THREE.TorusGeometry(.04, .0018, 6, 24, Math.PI * .7), capM); tube.position.set(.04, ny + .01, 0); tube.rotation.z = Math.PI * .15; grp.add(tube);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.016, 18, 14), new THREE.MeshPhysicalMaterial({color: o.cap === '#c9a14a' ? '#6a1424' : o.cap, roughness: .5, sheen: 1, sheenColor: new THREE.Color('#ffccd8')})); bulb.scale.y = 1.25; bulb.position.set(.082, ny - .006, 0); grp.add(bulb);
      const tas = new THREE.Mesh(new THREE.ConeGeometry(.006, .03, 12), M.gold); tas.position.set(.082, ny - .04, 0); grp.add(tas);
      const nz = new THREE.Mesh(new THREE.SphereGeometry(.007, 14, 10), capM); nz.position.y = ny + .014; grp.add(nz);
      grp.userData.nozzle = V(-.006, ny + .016, .0);
    } else {
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .016, 20), capM); pump.position.y = ny + .018; grp.add(pump);
      const capH = o.shape === 'round' ? .05 : o.shape === 'heart' ? .03 : .045;
      const cap = new THREE.Mesh(o.shape === 'round' ? new THREE.SphereGeometry(.024, 24, 16) : o.shape === 'heart' ? new THREE.IcosahedronGeometry(.02, 0) : new THREE.CylinderGeometry(.022, .022, capH, 28), capM);
      cap.position.y = ny + .012 + capH / 2 + .002; cap.userData.isCap = true; grp.add(cap); grp.userData.cap = cap;
      grp.userData.nozzle = V(0, ny + .02, .01);
    }
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(info.flat ? .05 : .042, info.flat ? .025 : .021), new THREE.MeshStandardMaterial({map: labelTex(o.name), roughness: .6, transparent: true}));
    lab.position.set(0, info.h * .45, info.flat ? (o.shape === 'heart' ? .0195 : .0175) : info.r + .0012); grp.add(lab); grp.userData.label = lab;
    if (!info.flat && o.shape !== 'vintage') { lab.geometry = new THREE.CylinderGeometry(info.r + .0008, info.r + .0008, .028, 32, 1, true, -.7, 1.4); lab.material.side = THREE.DoubleSide; lab.position.set(0, info.h * .45, 0);
      if (o.shape === 'round') { lab.geometry = new THREE.PlaneGeometry(.046, .023); lab.position.set(0, .05, .0512); } }
    if (o.shape === 'vintage') { lab.geometry = new THREE.PlaneGeometry(.036, .018); lab.position.set(0, .05, .0425); }
    grp.traverse(m => { if (m.isMesh && !low) m.castShadow = true; });
    return grp;
  }
  L.buildBottle = buildBottle;
  function updateClip(grp) { const wp = grp.getWorldPosition(V(0, 0, 0)), s = grp.getWorldScale(V(1, 1, 1)).y; grp.userData.clip.constant = wp.y + grp.userData.info.h * grp.userData.fillY * s; }
  let stageBottle = null, stageGroup;
  function stage() {
    stageGroup = new THREE.Group(); stageGroup.position.copy(STAGE); scene.add(stageGroup);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(.12, .125, .01, 64), new THREE.MeshStandardMaterial({color: 0xd8d0d4, metalness: 1, roughness: .05})); tray.position.y = .005; stageGroup.add(tray);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.122, .004, 8, 64), M.gold); rim.rotation.x = Math.PI / 2; rim.position.y = .01; stageGroup.add(rim);
    contact(STAGE.x, STAGE.z, .17, TOP, .7);
  }
  L.showStage = o => { if (stageBottle) { stageGroup.remove(stageBottle); stageBottle = null; } if (o) { stageBottle = buildBottle(o); stageBottle.position.y = .01; stageGroup.add(stageBottle); stageGroup.updateMatrixWorld(true); updateClip(stageBottle); }
    renderer.shadowMap.needsUpdate = true; dirty = true; };
  L.spinStage = () => { if (stageBottle) anims.push({t: 0, d: 1.2, f: k => { stageBottle.rotation.y = (1 - Math.cos(k * Math.PI)) * Math.PI; }}); };

  // ---------- spray ----------
  let spray = null;
  L.spray = (colors, from) => {
    const bot = from || stageBottle; if (!bot) return; bot.updateMatrixWorld(true);
    const cap = bot.userData.cap; if (cap) { cap.visible = false; setTimeout(() => { cap.visible = true; dirty = true; }, 2600); }
    const N = low ? 220 : 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = [];
    const o = bot.localToWorld(bot.userData.nozzle.clone()), dir = V(-.55, .25, .8).normalize();
    for (let i = 0; i < N; i++) { pos.set([o.x, o.y, o.z], i * 3); const c = new THREE.Color(colors[i % colors.length]).lerp(new THREE.Color(0xffffff), .35); col.set([c.r, c.g, c.b], i * 3);
      const d = dir.clone().add(V(rnd(-.25, .25), rnd(-.18, .25), rnd(-.25, .25))).normalize().multiplyScalar(rnd(.25, .7)); vel.push({d, delay: rnd(0, .35)}); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({size: .014, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9});
    if (spray) scene.remove(spray.p); spray = {p: new THREE.Points(g, m), vel, o, t: 0}; scene.add(spray.p);
    anims.push({t: 0, d: 2.8, f: (k, dt) => { const a = spray.p.geometry.attributes.position; spray.t += dt;
      for (let i = 0; i < N; i++) { const v = vel[i], tt = Math.max(0, spray.t - v.delay); if (tt <= 0) continue; const drag = 1 - Math.exp(-tt * 3.2);
        a.setXYZ(i, o.x + v.d.x * drag * .45 + Math.sin(tt * 2 + i) * .01 * tt, o.y + v.d.y * drag * .45 + tt * .03 - tt * tt * .01, o.z + v.d.z * drag * .45); }
      a.needsUpdate = true; m.opacity = .9 * (1 - k); m.size = .014 + k * .03; if (k >= 1) { scene.remove(spray.p); spray = null; } }});
  };

  // ---------- my shelf ----------
  let shelfGroup;
  function shelf() {
    shelfGroup = new THREE.Group(); scene.add(shelfGroup);
    [1.32, 1.62].forEach(y => { const b = new THREE.Mesh(new THREE.BoxGeometry(.8, .025, .16), M.lacquer); b.position.set(-.95, y, -1.1); scene.add(b);
      const t = new THREE.Mesh(new THREE.BoxGeometry(.8, .006, .006), M.gold); t.position.set(-.95, y + .012, -1.02); scene.add(t);
      for (const s of [-1, 1]) { const br = new THREE.Mesh(new THREE.BoxGeometry(.015, .06, .12), M.gold); br.position.set(-.95 + s * .34, y - .04, -1.12); scene.add(br); } });
  }
  L.setShelf = list => {
    while (shelfGroup.children.length) shelfGroup.remove(shelfGroup.children[0]);
    list.slice(0, 14).forEach((o, i) => { const b = buildBottle(Object.assign({}, o, {fill: .75})); const row = i < 7 ? 0 : 1, col = i % 7;
      b.scale.setScalar(.75); b.position.set(-1.27 + col * .107, (row ? 1.62 : 1.32) + .0125, -1.1); b.rotation.y = rnd(-.25, .25); shelfGroup.add(b); b.updateMatrixWorld(true); updateClip(b); b.userData.idx = i; });
    renderer.shadowMap.needsUpdate = true; dirty = true;
  };
  L.shelfBottle = i => shelfGroup.children.find(b => b.userData.idx === i);

  // ---------- decor ----------
  const flames = [];
  function candle(x, z, h, r) {
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), new THREE.MeshStandardMaterial({color: 0x2a0a12, roughness: .6})); wax.position.set(x, TOP + h / 2, z); scene.add(wax);
    const top = new THREE.Mesh(new THREE.CircleGeometry(r * .92, 24), new THREE.MeshStandardMaterial({color: 0x3a1018, roughness: .4})); top.rotation.x = -Math.PI / 2; top.position.set(x, TOP + h - .002, z); scene.add(top);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(.001, .001, .01, 6), new THREE.MeshBasicMaterial({color: 0x111111})); wick.position.set(x, TOP + h + .004, z); scene.add(wick);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.0055, 12, 10), new THREE.MeshBasicMaterial({color: 0xffd890})); fl.scale.set(1, 2.3, 1); fl.position.set(x, TOP + h + .016, z); scene.add(fl);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW_T, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8})); glow.scale.set(.12, .12, 1); glow.position.copy(fl.position); scene.add(glow);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.5, .008, 28), M.gold); ring.position.set(x, TOP + .004, z); scene.add(ring);
    contact(x, z, r * 3, TOP, .7); flames.push({fl, glow, b: fl.position.y, ph: Math.random() * 9});
  }
  let GLOW_T;
  function decor() {
    GLOW_T = glowTex();
    candle(-.82, -.05, .12, .03); candle(-.72, .04, .08, .026); candle(-.9, .1, .06, .022);
    // vase with dark roses
    const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.035, 0], [.05, .05], [.04, .12], [.026, .15], [.032, .17], [0, .17]].map(([x, y]) => new THREE.Vector2(x, y)), 32), glassMat(0x2a0a12, low ? {opacity: .7} : {attenuationColor: new THREE.Color(0x4a0a1a), attenuationDistance: .03, thickness: .03}));
    vase.position.set(1.05, TOP, -.45); scene.add(vase); contact(1.05, -.45, .09);
    const roseM = new THREE.MeshStandardMaterial({color: 0x5a0a18, roughness: .55}), stemM = new THREE.MeshStandardMaterial({color: 0x1e3a1e, roughness: .7});
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, rr = i ? .03 : 0, x = 1.05 + Math.cos(a) * rr, z = -.45 + Math.sin(a) * rr, y = TOP + .27 + rnd(-.03, .04);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, y - TOP - .02, 6), stemM); st.position.set((x + 1.05) / 2, (y + TOP + .02) / 2, (z - .45) / 2); st.lookAt(x, y, z); st.rotateX(Math.PI / 2); scene.add(st);
      const rose = new THREE.Group(); rose.position.set(x, y, z);
      for (let k = 0; k < 9; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.014 - k * .0007, 10, 8, 0, Math.PI * 1.3), roseM); p.rotation.set(rnd(-.4, .4), k * 2.4, rnd(-.3, .3)); p.scale.set(1, .75 + k * .02, 1); rose.add(p); }
      scene.add(rose); }
    // books
    const bc = [0x3a0a14, 0x141014, 0x5a1420, 0x2a1a20];
    for (let i = 0; i < 4; i++) { const w = .2 - i * .015, h = .028 + (i % 2) * .006; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14 - i * .006), new THREE.MeshStandardMaterial({color: bc[i], roughness: .7}));
      const y = TOP + h / 2 + i * .032; b.position.set(-1.0, y, -.42); b.rotation.y = rnd(-.15, .15); scene.add(b);
      const pg = new THREE.Mesh(new THREE.BoxGeometry(w - .008, h - .008, .004), new THREE.MeshStandardMaterial({color: 0xf0e4d0})); pg.position.set(-1.0, y, -.42 + (.14 - i * .006) / 2); pg.rotation.y = b.rotation.y; scene.add(pg); }
    contact(-1.0, -.42, .16);
    // mini bottles on the books + by the organ
    const deco = [{shape: 'round', glass: '#6a1424', cap: '#c9a14a', liquid: '#f8b0c0', name: 'Rouge'}, {shape: 'vintage', glass: '#c8b0f0', cap: '#c9a14a', liquid: '#e0c8f8', name: 'Lilac'}, {shape: 'heart', glass: '#f8c0d0', cap: '#d89a8a', liquid: '#f8c0d0', name: 'Amour'}];
    [[-.98, TOP + .13, -.42, .8], [-.55, TOP, -.5, .9], [.55, TOP, -.52, .9]].forEach(([x, y, z, s], i) => { const b = buildBottle(deco[i]); b.position.set(x, y, z); b.scale.setScalar(s); b.rotation.y = rnd(-.4, .4); scene.add(b); b.updateMatrixWorld(true); updateClip(b); contact(x, z, .06, y); });
    // pendant lamp
    const shade = new THREE.Mesh(new THREE.LatheGeometry([[.02, 0], [.12, -.11], [.125, -.115], [.022, -.005]].map(([x, y]) => new THREE.Vector2(x, y)), 40), new THREE.MeshStandardMaterial({color: 0x141014, metalness: .6, roughness: .3, side: THREE.DoubleSide}));
    shade.position.set(0, 2.15, 0); scene.add(shade);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(.115, 32), new THREE.MeshBasicMaterial({color: 0xffe8c8})); inner.rotation.x = Math.PI / 2; inner.position.set(0, 2.04, 0); scene.add(inner);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 1, 6), M.gold); cord.position.set(0, 2.65, 0); scene.add(cord);
    // gold mirror on the wall
    const mir = new THREE.Mesh(new THREE.CircleGeometry(.26, 48), new THREE.MeshStandardMaterial({color: 0x9a8a90, metalness: 1, roughness: .08})); mir.position.set(0, 1.78, -1.175); scene.add(mir);
    const mf = new THREE.Mesh(new THREE.TorusGeometry(.27, .018, 12, 64), M.gold); mf.position.set(0, 1.78, -1.17); scene.add(mf);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, s = new THREE.Mesh(new THREE.ConeGeometry(.012, .07, 8), M.gold); s.position.set(Math.cos(a) * .32, 1.78 + Math.sin(a) * .32, -1.17); s.rotation.z = a - Math.PI / 2; scene.add(s); }
    // wall sconces
    for (const x of [-.6, .6]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .01, 24), M.gold); pl.rotation.x = Math.PI / 2; pl.position.set(x, 1.9, -1.17); scene.add(pl);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .1, 8), M.gold); arm.rotation.x = Math.PI / 2; arm.position.set(x, 1.9, -1.12); scene.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.018, 14, 10), new THREE.MeshBasicMaterial({color: 0xffe0b0})); bulb.position.set(x, 1.93, -1.07); scene.add(bulb);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW_T, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .7})); gl.scale.set(.35, .35, 1); gl.position.copy(bulb.position); scene.add(gl); }
  }
  let dustP;
  function dust() {
    if (low) return; const N = 160, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(-1, 1), rnd(1, 2.2), rnd(-.9, .6)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    dustP = new THREE.Points(g, new THREE.PointsMaterial({size: .006, map: softDot(), color: 0xffe0c0, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending})); scene.add(dustP);
  }

  // ---------- camera + loop ----------
  L.view = (name, instant) => { const v = VIEWS[name]; if (!v) return; titleDrift = name === 'title';
    if (instant) { camera.position.copy(v.pos); curTgt.copy(v.tgt); camera.lookAt(curTgt); camT = 1; camTo = v; dirty = true; return; }
    camFrom = {pos: camera.position.clone(), tgt: curTgt.clone()}; camTo = v; camT = 0; };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  L.pick = (x, y, objs) => { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(objs, false)[0]; };
  L.project = v => { const p = v.clone().project(camera); return {x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight}; };
  L.dirty = () => { dirty = true; };
  let lastR = 0;
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
    if (camT < 1) { camT = Math.min(1, camT + dt / .9); const e = camT < .5 ? 2 * camT * camT : 1 - Math.pow(-2 * camT + 2, 2) / 2;
      camera.position.lerpVectors(camFrom.pos, camTo.pos, e); curTgt.lerpVectors(camFrom.tgt, camTo.tgt, e); camera.lookAt(curTgt); dirty = true; }
    else if (titleDrift) { camera.position.set(VIEWS.title.pos.x + Math.sin(t * .15) * .25, VIEWS.title.pos.y + Math.sin(t * .11) * .04, VIEWS.title.pos.z); camera.lookAt(curTgt); dirty = true; }
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k, dt); if (k >= 1) anims.splice(i, 1); dirty = true; }
    vialTick(dt); alTick(dt);
    if (!low) { flames.forEach(f => { const s = 1 + Math.sin(t * 9 + f.ph) * .06 + Math.sin(t * 23 + f.ph) * .04; f.fl.scale.set(1, 2.3 * s, 1); f.glow.material.opacity = .7 + Math.sin(t * 7 + f.ph) * .1; });
      candleLight.intensity = .9 + Math.sin(t * 8) * .08 + Math.sin(t * 21) * .05;
      if (dustP) { dustP.rotation.y = t * .01; dustP.position.y = Math.sin(t * .2) * .02; } dirty = true; }
    if (stageBottle) updateClip(stageBottle);
    const now = performance.now(); if (!dirty || (low && now - lastR < 30)) return; lastR = now; dirty = false;
    renderer.render(scene, camera);
  }
  L.init = init; L.TOP = TOP; L.FLASK = FLASK;
  return L;
})();
