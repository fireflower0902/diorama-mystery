/* 3D 공간: 방, 캐릭터 이동, 사물 클릭. (Three.js r149, 전역 THREE)
 * app.js와는 콜백으로만 이야기한다: onInteract(사물), onRoom(방), isSeen(id), allow(사물) */
window.WORLD = (() => {
  let renderer, scene, camera, clock, raycaster, mouse, root, floorMesh;
  let cb = {}, enabled = false, room = null, hovered = null;
  let player, target = null, pending = null, stuckT = 0, lastDist = 0, walkT = 0;
  const keys = {};
  let objects = [], colliders = [], markers = [], npcs = [], refs = {};
  const SPEED = 3.2, R = 0.33;
  let zoom = 1, zoomGoal = 1, lookAt = new THREE.Vector3(), camOff = new THREE.Vector3(0, 9.5, 16.6), selected = null, hlRing = null, hlUntil = 0;
  const ZMIN = 1, ZMAX = 2.6;

  /* ───────── 재료 ───────── */
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.8, metalness: o.m ?? 0, transparent: !!o.t, opacity: o.t ?? 1, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 1 });
  function box(w, h, d, color, x, y, z, o = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || M(color, o));
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = !o.noShadow; mesh.receiveShadow = true;
    return mesh;
  }
  function cyl(r1, r2, h, color, x, y, z, o = {}) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, o.seg || 16), o.mat || M(color, o));
    mesh.position.set(x, y + h / 2, z); mesh.castShadow = true; return mesh;
  }
  function textTex(lines, o = {}) {
    const w = o.w || 512, h = o.h || 256, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h);
    if (o.draw) o.draw(g, w, h);
    g.fillStyle = o.fg || '#222'; g.textBaseline = 'top';
    let y = o.pad || 18;
    lines.forEach(l => { const [txt, size = o.size || 28, color] = Array.isArray(l) ? l : [l]; g.font = `${o.weight || 600} ${size}px -apple-system, "Apple SD Gothic Neo", sans-serif`; g.fillStyle = color || o.fg || '#222'; g.fillText(txt, o.pad || 18, y); y += size * 1.35; });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function plane(w, h, tex, x, y, z, ry = 0, o = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: o.glow ? 0xffffff : 0, emissiveMap: o.glow ? tex : null, emissiveIntensity: o.glow || 0 }));
    m.position.set(x, y, z); m.rotation.y = ry; return m;
  }
  function collide(x, z, w, d) { colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2 }); }

  /* ───────── 사람 ───────── */
  function person(coat, hair, o = {}) {
    const g = new THREE.Group();
    const legM = M(o.pants || 0x2a2d33), skin = M(0xe0c2a2), coatM = M(coat);
    const legL = box(0.16, 0.8, 0.18, 0, -0.11, 0, 0, { mat: legM }), legR = box(0.16, 0.8, 0.18, 0, 0.11, 0, 0, { mat: legM });
    [legL, legR].forEach(l => { l.geometry.translate(0, -0.4, 0); l.position.y = 0.8; });
    const body = cyl(0.27, 0.32, o.long ? 0.95 : 0.7, 0, 0, o.long ? 0.55 : 0.78, 0, { mat: coatM, seg: 12 });
    const armL = box(0.12, 0.62, 0.14, 0, -0.36, 0, 0, { mat: coatM }), armR = box(0.12, 0.62, 0.14, 0, 0.36, 0, 0, { mat: coatM });
    [armL, armR].forEach(a => { a.geometry.translate(0, -0.31, 0); a.position.y = 1.45; });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), skin); head.position.y = 1.72; head.castShadow = true;
    const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M(hair)); hairM.position.y = 1.74; hairM.rotation.x = -0.25;
    const back = o.longHair ? box(0.34, 0.32, 0.12, hair, 0, 1.42, -0.1) : null;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01;
    g.add(legL, legR, body, armL, armR, head, hairM, shadow); if (back) g.add(back);
    g.userData.limbs = { legL, legR, armL, armR };
    return g;
  }
  const figure = (id, over) => { const f = CHARS.build(id, over); f.scale.setScalar(1.5); return f; };
  const catFig = (color, pose) => { const f = CHARS.cat(color, pose); f.scale.setScalar(1.5); return f; };
  function animate(p, t, moving) {
    const L = p.userData.limbs, s = moving ? Math.sin(t * 9) * 0.55 : 0;
    L.legL.rotation.x = s; L.legR.rotation.x = -s; L.armL.rotation.x = -s * 0.8; L.armR.rotation.x = s * 0.8;
  }

  /* ───────── 방 ───────── */
  function shell(W, D, o) {
    const g = new THREE.Group();
    floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M(o.floor, { r: 0.6 }));
    floorMesh.rotation.x = -Math.PI / 2; floorMesh.receiveShadow = true; g.add(floorMesh);
    const grid = new THREE.GridHelper(Math.max(W, D), Math.max(W, D) / (o.tile || 1), o.gridC || 0x000000, o.gridC || 0x000000);
    grid.material.transparent = true; grid.material.opacity = 0.08; grid.position.y = 0.005; g.add(grid);
    const wm = M(o.wall, { r: 0.95 });
    g.add(box(W, 3, 0.2, 0, 0, 0, -D / 2 - 0.1, { mat: wm }));
    g.add(box(0.2, 3, D, 0, -W / 2 - 0.1, 0, 0, { mat: wm }));
    g.add(box(0.2, 3, D, 0, W / 2 + 0.1, 0, 0, { mat: wm }));
    g.add(box(W, 0.12, 0.22, o.trim || 0x555a60, 0, 0, -D / 2 + 0.01, { noShadow: true }));
    // 디오라마 받침대 + 명판
    const th = (window.CASE && CASE.theme) || {};
    const base = new THREE.Mesh(CHARS.rbox(W + 1.2, 0.7, D + 1.2, 0.12), M(th.wood || 0xa8744a, { r: 0.75 })); base.position.y = -0.72; base.receiveShadow = true; g.add(base);
    const rim = new THREE.Mesh(CHARS.rbox(W + 0.7, 0.06, D + 0.7, 0.03), M(th.woodDark || 0x7a5233, { r: 0.7 })); rim.position.y = -0.09; g.add(rim);
    if (o.plate) { const pl = plane(3.4, 0.42, textTex([[o.plate, 34, '#3a2a1a']], { bg: '#e8d5b0', w: 768, h: 96, pad: 26 }), 0, -0.38, D / 2 + 0.605); g.add(pl); }
    return g;
  }
  function interact(def, meshes) {
    const grp = new THREE.Group(); meshes.forEach(m => grp.add(m));
    grp.userData.obj = def; def.group = grp; objects.push(def);
    const mk = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xf0b44c }));
    mk.position.set(def.at[0], def.my || 2.2, def.at[1]); mk.userData.id = def.id; markers.push(mk);
    root.add(grp, mk);
    return grp;
  }
  function elevator(x, z, ry) {
    const doorTex = textTex([['▲ ▼', 34, '#e8e8e8'], ['엘리베이터', 26, '#e8e8e8']], { bg: '#6f767d', w: 256, h: 128, pad: 40 });
    const frameM = box(0.12, 2.5, 1.7, 0x8c939a, x, 0, z);
    const sign = plane(0.9, 0.45, doorTex, x + (ry > 0 ? 0.08 : -0.08), 2.0, z, ry);
    const doors = box(0.06, 2.2, 1.4, 0xa9b0b6, x + (ry > 0 ? 0.07 : -0.07), 0, z, { m: 0.6, r: 0.35 });
    collide(x + (ry > 0 ? 0.3 : -0.3), z, 0.6, 1.7);
    interact({ id: 'elev', name: '엘리베이터', at: [x + (ry > 0 ? 0.9 : -0.9), z], act: 'elevator', my: 2.8 }, [frameM, doors, sign]);
  }

  function floodShell(w, d, plate, floor = 0x939b92) {
    root.add(shell(w, d, { floor, wall: 0x718486, plate, trim: 0x334c50 }));
    root.add(box(w, 0.14, 0.06, 0x546e6c, 0, 0.54, -d / 2 + 0.04));
    lights([0xd8f1ef, 0.82], [0xb5d6ed, 0.43], { x: 3, y: 7, z: 5, i: 0.7 });
  }
  function floodSign(text, x, y, z, w = 1.4, color = '#cfddd6', bg = '#223e46') {
    return plane(w, w / 3.8, textTex([[text, text.length <= 4 ? 86 : 52, color]], { bg, w: 560, h: 148, pad: 32 }), x, y, z, 0, { glow: 0.28 });
  }
  function floodProp(id, name, x, z, stand, meshes, extra = {}) {
    interact({ id, name, at: [x, z], stand, act: 'examine', my: 1.7, ...extra }, meshes);
  }
  function floodDoor(id, label, x, z, to, spawn) {
    floodProp(id, label, x, z, [x, z + 1], [
      box(1.5, 2.36, 0.13, 0x324f53, x, 0, z),
      box(0.09, 0.24, 0.06, 0xc2aa7d, x + 0.48, 0.87, z + 0.105),
      floodSign(label, x, 1.95, z + 0.08, 1.3),
    ], { act: 'door', to, spawn, my: 2.55 });
  }
  function floodShutters(x, z, width, height, color, y = 0) {
    const meshes = [box(width + 0.12, height + 0.10, 0.17, 0x384e52, x, y, z)];
    for (let n = 0; n < Math.floor(height / 0.12); n++) {
      meshes.push(box(width, 0.094, 0.04, color, x, y + 0.05 + n * 0.12, z + 0.105));
    }
    return meshes;
  }
  function floodLamp(x, z, warm = false) {
    const tint = warm ? 0xffbd73 : 0xb6f4ee;
    root.add(box(1.7, 0.085, 0.16, tint, x, 2.65, z, { e: tint, ei: 0.9 }));
    const p = new THREE.PointLight(tint, warm ? 0.85 : 0.55, 6);
    p.position.set(x, 2.4, z + 0.18);
    root.add(p);
  }

  const grainWood = 0x654839, grainRoof = 0x403c47, grainPaper = 0xc8a87b;
  function grainShell(w, d, title, floor) {
    lights([0xe7dafa, 0.64], [0xffdaa4, 0.38], { x: -3, y: 8, z: 6, i: 0.58 });
    root.add(shell(w, d, { floor, wall: 0x9c8267, trim: grainWood, plate: title }));
    const back = -d / 2 + 0.16;
    root.add(box(w, 0.3, 0.48, grainWood, 0, 2.65, back));
    for (let x = -w / 2 + 0.23; x < w / 2; x += 0.29) {
      const tile = cyl(0.085, 0.085, 0.62, grainRoof, x, 2.97, back + 0.08);
      tile.rotation.x = Math.PI / 2 + 0.12;
      root.add(tile);
    }
    for (const x of [-w / 2 + 0.18, 0, w / 2 - 0.18]) {
      root.add(box(0.15, 2.68, 0.20, grainWood, x, 0, back + 0.04));
    }
  }
  function grainDoor(id, title, x, z, to) {
    const face = [
      box(1.48, 2.48, 0.16, grainWood, x, 0, z),
      box(1.19, 1.92, 0.05, grainPaper, x, 0.22, z + 0.10),
      floodSign(title, x, 2.22, z + 0.12, 1.48, '#f5dfb9', '#44312b'),
    ];
    for (const offset of [-0.38, 0, 0.38]) face.push(box(0.035, 1.93, 0.05, grainWood, x + offset, 0.22, z + 0.14));
    floodProp(id, title, x, z, [x, z + 0.97], face, {act:'door', to, my:2.53});
  }
  function grainDesk(id, title, x, z, paper = grainPaper) {
    const meshes = [box(1.32, 0.15, 0.72, grainWood, x, 0.56, z),
      box(0.7, 0.027, 0.46, paper, x - 0.12, 0.72, z),
      box(0.22, 0.05, 0.17, 0x353036, x + 0.45, 0.72, z - 0.11)];
    for (const dx of [-0.54, 0.54]) {
      for (const dz of [-0.26, 0.26]) meshes.push(box(0.10, 0.59, 0.1, grainWood, x + dx, 0, z + dz));
    }
    floodProp(id, title, x, z, [x, z + 0.96], meshes, {my:1.02});
    collide(x, z, 1.32, 0.72);
  }
  function grainSack(x, z, tint = 0xaf8556) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 12), M(tint, {r:0.94}));
    bag.scale.set(0.74, 1.15, 0.81);
    bag.position.set(x, 0.48, z);
    bag.castShadow = true;
    return [bag, cyl(0.11, 0.15, 0.11, tint, x, 0.92, z), cyl(0.115, 0.11, 0.024, 0x4b586a, x, 0.92, z)];
  }
  function grainNpc(id, name, figId, x, z) {
    const model = figure(figId);
    model.position.set(x, 0, z);
    floodProp(id, name, x, z, [x, z + 0.88], [model], {npc:true, my:2.06});
    npcs.push(model);
    collide(x, z, 0.64, 0.62);
  }
  function grainLantern(x, z) {
    root.add(cyl(0.13, 0.20, 0.27, 0xd79853, x, 2.56, z, {e:0xdf8238, ei:1.1}));
    const lamp = new THREE.PointLight(0xffaf62, 0.78, 5);
    lamp.position.set(x, 2.50, z + 0.12);
    root.add(lamp);
  }

  const ROOMS = {
    grainYard: {
      name:'곡식 창고', W:11.6, D:7.8, spawn:[-3.8,1.55], backdrop:0x2e2430, fixedOverview:true,
      build() {
        grainShell(11.6, 7.8, '온재현 · 곡식 창고', 0x967958);
        grainDoor('grainToMarket','장터',-4.65,-3.59,'grainMarket');
        grainDoor('grainToOffice','문서방',4.7,-3.59,'grainOffice');
        grainLantern(-2.4,-3.24);
        grainLantern(3.35,-3.24);
        for (let i = 0; i < 4; i++) root.add(...grainSack(-3.71 + i * 0.7, -1.75), ...grainSack(-3.71 + i * 0.7, -2.58, 0xc39b69));
        collide(-2.66, -2.16, 2.78, 1.54);
        grainDesk('grainSample','됫박과 체',-2.18,0.31);
        root.add(cyl(0.28, 0.29, 0.10, 0xc1985d, -2.33, 0.73, 0.31),
          cyl(0.22, 0.22, 0.018, 0x60452e, -2.33, 0.84, 0.31));
        grainDesk('grainArchive','지난가을 인계함',0.04,-2.65,0xb28659);
        root.add(box(0.63, 0.35, 0.41, 0x816046, 0, 0.72, -2.65),
          box(0.09, 0.04, 0.40, 0xc4b589, 0, 1.08, -2.65));
        grainDesk('grainCharge','첫 조사 보고',0.47,0.6);
        grainNpc('grainSee','복례 · 창고 뒤뜰','grainWitness',3.84,-0.61);
        for (let i = 0; i < 3; i++) root.add(box(1.30, 0.15 + i * 0.12, 0.40, grainWood, 2.28, 0, -2.06 - i * 0.36));
        root.add(box(0.2, 1.25, 0.85, grainWood, 3.11, 0, -2.48),
          box(1.34, 1.73, 0.14, grainWood, 2.28, 0.38, -3.58),
          box(0.47, 0.09, 0.08, 0x4e4142, 2.56, 0.95, -3.47));
        collide(2.47, -2.67, 1.91, 1.32);
      },
    },
    grainMarket: {
      name:'장터와 골목', W:11.6, D:7.8, spawn:[-3.9,1.55], backdrop:0x332737, fixedOverview:true,
      build() {
        grainShell(11.6,7.8,'온재현 · 장터',0x9e7860);
        grainDoor('grainMarketBack','곡식 창고',-4.65,-3.59,'grainYard');
        grainLantern(-2.7,-3.14);
        grainLantern(3.1,-3.17);
        grainNpc('grainBrother','순라 대기처 · 도윤','grainDoyun',-4.03,-0.68);
        grainDesk('grainShop','곡물전 매매표',-1.07,-2.12);
        const sacks = [-2.28,-1.60,-0.92].flatMap(x => grainSack(x,-3.05,0xb18c57));
        floodProp('grainBags','돌아온 보리 자루',-2.00,-3.00,[-2.38,-1.91],sacks,{my:1.24});
        collide(-1.60,-3.05,2.1,0.72);
        grainDesk('grainReceipt','주민 영수증',0.5,0.13);
        grainDesk('grainPurse','전당포 수취증',3.47,0.08);
        grainNpc('grainHear','떡집 · 옥분','grainOkbun',3.82,-2.23);
        for (const x of [0.18,1.38,2.58,3.78]) {
          root.add(box(1.15, 0.2, 0.70, 0xa37862, x, 0.0, -3.35),
            box(1.15, 0.16, 0.70, 0x92705a, x, 0.2, -3.35));
        }
        root.add(cyl(0.34, 0.23, 0.34, 0x52413b, 4.66, 0.09, -2.37));
      },
    },
    grainOffice: {
      name:'문서방', W:11.6, D:7.8, spawn:[-3.9,1.55], backdrop:0x30262e, fixedOverview:true,
      build() {
        grainShell(11.6,7.8,'온재현 · 문서방',0x917451);
        grainDoor('grainOfficeBack','곡식 창고',-4.65,-3.59,'grainYard');
        for (const x of [-2.6,0.1,2.7]) {
          grainLantern(x,-3.25);
          for (let i = 0; i < 7; i++) {
            root.add(box(0.19, 0.48 + 0.08 * (i % 3), 0.23, i % 2 ? 0xa89065 : 0x8e7052, x - 0.67 + i * 0.21, 1.3, -3.48));
          }
          root.add(box(1.64, 0.11, 0.35, grainWood, x, 1.19, -3.48));
        }
        grainDesk('grainNotebook','한 노인의 인계 수첩',-2.51,-1.63);
        grainDesk('grainLedger','올해 정산 장부',0.55,-1.63);
        grainDesk('grainExam','검시와 순라 문서',-1.48,0.81);
        grainNpc('grainJudge','송 검관','grainJudge',3.85,-1.86);
      },
    },

    floodEntry: {
      name: '중앙 통로', W: 12, D: 8, spawn: [-3.65, 1.38], backdrop: 0x172b31,
      build() {
        floodShell(12, 8, '새온 지하상가 · 중앙 통로', 0x798f90);
        floodLamp(-3.3, -3.63);
        floodLamp(2.75, -3.63, true);
        root.add(floodSign('새온 지하상가', -4.27, 2.91, -3.86, 2.8));
        root.add(floodSign('새빛세탁', 2.8, 2.75, -3.8, 2.1, '#ffd49b', '#433e3d'));
        root.add(...floodShutters(2.65, -3.78, 2.36, 2.30, 0x718386));
        root.add(box(10.05, 0.024, 0.24, 0x638c89, -0.4, 0.004, -0.8));
        floodDoor('floodToOffice', '방재실', -0.8, -3.76, 'floodOffice', [-4.35, -2.3]);
        floodDoor('floodToAlley', '북측 골목', 5.15, -3.76, 'floodAlley', [-4.68, -1.95]);
        floodProp('floodNotice', '철거 전 통행 안내', -4.54, -2.48, [-4.55, -1.51], [
          box(0.97, 0.68, 0.09, 0xd6cbb2, -4.54, 0.92, -2.48),
          floodSign('통행 안내', -4.54, 1.28, -2.43, 0.86, '#293d3b', '#d6cbb2'),
          box(0.07, 0.98, 0.14, 0x344c52, -4.54, 0, -2.5),
        ]);
        floodProp('floodShutter', '계단 방화셔터 F-01', -3.12, -3.78, [-3.07, -2.78], [
          ...floodShutters(-3.12, -3.77, 1.65, 2.20, 0x597172),
          floodSign('F-01', -3.12, 1.85, -3.62, 0.76, '#ffd59e'),
          box(1.58, 0.05, 0.04, 0xb48556, -3.12, 0.55, -3.61),
        ]);
        floodProp('floodHatch', '새빛세탁 옆 회색 판', 4, -3.75, [4, -2.72], [
          box(0.76, 1.15, 0.09, 0x858e8b, 4, 0.06, -3.76),
          box(0.08, 0.17, 0.08, 0x4f5e58, 4.25, 0.56, -3.66),
          box(0.105, 0.075, 0.07, 0xa9aa96, 3.68, 0.18, -3.66),
          box(0.105, 0.075, 0.07, 0xa9aa96, 3.68, 0.72, -3.66),
        ], { my: 1.4 });
        floodProp('floodMonitor', '출입 CCTV 모니터', -1.8, 1.37, [-1.8, 2.25], [
          box(1.38, 0.86, 0.66, 0x304953, -1.8, 0, 1.37),
          box(0.89, 0.47, 0.14, 0x182f36, -1.8, 0.9, 1.2),
          floodSign('CAM 02', -1.8, 1.13, 1.278, 0.7, '#9ee5dc'),
        ], { act: 'panel', panel: 'cctv' });
        collide(-1.8, 1.37, 1.38, 0.66);
        [0, 1, 2].forEach(i => root.add(box(0.82, 0.11, 0.49, 0x466363, 0.68 + i * 0.85, 0.39, 2.28),
          box(0.05, 0.38, 0.32, 0x313c3d, 0.34 + 0.85 * i, 0, 2.28)));
        collide(1.5, 2.28, 2.55, 0.49);
      },
    },
    floodOffice: {
      name: '방재실', W: 11, D: 8, spawn: [-4.35, -2.3], backdrop: 0x242b2b,
      build() {
        floodShell(11, 8, '새온 지하상가 · 방재실', 0x9a9b87);
        floodLamp(-2, -3.68, true);
        floodLamp(2.5, -3.68, true);
        floodDoor('floodOfficeBack', '중앙 통로', -4.35, -3.78, 'floodEntry', [-0.8, -2.68]);
        root.add(floodSign('새온 지하상가 방재실', 1.75, 2.66, -3.8, 3.5));
        function bureau(x, z, width) {
          root.add(box(width, 0.8, 0.83, 0x52635e, x, 0, z),
            box(width + 0.08, 0.06, 0.9, 0xb7a78a, x, 0.8, z));
          collide(x, z, width, 0.9);
        }
        function paper(id, label, x, z, color, rig = {}) {
          floodProp(id, label, x, z, [x, z + 0.91], [
            box(0.49, 0.045, 0.32, color, x, 0.88, z),
            box(0.29, 0.008, 0.035, 0x5b6960, x, 0.926, z - 0.066),
          ], { my: 1.32, ...rig });
        }
        bureau(-1.5, -3.02, 3.5);
        paper('floodReport', '최종 사고보고서', -2.62, -2.97, 0xe7d7a9);
        paper('floodTape', '무전 녹취 원본', -1.51, -2.97, 0xb6d1cc);
        paper('floodRecords', '설비 일지와 장비표', -0.43, -2.97, 0xcdb58f, { act: 'panel', panel: 'records' });
        bureau(2.68, -3.02, 3.6);
        paper('floodIntake', '초기 점검표', 1.36, -2.97, 0xd5b986);
        paper('floodFollowup', '정정 기록철', 2.62, -2.97, 0xc0a080);
        paper('floodSection', '세탁소 증축 단면도', 3.97, -2.97, 0x95aab4);
        bureau(2.28, 1.18, 3.5);
        paper('floodAlbum', '연속 구조 사진', 1.08, 1.21, 0xe1ddc2);
        floodProp('floodDraft', '수빈의 노트북', 2.22, 1.22, [2.22, 2.20], [
          box(0.55, 0.04, 0.36, 0x4e5d62, 2.22, 0.87, 1.22),
          box(0.54, 0.32, 0.047, 0x324348, 2.22, 0.92, 1.04),
          floodSign('취재 초안', 2.22, 1.08, 1.067, 0.48, '#cde2d7'),
        ], { my: 1.4 });
        floodProp('floodRecorder', '수빈의 녹음기', 3.41, 1.22, [3.41, 2.20], [
          box(0.22, 0.09, 0.38, 0x273e40, 3.41, 0.88, 1.22),
          box(0.041, 0.018, 0.044, 0xcd5140, 3.44, 0.97, 1.13, { e: 0x9f2b25, ei: 0.64 }),
        ], { my: 1.34 });
        const father = figure('floodFather');
        father.position.set(-2.64, 0, 0.36);
        father.rotation.y = 0.33;
        npcs.push(father);
        floodProp('floodFather', '아버지 윤태식', -2.64, 0.36, [-1.9, 0.84], [father], { npc: true, my: 2.55 });
        const carpet = box(3.25, 0.013, 2.25, 0x657d75, -2.3, 0.009, 0.86);
        root.add(carpet);
      },
    },
    floodAlley: {
      name: '북측 하역 골목', W: 12, D: 8, spawn: [-4.68, -1.95], backdrop: 0x112229,
      build(state) {
        const archive = state === 'archive';
        floodShell(12, 8, '새온 지하상가 · 북측 하역 골목', 0x566667);
        floodLamp(2.77, -3.7, true);
        floodLamp(-3.36, -3.7);
        floodDoor('floodAlleyBack', '중앙 통로', -4.75, -3.77, 'floodEntry', [5.04, -2.67]);
        floodProp('floodBarrier', '차수문 C-02', -2.47, -3.53, [-2.47, -2.43], [
          box(1.92, 0.06, 1.9, 0x303e46, -2.47, 0.006, -2.88),
          box(1.9, 0.86, 0.16, 0x7f8d89, -2.47, 0, -3.53),
          floodSign('C-02', -2.47, 0.61, -3.435, 0.69, '#f5d8a2'),
        ]);
        floodProp('floodMark', '북측 골목 철거 표지', -0.75, -2.47, [-0.75, -1.54], [
          box(0.88, 0.67, 0.09, 0xb7ae8a, -0.75, 0.96, -2.47),
          box(0.08, 0.98, 0.10, 0x34474b, -0.75, 0, -2.5),
          floodSign('철거 표지', -0.75, 1.29, -2.417, 0.76, '#4b402e', '#c9bc94'),
        ]);
        floodProp('floodBin', '03번 세탁물 집하함', 0.8, -1.78, [0.8, -0.8], [
          box(0.86, 0.71, 0.67, 0x546e67, 0.8, 0, -1.78),
          box(0.94, 0.08, 0.75, 0x3c5350, 0.8, 0.71, -1.78),
          floodSign('03', 0.8, 0.47, -1.43, 0.43),
        ], { my: 1.25 });
        collide(0.8, -1.78, 0.86, 0.67);
        root.add(box(0.32, 2.8, 0.30, 0x88958a, 3.84, 0, -3.65),
          floodSign('북2', 3.84, 2.15, -3.49, 0.49),
          floodSign('새빛세탁', 2.79, 2.43, -3.77, 1.83, '#f0d09b', '#535146'));
        floodProp('floodFloodExit', '옛 반출구 L-03', 2.86, -3.7, [2.85, -2.70], [
          box(1.2, 1.1, 0.21, archive ? 0x202b2c : 0x6c7976, 2.86, 0.12, -3.66),
          box(1.22, 0.10, 0.27, 0x92978a, 2.86, 0.05, -3.62),
          floodSign('L-03', 2.86, 1.91, -3.52, 0.78, '#f0d8ac'),
        ], { my: 1.88 });
        for (let n = 0; n < 3; n++) {
          root.add(box(0.4, 0.017, 1.02, 0xa99868, -1.2 + n * 0.68, 0.009, 2.01));
        }
        root.add(box(1.75, 0.055, 0.38, 0x3b5355, -3.65, 0.008, 2.32));
      },
    },
    nightshop: {
      name: '별밤24 · 매장', W: 11, D: 8, spawn: [1.8, 2.5],
      build(state) {
        root.add(shell(11, 8, { floor: 0xc6d0d1, wall: 0x929eab, plate: '별밤24 · 새벽 근무' }));
        const navy = 0x203750, trim = 0x2e8d83, light = 0xdaf5f8;
        root.add(box(10.9, 0.24, 0.22, trim, 0, 2.62, -3.86));
        root.add(plane(3.7, 0.59, textTex([['별밤 24', 66, '#fcf6c5']], { bg: '#142b46', w: 440, h: 120, pad: 24 }), 1.55, 2.3, -3.85, 0, { glow: 0.7 }));
        root.add(box(3, 2.45, 0.05, 0x152941, -3.0, 0.35, -3.84));
        for (let j = 0; j < 10; j++) {
          const x = -4.2 + j * 0.27;
          root.add(box(0.045, 0.1 + (j % 3) * 0.1, 0.025, 0xffcf8c, x, 1.18 + (j % 4) * 0.15, -3.80, { e: 0xffa857, ei: 0.45 }));
        }
        function fixture(id, name, x, z, stand, meshes, panel) {
          interact({ id, name, at: [x, z], stand, my: 1.65, act: panel ? 'panel' : 'examine', panel }, meshes);
        }
        root.add(box(3.7, 1.0, 0.85, navy, -1.05, 0, -2.24), box(3.8, 0.09, 0.93, 0xe5edea, -1.05, 1.0, -2.24));
        collide(-1.05, -2.24, 3.8, 0.93);
        fixture('shiftlog', '인수인계표', 0.45, -2.1, [0.62, -1.38], [box(0.45, 0.035, 0.32, 0xfff4dc, 0.45, 1.1, -2.1)]);
        fixture('callowner', '계산대 전화', -0.25, -2.12, [-0.25, -1.38], [
          box(0.36, 0.12, 0.34, 0x52606d, -0.25, 1.1, -2.12),
          box(0.33, 0.06, 0.09, 0x182632, -0.25, 1.22, -2.12),
        ]);
        fixture('monitor', '매장 CCTV', -1, -2.25, [-0.95, -1.34], [
          box(0.58, 0.38, 0.09, 0x16252e, -1, 1.19, -2.25),
          plane(0.49, 0.3, textTex([['CAM 01', 35, '#96eece']], { bg: '#173936' }), -1, 1.39, -2.19, 0, { glow: 0.5 }),
        ], 'cctv');
        fixture('terminal', '택배 단말기', -1.72, -2.14, [-1.62, -1.34], [box(0.36, 0.25, 0.25, 0x547e80, -1.72, 1.11, -2.14)], 'records');
        const parcel = box(0.43, 0.08, 0.32, 0xbac9ce, -2.45, 1.1, -2.08);
        fixture('parcel', '반품 선반', -2.45, -2.08, [-2.4, -1.34], [parcel, box(0.17, 0.012, 0.13, 0xfff9e4, -2.45, 1.18, -2.08)]);
        if (state) {
          const [x, z, y] = state === 'before' ? [-2.0, -2.08, 1.1] : [-3.15, -1.65, 0.73];
          root.add(box(0.39, 0.07, 0.27, 0xcbd6dd, x, y, z), box(0.1, 0.01, 0.13, 0xe92c37, x + 0.115, y + 0.07, z));
        }
        if (state) {
          root.add(box(0.65, 0.69, 0.56, trim, -3.15, 0, -1.65),
            plane(0.28, 0.23, textTex([['3', 66, '#ffffff']], { bg: '#216c65', w: 120, h: 100, pad: 24 }), -3.15, 0.42, -1.36));
        }
        function shelf(x, z, fridge) {
          root.add(box(2.66, 2.17, 0.42, fridge ? navy : 0x7a8994, x, 0, z - 0.14));
          const colors = [0xeb7f70, 0xdab966, 0x63a89d, 0x8ca8d6, 0xf1e2d1, 0xac839d];
          for (let row = 0; row < 4; row++) {
            const y = 0.23 + row * 0.46;
            root.add(box(2.78, 0.07, 0.62, fridge ? light : 0xf4e9d1, x, y, z + 0.1));
            for (let n = 0; n < 9; n++) {
              root.add(box(0.2, 0.23 + (n % 3) * 0.034, 0.19, colors[(n + 2 * row) % colors.length], x - 1.13 + n * 0.28, y + 0.08, z + 0.17));
            }
          }
          if (fridge) root.add(box(2.64, 0.07, 0.06, light, x, 2.12, z + 0.44, { e: 0x9bf8ff, ei: 0.8 }));
          collide(x, z, 2.8, 0.71);
        }
        shelf(3.82, -3.53, true);
        shelf(3.82, -0.74, false);
        root.add(box(2.45, 0.025, 0.95, navy, 1.6, 0, 3.0), box(1.35, 0.035, 0.1, trim, 1.6, 0.023, 3.38));
        lights([0xddefff, 0.92], [0xbbdaf5, 0.4], { x: 3, y: 8, z: 5, i: 0.82 });
        const cooler = new THREE.PointLight(0x84d7ff, 0.9, 6); cooler.position.set(3.7, 2.3, -2.6); root.add(cooler);
      },
    },
    lab: { name: '5층 · 수질연구실 501', W: 14, D: 10, spawn: [-5.7, -1.8], build() {
      const g = shell(14, 10, { floor: 0xc9c1b2, wall: 0xd9dcd6, tile: 1, plate: 'CASE 4°C · 도화대 공학2관 5F 수질연구실' }); root.add(g);
      // 창문 (비 오는 오후)
      const winTex = textTex([], { w: 256, h: 256, draw: (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7f8e9c'); gr.addColorStop(1, '#4d5866'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(220,230,240,.35)'; for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 14); c.stroke(); } c.fillStyle = '#2c333b'; c.fillRect(w / 2 - 4, 0, 8, h); c.fillRect(0, h / 2 - 4, w, 8); } });
      root.add(plane(4, 1.8, winTex, 6.98, 1.7, -0.5, -Math.PI / 2, { glow: 0.35 }));
      // 서윤 책상
      const desk = [box(2.6, 0.06, 1.1, 0xa8937a, -3.5, 0.72, -3.85), box(0.06, 0.72, 1.0, 0x7d7a74, -4.75, 0, -3.85), box(0.7, 0.66, 1.0, 0x8a8f96, -2.55, 0.03, -3.85)];
      collide(-3.5, -3.85, 2.7, 1.2);
      root.add(...desk);
      root.add(box(0.5, 0.06, 0.5, 0x2b2f35, -3.3, 0.46, -2.85), cyl(0.04, 0.04, 0.46, 0x2b2f35, -3.3, 0, -2.85), box(0.5, 0.55, 0.06, 0x2b2f35, -3.3, 0.5, -2.6));
      const scr = textTex([['🔒 한서윤', 30, '#fff'], ['암호를 입력하세요', 20, '#dfe8f2']], { bg: '#6d8bb0', w: 256, h: 160, pad: 40 });
      const lapBase = box(0.62, 0.025, 0.42, 0xb9bcc0, -3.6, 0.78, -3.85, { m: 0.5, r: 0.4 });
      const lapScr = plane(0.6, 0.38, scr, -3.6, 1.0, -4.08, 0, { glow: 0.9 }); lapScr.rotation.x = -0.18;
      const lapBack = box(0.62, 0.4, 0.02, 0xb9bcc0, -3.6, 0.8, -4.1, { m: 0.5 }); lapBack.rotation.x = -0.18;
      interact({ id: 'laptop', name: '서윤의 노트북', at: [-3.6, -3.85], stand: [-3.6, -2.6], act: 'panel', panel: 'laptop', my: 1.6 }, [lapBase, lapBack, lapScr]);
      const photo = textTex([], { w: 256, h: 200, draw: (c, w, h) => { c.fillStyle = '#e8dccb'; c.fillRect(0, 0, w, h); c.fillStyle = '#9cc4e4'; c.fillRect(40, 70, 70, 130); c.fillStyle = '#c9a27a'; c.fillRect(140, 80, 70, 120); c.fillStyle = '#e0c2a2'; c.beginPath(); c.arc(75, 55, 26, 0, 7); c.arc(175, 62, 26, 0, 7); c.fill(); c.fillStyle = '#8a8a8a'; c.beginPath(); c.ellipse(125, 160, 34, 24, 0, 0, 7); c.fill(); } });
      const frameBox = box(0.3, 0.24, 0.04, 0x5b4636, -2.75, 0.78, -4.2); frameBox.rotation.x = -0.15;
      const framePic = plane(0.25, 0.19, photo, -2.75, 0.9, -4.17, 0); framePic.rotation.x = -0.15;
      interact({ id: 'frame', name: '책상 위 사진 액자', at: [-2.75, -4.1], stand: [-2.75, -2.7], act: 'examine', my: 1.4 }, [frameBox, framePic]);
      const drawer = box(0.62, 0.2, 0.06, 0x9aa0a7, -2.55, 0.42, -3.33);
      const handle = box(0.24, 0.03, 0.03, 0x444, -2.55, 0.5, -3.29);
      const diary = box(0.3, 0.05, 0.4, 0x7a2e2e, -2.55, 0.5, -3.5); diary.visible = false;
      const dg = interact({ id: 'drawer', name: '책상 서랍', at: [-2.55, -3.3], stand: [-2.4, -2.5], act: 'drawer', my: 1.0 }, [drawer, handle, diary]);
      dg.userData.diary = diary;
      // 강태오 책상
      root.add(box(2.4, 0.06, 1.1, 0xa8937a, 1.3, 0.72, -3.85), box(0.06, 0.72, 1.0, 0x7d7a74, 0.15, 0, -3.85), box(0.06, 0.72, 1.0, 0x7d7a74, 2.45, 0, -3.85));
      collide(1.3, -3.85, 2.5, 1.2);
      const mon = box(0.9, 0.55, 0.05, 0x1b1d20, 1.3, 0.95, -4.1), monStand = box(0.08, 0.2, 0.08, 0x1b1d20, 1.3, 0.78, -4.1);
      const bag = box(0.3, 0.3, 0.2, 0xeeeeee, 2.0, 0.78, -3.7);
      interact({ id: 'taeodesk', name: '강태오의 자리', at: [1.3, -3.9], stand: [1.3, -2.6], act: 'examine', my: 1.9 }, [mon, monStand, bag]);
      // 실험대
      root.add(box(1.3, 0.9, 4.2, 0x3e4a52, 4.6, 0, 0.6), box(1.4, 0.05, 4.3, 0x1f262b, 4.6, 0.9, 0.6));
      collide(4.6, 0.6, 1.5, 4.4);
      const bottles = [];
      for (let i = 0; i < 6; i++) bottles.push(cyl(0.08, 0.08, 0.28, 0, 4.4 + (i % 2) * 0.35, 0.95, -0.6 + Math.floor(i / 2) * 0.55, { mat: M(0xbfe3f0, { t: 0.55, r: 0.1 }) }));
      bottles.push(cyl(0.12, 0.06, 0.25, 0, 4.7, 0.95, 1.8, { mat: M(0xd6f0d9, { t: 0.6, r: 0.1 }) }));
      interact({ id: 'bench', name: '실험대의 시료병', at: [4.5, 0.2], stand: [3.4, 0.2], act: 'examine', my: 1.6 }, bottles);
      // 화이트보드
      const wb = textTex([['이번 주 일정', 34, '#1f3b73'], ['11/14(토)  세진 보고서 최종 검토 — 서윤', 24], ['11/15(일)  09:00 세진 제출 마감', 24], ['시료보관실 정리: 교수님 (M-02) ~11/30', 24, '#a02020'], ['※ 시료보관실 혼자 들어가지 말 것!! 안에서 안 열림', 22, '#a02020'], ['태오 졸업심사 12/10 🎓', 22, '#2a7a3a']], { w: 768, h: 384, bg: '#f7f7f4' });
      const wbM = plane(3.2, 1.6, wb, 4.2, 1.75, -4.88);
      const wbF = box(3.35, 1.75, 0.06, 0x9aa1a8, 4.2, 0.88, -4.94);
      interact({ id: 'whiteboard', name: '연구실 화이트보드', at: [4.2, -4.6], stand: [3.9, -3.4], act: 'examine', my: 2.9 }, [wbF, wbM]);
      // 책장
      root.add(box(0.5, 2.0, 2.4, 0x6b5a48, -6.7, 0, -4.0));
      for (let i = 0; i < 9; i++) root.add(box(0.3, 0.32, 0.12, [0xa33, 0x335, 0x3a6, 0xca3, 0x557][i % 5], -6.6, 0.15 + Math.floor(i / 3) * 0.6, -4.9 + (i % 3) * 0.7));
      collide(-6.7, -4.0, 0.6, 2.5);
      // 화분, 소파
      root.add(cyl(0.25, 0.2, 0.45, 0x8b5a3c, 6.3, 0, 4.2), new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), M(0x3f7a4a))); root.children[root.children.length - 1].position.set(6.3, 0.85, 4.2);
      collide(6.3, 4.2, 0.6, 0.6);
      elevator(-7, -1.8, Math.PI / 2);
      // 강태오
      const taeo = figure('taeo'); taeo.position.set(0.2, 0, -1.6); taeo.rotation.y = 0.5; npcs.push(taeo);
      collide(0.2, -1.6, 0.6, 0.6);
      interact({ id: 'taeo', name: '강태오 (연구실 선배)', at: [0.2, -1.6], stand: [0.4, -0.5], act: 'examine', my: 1.95, npc: true }, [taeo]);
      // 방 이름
      root.add(plane(1.6, 0.4, textTex([['501  수질연구실', 40, '#fff']], { bg: '#2f4a3a', w: 512, h: 128, pad: 40 }), -1, 2.65, -4.98));
      // 조명
      lights([0xfff3e0, 0.75], [0xbcd3ff, 0.5], { x: 5, y: 9, z: 4 });
    }},

    lobby: { name: '1층 · 로비와 경비실', W: 16, D: 10, spawn: [-7, -1.2], build() {
      const g = shell(16, 10, { floor: 0xa9aeb4, wall: 0xc9cdd2, tile: 2, plate: 'CASE 4°C · 공학2관 1F 로비 · 경비실' }); root.add(g);
      // 정문 유리
      const glass = M(0x9fc3d8, { t: 0.35, r: 0.05, m: 0.2 });
      const fd = [box(1.5, 2.6, 0.08, 0, -0.78, 0, -4.95, { mat: glass }), box(1.5, 2.6, 0.08, 0, 0.78, 0, -4.95, { mat: glass }), box(3.3, 0.15, 0.12, 0x333, 0, 2.6, -4.95)];
      const sign = plane(2.4, 0.42, textTex([['도화대학교 공학2관', 40, '#222']], { bg: '#e9e6df', w: 512, h: 96, pad: 22 }), 0, 3.0 - 0.15, -4.89);
      interact({ id: 'frontdoor', name: '정문', at: [0, -4.8], stand: [0, -3.6], act: 'examine', my: 2.9 }, [...fd, sign]);
      // 경비실 카운터
      root.add(box(4.2, 1.1, 0.8, 0x5b6470, 4.2, 0, -1.2), box(4.3, 0.06, 0.9, 0x2d3238, 4.2, 1.1, -1.2));
      root.add(box(0.15, 3, 3.6, 0x8d9299, 2.05, 0, -3.2));
      collide(4.2, -1.2, 4.3, 0.9); collide(4.4, -3.2, 4.8, 3.4);
      root.add(plane(1.4, 0.4, textTex([['경 비 실', 46, '#fff']], { bg: '#3a4552', w: 384, h: 96, pad: 20 }), 4.2, 2.7, -1.15));
      // CCTV 모니터 벽
      const cc = textTex([], { w: 512, h: 256, draw: (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = (i % 2) * w / 2 + 6, y = Math.floor(i / 2) * h / 2 + 6; c.fillStyle = ['#4b5a52', '#56605a', '#3d4a52', '#5a5650'][i]; c.fillRect(x, y, w / 2 - 12, h / 2 - 12); c.fillStyle = '#d6f5d6'; c.font = '16px monospace'; c.fillText('CAM 0' + (i + 1), x + 8, y + 22); } } });
      const ccScr = plane(2.6, 1.3, cc, 4.6, 1.85, -4.88, 0, { glow: 0.7 });
      const ccBox = box(2.8, 1.5, 0.1, 0x111, 4.6, 1.1, -4.95);
      interact({ id: 'cctv', name: 'CCTV 모니터', at: [4.6, -4.5], stand: [3.4, -0.3], act: 'panel', panel: 'cctv', gate: 'records', my: 2.9, reach: 5.5 }, [ccBox, ccScr]);
      // 출입 단말
      const term = box(0.55, 0.38, 0.05, 0x1d2126, 2.9, 1.25, -1.35), termS = plane(0.5, 0.32, textTex([['출입·주차', 30, '#9fe0b0'], ['관제 시스템', 30, '#9fe0b0']], { bg: '#0f1a14', w: 256, h: 160, pad: 30 }), 2.9, 1.44, -1.32, 0, { glow: 0.8 });
      interact({ id: 'terminal', name: '출입·주차 관제 단말', at: [2.9, -1.3], stand: [2.9, -0.2], act: 'panel', panel: 'records', gate: 'records', my: 2.1 }, [term, termS]);
      // 경비원
      const guard = figure('guard'); guard.position.set(5.2, 0, -2.3); npcs.push(guard);
      interact({ id: 'guard', name: '경비원', at: [5.2, -2.3], stand: [5.0, -0.2], act: 'examine', my: 2.0, npc: true, reach: 3.5 }, [guard]);
      // 후문
      const bd = box(0.1, 2.3, 1.2, 0x3a4a3f, 7.95, 0, 2.6), bs = plane(0.9, 0.25, textTex([['EXIT  후문', 40, '#eaffef']], { bg: '#2f8f4e', w: 384, h: 96, pad: 22 }), 7.88, 2.55, 2.6, -Math.PI / 2, { glow: 0.6 });
      const reader = box(0.05, 0.18, 0.12, 0x111, 7.92, 1.2, 1.7);
      interact({ id: 'backdoor', name: '후문', at: [7.8, 2.6], stand: [6.8, 2.6], act: 'examine', my: 2.8 }, [bd, bs, reader]);
      // 의자, 화분
      root.add(box(2.2, 0.45, 0.6, 0x3f4650, -3.5, 0, 3.6), box(2.2, 0.5, 0.12, 0x3f4650, -3.5, 0.45, 3.9)); collide(-3.5, 3.7, 2.3, 0.8);
      root.add(cyl(0.3, 0.25, 0.5, 0x8b5a3c, -7.2, 0, 4.2)); collide(-7.2, 4.2, 0.6, 0.6);
      elevator(-8, -1.2, Math.PI / 2);
      lights([0xffffff, 0.7], [0xcfe0ff, 0.45], { x: -4, y: 9, z: 5 });
    }},

    b1: { name: '지하 1층 · 복도', W: 16, D: 7, spawn: [-7, 0.5], dark: true, build() {
      const g = shell(16, 7, { floor: 0x7a7f86, wall: 0x9aa1a8, tile: 1, trim: 0x2f3337, plate: 'CASE 4°C · 공학2관 B1 복도' }); root.add(g);
      // 배관
      for (let i = 0; i < 2; i++) { const p = cyl(0.06, 0.06, 16, 0x8b8f93, 0, 0, -3.35); p.rotation.z = Math.PI / 2; p.position.y = 2.86 + i * 0.1; root.add(p); }
      // 시료보관실
      const door = box(1.6, 2.3, 0.14, 0x7f97aa, -2, 0, -3.42, { m: 0.15, r: 0.6 });
      const frost = plane(1.5, 0.6, textTex([], { w: 256, h: 96, draw: (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); } }), -2, 0.32, -3.34);
      frost.material.transparent = true; frost.material.opacity = 0.7;
      const csign = plane(1.6, 0.5, textTex([['저온 시료보관실  4°C', 34, '#fff'], ['마스터카드 전용', 22, '#cfe6ff']], { bg: '#1f4f7a', w: 512, h: 150, pad: 24 }), -2, 2.55, -3.39);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.03), new THREE.MeshBasicMaterial({ color: 0xff3030 })); led.position.set(-0.9, 1.35, -3.32);
      const rd = box(0.12, 0.2, 0.05, 0x111, -0.9, 1.15, -3.36);
      interact({ id: 'colddoor', name: '저온 시료보관실 문', at: [-2, -3.3], stand: [-2, -2.2], act: 'examine', my: 3.0 }, [door, frost, csign, rd, led]);
      const cold = new THREE.PointLight(0x7fc4ff, 0.6, 4); cold.position.set(-2, 1.2, -1.6); root.add(cold);
      // 기계실
      const md = box(1.2, 2.2, 0.1, 0x5a5f64, 4, 0, -3.42), ms = plane(1, 0.3, textTex([['기계실', 40, '#fff']], { bg: '#444', w: 256, h: 80, pad: 18 }), 4, 2.5, -3.36);
      interact({ id: 'machine', name: '기계실', at: [4, -3.3], stand: [4, -2.2], act: 'examine', my: 2.8 }, [md, ms]);
      // 주차장 연결문
      const pd = box(0.1, 2.3, 1.4, 0x6f6a5c, 7.95, 0, 1), ps = plane(1.1, 0.3, textTex([['P  주차장 연결문', 36, '#222']], { bg: '#f2c94c', w: 384, h: 96, pad: 22 }), 7.88, 2.5, 1, -Math.PI / 2);
      interact({ id: 'parkdoor', name: '주차장 연결문', at: [7.8, 1], stand: [6.8, 1], act: 'examine', my: 2.8 }, [pd, ps]);
      elevator(-8, 0.5, Math.PI / 2);
      lights([0xc8d4e0, 0.28], [0x8fa0b5, 0.25], { x: 0, y: 7, z: 4, i: 0.35 });
      const flick = new THREE.PointLight(0xfff1d0, 0.9, 7); flick.position.set(3, 2.6, 0); root.add(flick); flick.userData.flicker = true;
    }},

    studio: { name: '빌라 3층 301호', W: 10, D: 8, spawn: [-3.2, 1.6], build() {
      const g = shell(10, 8, { floor: 0xc4a07a, wall: 0xeee6da, tile: 1, gridC: 0x6b4a2a, plate: 'CASE 모찌 · 해든빌라 3층 301호' }); root.add(g);
      const R = (w, h, d, c, x, y, z, r = 0.06) => { const m = new THREE.Mesh(CHARS.rbox(w, h, d, r), M(c, { r: 0.85 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
      // 러그
      const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), M(0xe7c9a9, { r: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-0.6, 0.012, 0.6); rug.receiveShadow = true; root.add(rug);
      // 현관 (왼쪽 벽): 문 + 도어락 + 안내문 + 매트
      const door = box(0.1, 2.3, 1.3, 0x7d6a58, -4.95, 0, 2.4);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), M(0xd8c07a, { m: 0.6, r: 0.3 })); knob.position.set(-4.88, 1.05, 1.9);
      collide(-4.75, 2.4, 0.4, 1.4);
      // 문이 열린 모습(펫캠 사진용): 복도 불빛이 들어오는 문틈
      const gapLight = plane(1.25, 2.25, textTex([], { w: 64, h: 128, draw: (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff6dc'); gr.addColorStop(1, '#d9cba8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); } }), -5.02, 1.15, 2.4, Math.PI / 2, { glow: 0.9 });
      gapLight.visible = false; root.add(gapLight);
      refs.door = door; refs.knob = knob; refs.gap = gapLight;
      interact({ id: 'out', name: '현관문 (복도로 나가기)', at: [-4.85, 2.0], stand: [-3.9, 1.9], act: 'door', to: 'hall', spawn: [-4.5, -1.3], my: 2.6 }, [door, knob]);
      const lockPanel = box(0.06, 0.32, 0.18, 0x1d2127, -4.88, 1.15, 2.9), lockScr = plane(0.12, 0.2, textTex([['🔐', 60, '#9fe0b0']], { bg: '#0f1a14', w: 64, h: 112, pad: 18 }), -4.84, 1.33, 2.9, Math.PI / 2, { glow: 0.8 });
      interact({ id: 'doorlock', name: '스마트 도어락', at: [-4.8, 2.9], stand: [-3.9, 2.7], act: 'panel', panel: 'records', my: 2.0 }, [lockPanel, lockScr]);
      const paper = plane(0.42, 0.56, textTex([['관리실 안내', 30, '#7a2e2e'], ['11/20(금) 10~12시', 22], ['세대별 누수 점검', 22], ['부재 세대는', 20], ['마스터 비번 출입', 20]], { bg: '#fffdf4', w: 256, h: 340, pad: 18 }), -4.88, 1.5, 2.35, Math.PI / 2);
      interact({ id: 'notice', name: '현관문 안내문', at: [-4.8, 2.35], stand: [-3.9, 2.2], act: 'examine', my: 2.15 }, [paper]);
      root.add(box(0.9, 0.03, 1.2, 0x8a7a6a, -4.3, 0, 2.4, { noShadow: true }));
      root.add(R(0.5, 0.9, 1.2, 0xd9cbb8, -4.65, 0, 3.55)); collide(-4.65, 3.55, 0.6, 1.3);   // 신발장
      // 주방 (뒤쪽 왼쪽)
      root.add(R(2.6, 0.9, 0.7, 0xf4f1ec, -3.2, 0, -3.55), R(2.7, 0.06, 0.75, 0xbfb6aa, -3.2, 0.9, -3.55, 0.02), R(0.8, 1.9, 0.7, 0xe6e8ea, -4.45, 0, -3.55));
      root.add(R(0.5, 0.06, 0.4, 0x9aa3ab, -3.0, 0.92, -3.55, 0.02)); collide(-3.5, -3.55, 3.2, 0.9);
      // 밥그릇·물그릇
      const bowl1 = cyl(0.16, 0.12, 0.09, 0xf2a07b, -2.2, 0, -2.4), bowl2 = cyl(0.16, 0.12, 0.09, 0x8fbbe0, -1.75, 0, -2.4);
      const kib = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9a6a3a)); kib.position.set(-2.2, 0.07, -2.4);
      interact({ id: 'bowl', name: '모찌 밥그릇', at: [-2.0, -2.4], stand: [-2.0, -1.5], act: 'examine', my: 0.9 }, [bowl1, bowl2, kib]);
      // 식탁 + 쪽지
      root.add(R(1.3, 0.06, 0.9, 0xc89a6c, -0.6, 0.7, -0.4, 0.03)); [[-1.15, -0.75], [-0.05, -0.75], [-1.15, -0.05], [-0.05, -0.05]].forEach(([x, z]) => root.add(cyl(0.035, 0.035, 0.7, 0x8a6a4a, x, 0, z)));
      root.add(R(0.42, 0.45, 0.42, 0xf2c94c, -0.6, 0, 0.35)); collide(-0.6, -0.4, 1.4, 1.0);
      const note = plane(0.3, 0.22, textTex([['모찌 밥 줬어!', 28, '#7a2e2e'], ['문 꼭 잠그고 감', 24], ['- 서아 ♡', 24]], { bg: '#fff3a8', w: 256, h: 190, pad: 16 }), -0.5, 0.775, -0.35); note.rotation.x = -Math.PI / 2; note.rotation.z = 0.2;
      interact({ id: 'note', name: '식탁 위 쪽지', at: [-0.5, -0.35], stand: [-0.5, 0.75], act: 'examine', my: 1.4 }, [note]);
      // 캣타워
      const ct = [cyl(0.08, 0.08, 1.8, 0xd8c3a5, 3.9, 0, -3.3), R(0.9, 0.08, 0.7, 0xb08a6a, 3.9, 0.55, -3.3), R(0.8, 0.08, 0.6, 0xb08a6a, 3.9, 1.1, -3.3), R(0.7, 0.3, 0.6, 0xe8d8c4, 3.9, 1.8, -3.3, 0.12), R(1.0, 0.08, 0.8, 0xb08a6a, 3.9, 0, -3.3)];
      collide(3.9, -3.3, 1.0, 0.8);
      interact({ id: 'cattower', name: '캣타워', at: [3.9, -3.2], stand: [3.6, -2.2], act: 'examine', my: 2.5 }, ct);
      // 침대
      const bed = [R(2.0, 0.42, 2.6, 0x8b6a4e, 3.85, 0, 1.6), R(1.9, 0.22, 2.5, 0xf4efe8, 3.85, 0.42, 1.6, 0.1), R(1.85, 0.14, 1.6, 0x9fb7c9, 3.85, 0.6, 2.0, 0.07), R(0.8, 0.16, 0.45, 0xffffff, 3.85, 0.62, 0.55, 0.08), R(0.7, 0.4, 0.45, 0x3d4652, 3.4, 0.64, 1.6, 0.08)];
      collide(3.85, 1.6, 2.1, 2.7);
      interact({ id: 'bed', name: '침대', at: [3.6, 1.6], stand: [2.4, 1.6], act: 'examine', my: 1.4 }, bed);
      // 창문 (오른쪽 벽)
      const winTex = textTex([], { w: 256, h: 256, draw: (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b2840'); gr.addColorStop(1, '#3b3050'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { c.fillStyle = ['#ffd27a', '#ffe9b0', '#a8d0ff'][i % 3]; c.fillRect(Math.random() * w, 120 + Math.random() * 120, 7, 10); } c.fillStyle = '#e8e2d8'; c.fillRect(w / 2 - 4, 0, 8, h); c.fillRect(0, h / 2 - 4, w, 8); } });
      const win = plane(2.0, 1.4, winTex, 4.98, 1.6, -1.0, -Math.PI / 2, { glow: 0.5 });
      interact({ id: 'window', name: '창문', at: [4.9, -1.0], stand: [4.0, -1.0], act: 'examine', my: 2.6 }, [win]);
      // 선반 위 펫캠
      root.add(R(1.6, 0.06, 0.35, 0xb08a6a, 0.9, 1.5, -3.8, 0.02));
      const cam = [cyl(0.1, 0.12, 0.06, 0xf4f4f4, 0.9, 1.56, -3.75), new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), M(0xf4f4f4, { r: 0.4 })), new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), M(0x111111, { r: 0.2 }))];
      cam[1].position.set(0.9, 1.72, -3.75); cam[2].position.set(0.9, 1.72, -3.645);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.015), new THREE.MeshBasicMaterial({ color: 0x3fd47a })); led.position.set(0.96, 1.66, -3.66); cam.push(led);
      root.add(plane(0.5, 0.18, textTex([['모찌캠', 40, '#3b2a1a']], { bg: '#f4ead8', w: 256, h: 92, pad: 22 }), 0.4, 1.62, -3.62));
      interact({ id: 'petcam', name: '모찌캠 (펫캠)', at: [0.9, -3.6], stand: [0.9, -2.6], act: 'panel', panel: 'cctv', my: 2.15 }, cam);
      // 책상 스탠드 조명 + 소품
      root.add(R(1.2, 0.75, 0.6, 0xe9e2d6, 1.9, 0, -3.6)); collide(1.9, -3.6, 1.3, 0.7);
      const lamp = new THREE.PointLight(0xffc98a, 0.9, 7); lamp.position.set(1.9, 1.6, -3.2); root.add(lamp);
      root.add(R(0.3, 0.45, 0.3, 0xffe0b0, 2.2, 0.75, -3.6, 0.1));
      lights([0xffe9d0, 0.7], [0xffd9b0, 0.4], { x: 4, y: 9, z: 5, i: 0.7 });
    }},

    /* 빌라 3층 복도: 301(내 방) · 302(할머니) · 303, 엘리베이터, 계단 */
    hall: { name: '빌라 3층 복도', W: 14, D: 6, spawn: [-4.5, -1.3], build() {
      const g = shell(14, 6, { floor: 0x9c9a94, wall: 0xe4ddd0, tile: 0.5, gridC: 0x55524c, trim: 0x6b6258, plate: 'CASE 모찌 · 해든빌라 3층 복도' }); root.add(g);
      const R = (w, h, d, c, x, y, z, r = 0.05) => { const m = new THREE.Mesh(CHARS.rbox(w, h, d, r), M(c, { r: 0.8 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
      const door = (x, num, color) => {
        const d = box(1.25, 2.3, 0.1, color, x, 0, -2.97), fr = box(1.45, 2.42, 0.06, 0xcfc6b8, x, 0, -3.0);
        const kb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), M(0xd8c07a, { m: 0.6, r: 0.3 })); kb.position.set(x + 0.45, 1.05, -2.88);
        const lk = box(0.18, 0.3, 0.05, 0x1d2127, x + 0.45, 1.2, -2.9);
        const pl = plane(0.5, 0.2, textTex([[num + '호', 60, '#3a2a1a']], { bg: '#efe6d2', w: 256, h: 100, pad: 22 }), x, 2.55, -2.93);
        root.add(fr); return [d, kb, lk, pl];
      };
      const mat = (x, c) => box(1.1, 0.03, 0.7, c, x, 0, -2.4, { noShadow: true });
      // 301 (내 방)
      interact({ id: 'in301', name: '301호 (내 방으로)', at: [-4.5, -2.9], stand: [-4.5, -1.6], act: 'door', to: 'studio', spawn: [-3.7, 2.2], my: 2.9 }, door(-4.5, '301', 0x7d6a58));
      interact({ id: 'mat', name: '301호 앞 매트', at: [-4.5, -2.4], stand: [-4.5, -1.5], act: 'examine', my: 0.8 }, [mat(-4.5, 0x8a7a6a)]);
      // 바닥의 회색 털 (301 → 302 쪽으로)
      const furM = new THREE.MeshBasicMaterial({ color: 0x8e8e96, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 16; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.035 + Math.random() * 0.03, 6), furM); f.rotation.x = -Math.PI / 2; f.position.set(-3.8 + i * 0.22 + Math.random() * 0.1, 0.012, -2.1 + Math.sin(i) * 0.12); root.add(f); }
      // 302 (할머니)
      interact({ id: 'door302', name: '302호 (할머니 댁)', at: [0, -2.9], stand: [0, -1.6], act: 'examine', my: 2.9 }, door(0, '302', 0x6b5a4c));
      const m302 = mat(0, 0xa86a4a); const churu = box(0.16, 0.01, 0.05, 0xe86a7a, 0.3, 0.03, -2.3, { noShadow: true }); churu.rotation.y = 0.5;
      interact({ id: 'mat302', name: '302호 앞 매트', at: [0, -2.4], stand: [0.3, -1.5], act: 'examine', my: 0.8 }, [m302, churu]);
      // 303
      interact({ id: 'door303', name: '303호', at: [4.5, -2.9], stand: [4.5, -1.6], act: 'examine', my: 2.9 }, door(4.5, '303', 0x7a6e60));
      const parcels = [R(0.5, 0.35, 0.4, 0xc79a62, 5.5, 0, -2.5), R(0.4, 0.3, 0.35, 0xb48a58, 5.55, 0.35, -2.5)]; root.add(...parcels); collide(5.5, -2.5, 0.6, 0.5);
      // 게시판
      const cork = box(1.3, 0.9, 0.05, 0xb08a5a, -2.2, 1.2, -2.98);
      const paper1 = plane(0.42, 0.56, textTex([['관리실 안내', 30, '#7a2e2e'], ['11/20(금) 10~12시', 22], ['세대별 누수 점검', 22], ['부재 세대 마스터', 20], ['비번으로 출입', 20]], { bg: '#fffdf4', w: 256, h: 340, pad: 18 }), -2.5, 1.65, -2.94);
      const paper2 = plane(0.42, 0.32, textTex([['분리수거', 34, '#2a5a3a'], ['화·금 저녁', 26]], { bg: '#eef6ea', w: 256, h: 190, pad: 18 }), -1.9, 1.75, -2.94); paper2.rotation.z = 0.05;
      interact({ id: 'hallboard', name: '복도 게시판', at: [-2.2, -2.9], stand: [-2.2, -1.6], act: 'examine', my: 2.5 }, [cork, paper1, paper2]);
      // 엘리베이터 (왼쪽 벽)
      const ef = box(0.12, 2.5, 1.7, 0x8c939a, -6.98, 0, 0.6), ed = box(0.06, 2.2, 1.4, 0xa9b0b6, -6.9, 0, 0.6, { m: 0.6, r: 0.35 });
      const es = plane(0.6, 0.3, textTex([['▲ ▼  3F', 40, '#e8e8e8']], { bg: '#5f666d', w: 256, h: 128, pad: 36 }), -6.88, 2.0, 0.6, Math.PI / 2);
      collide(-6.7, 0.6, 0.6, 1.7);
      interact({ id: 'elev2', name: '엘리베이터', at: [-6.8, 0.6], stand: [-5.8, 0.6], act: 'examine', my: 2.8 }, [ef, ed, es]);
      // 계단 (오른쪽 앞, 아래로 내려간다)
      const stairs = [];
      for (let i = 0; i < 6; i++) stairs.push(box(1.6, 0.06, 0.32, 0xb7b1a6, 6.1, -0.06 - i * 0.12, 0.9 + i * 0.32, { noShadow: true }));
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.2), new THREE.MeshBasicMaterial({ color: 0x2a2724 })); hole.rotation.x = -Math.PI / 2; hole.position.set(6.1, -0.8, 1.7); stairs.push(hole);
      const rail = box(0.05, 0.9, 2.3, 0x6b4a32, 5.25, 0, 1.75); const railTop = box(0.08, 0.05, 2.4, 0x8a5a3a, 5.25, 0.9, 1.75); stairs.push(rail, railTop);
      const exitSign = plane(0.9, 0.25, textTex([['비상계단 ↓', 40, '#eaffef']], { bg: '#2f8f4e', w: 384, h: 96, pad: 22 }), 6.98, 2.5, 1.7, -Math.PI / 2, { glow: 0.6 }); stairs.push(exitSign);
      collide(6.1, 1.75, 1.8, 2.5);
      interact({ id: 'stairs', name: '계단 (밖으로 찾으러 나가기)', at: [6.1, 1.0], stand: [4.7, 1.0], act: 'examine', my: 1.4 }, stairs);
      // 화분, 우산꽂이
      root.add(cyl(0.25, 0.2, 0.45, 0x8b5a3c, -6.3, 0, -2.4), new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), M(0x4f7a46))); root.children[root.children.length - 1].position.set(-6.3, 0.82, -2.4); collide(-6.3, -2.4, 0.6, 0.6);
      root.add(cyl(0.16, 0.16, 0.5, 0x3a4a5a, 2.3, 0, -2.6)); collide(2.3, -2.6, 0.35, 0.35);
      // 형광등 느낌의 조명
      lights([0xf2f4ff, 0.62], [0xe6ecff, 0.35], { x: -3, y: 9, z: 5, i: 0.6 });
      [-3.5, 2.5].forEach(x => { const p = new THREE.PointLight(0xf4f2e6, 0.55, 8); p.position.set(x, 2.8, -1); root.add(p); });
    }},
  };

  /* ───────── 사진·CCTV 전용 세트 (걸어 다니지 않는 장면) ───────── */
  const SETS = {
    /* 공학2관 정문 바깥 (밤, 비) */
    ext_front() {
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), M(0x3d4248, { r: 0.35, m: 0.1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
      root.add(box(14, 0.12, 3, 0x6c6f73, 0, 0, -2.2));
      root.add(box(16, 5, 0.4, 0x8e8a82, 0, 0, -3.8));
      const glass = M(0x5f7f94, { t: 0.75, r: 0.05, m: 0.3, e: 0x3a5468, ei: 0.6 });
      root.add(box(1.5, 2.6, 0.08, 0, -0.78, 0.12, -3.55, { mat: glass }), box(1.5, 2.6, 0.08, 0, 0.78, 0.12, -3.55, { mat: glass }), box(3.3, 0.15, 0.12, 0x333333, 0, 2.72, -3.55));
      root.add(plane(3.2, 0.5, textTex([['도화대학교 공학2관', 44, '#f2f2f2']], { bg: '#2b2f35', w: 640, h: 100, pad: 28 }), 0, 3.3, -3.57, 0, { glow: 0.5 }));
      root.add(box(0.12, 0.22, 0.06, 0x111111, 1.85, 1.2, -3.52)); const rl = new THREE.Mesh(new THREE.SphereGeometry(0.025), new THREE.MeshBasicMaterial({ color: 0xff3030 })); rl.position.set(1.85, 1.38, -3.48); root.add(rl);
      root.add(box(4, 0.8, 0.4, 0x6c6f73, -5, 0, -1.2));
      const pole = cyl(0.05, 0.05, 3.6, 0x2a2e33, 4.2, 0, 0.6); root.add(pole);
      const lamp = new THREE.PointLight(0xffd9a0, 1.2, 9); lamp.position.set(4.2, 3.5, 0.6); root.add(lamp);
      root.add(new THREE.HemisphereLight(0x6f86a8, 0x1a1e24, 0.55));
      const inside = new THREE.PointLight(0xdfe8ff, 0.9, 6); inside.position.set(0, 1.6, -4.6); root.add(inside);
      const d = new THREE.DirectionalLight(0x9fb4d6, 0.35); d.position.set(-4, 8, 6); d.castShadow = true; root.add(d);
    },
    /* 편의점 계산대 */
    store() {
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M(0xdedad2, { r: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; root.add(fl);
      root.add(box(14, 3.2, 0.2, 0xeef0f2, 0, 0, -3.5), box(0.2, 3.2, 8, 0xeef0f2, -5, 0, 0));
      root.add(box(3.4, 1.0, 0.8, 0x2f5c8a, 0, 0, -1.6), box(3.5, 0.06, 0.9, 0xf4f4f4, 0, 1.0, -1.6));
      root.add(box(0.5, 0.3, 0.4, 0x222428, 0.9, 1.06, -1.7), box(0.4, 0.28, 0.04, 0x1a1c20, 0.9, 1.36, -1.85));
      for (let i = 0; i < 4; i++) root.add(cyl(0.05, 0.05, 0.17, [0x2a6ad5, 0xd8a12a, 0x2a6ad5, 0xd8a12a][i], -0.35 + i * 0.13, 1.06, -1.45));
      for (let r = 0; r < 3; r++) { root.add(box(3.6, 0.05, 0.5, 0xd8d8d8, 0, 0.6 + r * 0.6, -3.15)); for (let i = 0; i < 12; i++) root.add(box(0.22, 0.3, 0.25, [0xe85a4a, 0x4a9ae8, 0xf2c94c, 0x5ac46a][(i + r) % 4], -1.6 + i * 0.29, 0.65 + r * 0.6, -3.15)); }
      root.add(plane(2.4, 0.5, textTex([['하루마트', 52, '#ffffff']], { bg: '#2f8f6a', w: 512, h: 110, pad: 26 }), 0, 2.75, -3.39, 0, { glow: 0.6 }));
      const fridge = box(0.8, 2.2, 3.0, 0x9fb8c8, -4.5, 0, 0.2, { t: 0.6, e: 0x6fa0c0, ei: 0.4 }); root.add(fridge);
      root.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 0.75));
      const d = new THREE.DirectionalLight(0xffffff, 0.55); d.position.set(3, 8, 5); d.castShadow = true; root.add(d);
    },
    /* 학과 홈커밍데이 단체 사진 (낮, 잔디밭) */
    homecoming() {
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), M(0x7fae5a, { r: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; root.add(gr);
      root.add(box(12, 4, 0.3, 0xc9b79a, 0, 0, -3));
      [-4.5, 4.5].forEach(x => root.add(cyl(0.06, 0.06, 2.8, 0x6b5a48, x, 0, -1.9)));
      root.add(plane(9, 0.9, textTex([['환경공학과 가을 홈커밍데이 2026', 54, '#ffffff']], { bg: '#2f5c8a', w: 1280, h: 128, pad: 32 }), 0, 2.4, -1.88));
      for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), M(0x5f8f46)); t.position.set(-7 + i * 3.5, 1.4, -3.6); root.add(t); }
      root.add(new THREE.HemisphereLight(0xffffff, 0x7a8a5a, 0.9));
      const d = new THREE.DirectionalLight(0xfff2dc, 0.9); d.position.set(4, 9, 6); d.castShadow = true; Object.assign(d.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); root.add(d);
    },
    /* 가족 사진 (서진·서윤·두부): 거실 소파 앞 */
    family() {
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M(0xc8a27a, { r: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; root.add(fl);
      root.add(box(14, 4, 0.2, 0xf1e8da, 0, 0, -2.2));
      root.add(new THREE.Mesh(CHARS.rbox(3.6, 0.7, 1.0, 0.15), M(0x8a9a7a)).translateZ(-1.6).translateY(0.0), new THREE.Mesh(CHARS.rbox(3.6, 0.9, 0.3, 0.12), M(0x8a9a7a)).translateZ(-2.0).translateY(0.6));
      root.add(plane(1.4, 0.9, textTex([], { w: 256, h: 160, draw: (c, w, h) => { c.fillStyle = '#c9dbe8'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4c06a'; c.beginPath(); c.arc(190, 50, 22, 0, 7); c.fill(); } }), 1.8, 2.3, -2.08));
      const garland = textTex([['HAPPY BIRTHDAY 언니', 46, '#d2553a']], { bg: '#fff6e6', w: 768, h: 90, pad: 24 }); root.add(plane(2.6, 0.32, garland, -0.8, 2.6, -2.08));
      root.add(new THREE.HemisphereLight(0xfff4e6, 0x8a7a6a, 0.85));
      const d = new THREE.DirectionalLight(0xffe8cc, 0.7); d.position.set(3, 7, 6); d.castShadow = true; root.add(d);
    },
    /* 아이콘용: 둥근 원목 받침대 위의 작은 무대 */
    pedestal() {
      root.add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.32, 0.42, 48), M(0xa8744a, { r: 0.6 })).translateY(-0.21));
      root.add(new THREE.Mesh(new THREE.CylinderGeometry(1.33, 1.33, 0.05, 48), M(0x7a5233, { r: 0.6 })).translateY(-0.44));
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.02, 48), M(0xe9dcc4, { r: 0.8 })); top.position.y = 0.0; top.receiveShadow = true; root.add(top);
      const fp = M(0x8a6242); [[-0.62, 0.55, 0.3], [-0.38, 0.3, 0.2], [0.55, 0.62, -0.3]].forEach(([x, z, r]) => { const f = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), fp); f.scale.set(0.7, 1.2, 1); f.rotation.set(-Math.PI / 2, 0, r); f.position.set(x, 0.015, z); root.add(f); });
      root.add(new THREE.HemisphereLight(0xfff4e6, 0x6a5040, 0.85));
      const d = new THREE.DirectionalLight(0xffe8cc, 0.95); d.position.set(2.5, 5, 4); d.castShadow = true; Object.assign(d.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); root.add(d);
    },
    /* 프로필 사진용 단색 배경 */
    plain() {
      root.add(new THREE.HemisphereLight(0xffffff, 0xb0a090, 0.95));
      const d = new THREE.DirectionalLight(0xfff2e6, 0.8); d.position.set(2, 4, 6); root.add(d);
    },
  };

  function lights(hemi, dir, d) {
    root.add(new THREE.HemisphereLight(hemi[0], 0x2a2622, hemi[1] * 0.75));
    const l = new THREE.DirectionalLight(dir[0], (d.i ?? 0.85) * 0.8); l.position.set(d.x, d.y, d.z);
    l.castShadow = true; l.shadow.mapSize.set(1024, 1024);
    Object.assign(l.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 }); l.shadow.bias = -0.0005;
    root.add(l);
  }

  /* ───────── 방 전환 ───────── */
  const BG = 0x241b15, BG_DARK = 0x0e0c0b;
  function goRoom(id, fade = true, spawn) {
    const doIt = () => {
      if (root) scene.remove(root);
      objects = []; colliders = []; markers = []; npcs = []; refs = {}; hovered = null; hidePick(); hlRing = null;
      root = new THREE.Group(); scene.add(root);
      room = ROOMS[id]; room.id = id; room.build();
      scene.background = new THREE.Color(room.backdrop ?? (room.dark ? BG_DARK : BG));
      scene.fog = new THREE.Fog(scene.background, 36, 60);
      player = figure(cb.player || 'seojin');
      const sp = spawn || room.spawn;
      player.position.set(sp[0], 0, sp[1]); player.rotation.y = spawn ? 0 : 0.9;
      root.add(player);
      target = pending = null; route = []; pan.set(0, 0, 0);
      refreshMarkers();
      fitCamera(); camTarget(lookAt); placeCam();
      cb.onRoom && cb.onRoom(id, room.name);
    };
    if (!fade) return doIt();
    const f = document.getElementById('fade'); f.classList.add('on');
    setTimeout(() => { doIt(); setTimeout(() => f.classList.remove('on'), 80); }, 350);
  }
  function refreshMarkers() { markers.forEach(m => { m.visible = !(cb.isSeen && cb.isSeen(m.userData.id)); }); }

  /* ───────── 카메라: 화면 비율에 맞춰 방 전체가 들어오게, 줌인하면 캐릭터를 따라간다 ───────── */
  let zoomFit = 1;
  const pan = new THREE.Vector3();
  const isPortrait = () => camera.aspect < 1;
  function fitCamera() {
    const el = renderer.domElement.parentElement, w = el.clientWidth || 1, h = el.clientHeight || 1, asp = w / h;
    camera.aspect = asp;
    const W = room ? room.W : 14, D = room ? room.D : 10, portrait = asp < 1;
    camOff.set(0, portrait ? 13 : 9.5, D / 2 + (portrait ? 9 : 11.6));
    const dist = camOff.length();
    const need = Math.max((W + (portrait ? 0.6 : 1.6)) / 2 / (dist * 0.8) / asp, (D * 0.5 + 3.4) / 2 / dist, Math.tan(THREE.MathUtils.degToRad(14)));
    const tMax = Math.tan(THREE.MathUtils.degToRad(portrait ? 30 : 24));
    const t = Math.min(need, tMax); zoomFit = t / need;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(t));
    camera.zoom = zoomFit * zoom; camera.updateProjectionMatrix();
  }
  function camTarget(out) {
    if (!room || !player) return out.set(0, 0.4, -0.6);
    const k = THREE.MathUtils.clamp((zoom - 1) / 0.6, 0, 1);
    const bx = room.fixedOverview ? 0 : THREE.MathUtils.clamp(player.position.x * 0.25, -room.W / 6, room.W / 6), bz = -0.6;
    out.set(bx + (player.position.x - bx) * k + pan.x, 0.4, bz + (player.position.z - bz) * k + pan.z);
    const lx = room.W / 2 * (1 - 1 / zoom) + 0.5, lz = room.D / 2 * (1 - 1 / zoom) + 0.5;
    out.x = THREE.MathUtils.clamp(out.x, -lx, lx); out.z = THREE.MathUtils.clamp(out.z, -lz - 0.6, lz - 0.6);
    return out;
  }
  function placeCam() { camera.position.copy(lookAt).add(camOff); camera.lookAt(lookAt); }
  function setZoom(z) { zoomGoal = THREE.MathUtils.clamp(z, ZMIN, ZMAX); if (zoomGoal <= 1.02) pan.set(0, 0, 0); cb.onZoom && cb.onZoom(zoomGoal); }

  /* ───────── 이동 ───────── */
  function blocked(x, z) {
    const hw = room.W / 2 - R, hd = room.D / 2 - R;
    if (x < -hw || x > hw || z < -hd || z > hd) return true;
    return colliders.some(c => x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R);
  }
  function step(dt) {
    let dx = 0, dz = 0;
    const kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    const kz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (enabled && (kx || kz)) { target = null; pending = null; route = []; hidePick(); const l = Math.hypot(kx, kz); dx = kx / l; dz = kz / l; }
    else if (target) {
      const vx = target[0] - player.position.x, vz = target[1] - player.position.z, dist = Math.hypot(vx, vz);
      if (dist < (route.length ? 0.025 : 0.12)) arrive();
      else {
        dx = vx / dist; dz = vz / dist;
        if (Math.abs(lastDist - dist) < 0.004) stuckT += dt; else stuckT = 0;
        lastDist = dist;
        if (stuckT > 0.35) arrive();
      }
    }
    const moving = !!(dx || dz);
    if (moving) {
      pan.multiplyScalar(Math.max(0, 1 - dt * 4));
      const stepLen = target ? Math.min(SPEED * dt, Math.hypot(target[0] - player.position.x, target[1] - player.position.z)) : SPEED * dt;
      const nx = player.position.x + dx * stepLen, nz = player.position.z + dz * stepLen;
      if (!blocked(nx, nz)) {
        player.position.x = nx;
        player.position.z = nz;
      } else {
        if (!blocked(nx, player.position.z)) player.position.x = nx;
        if (!blocked(player.position.x, nz)) player.position.z = nz;
      }
      const want = Math.atan2(dx, dz);
      let diff = want - player.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      player.rotation.y += diff * Math.min(1, dt * 12);
      walkT += dt;
    }
    CHARS.animate(player, walkT, moving);
    player.position.y = moving ? Math.abs(Math.sin(walkT * 9)) * 0.04 : 0;
  }
  function arrive() {
    if (route.length && stuckT <= 0.35) { target = route.shift(); lastDist = 1e9; return; }
    target = null; stuckT = 0; route = [];
    if (!pending) return;
    const o = pending; pending = null;
    const d = Math.hypot(o.at[0] - player.position.x, o.at[1] - player.position.z);
    if (d > (o.reach || 3.2)) { cb.onToast && cb.onToast('가까이 갈 수 없다.'); return; }
    player.rotation.y = Math.atan2(o.at[0] - player.position.x, o.at[1] - player.position.z);
    cb.onInteract && cb.onInteract(o);
    refreshMarkers();
  }
  function standPoint(o) {
    if (o.stand) return o.stand;
    const vx = player.position.x - o.at[0], vz = player.position.z - o.at[1], l = Math.hypot(vx, vz) || 1;
    return [o.at[0] + vx / l * 1.1, o.at[1] + vz / l * 1.1];
  }
  /* 길찾기: 방을 0.25 칸 격자로 나눠 장애물을 돌아가는 경로를 만든다 (BFS + 직선 구간 합치기) */
  let route = [];
  function clearLine(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12); for (let i = 1; i <= n; i++) { const t = i / n; if (blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
  function findPath(sx, sz, gx, gz) {
    if (clearLine(sx, sz, gx, gz)) return [[gx, gz]];
    const C = 0.25, W = Math.ceil(room.W / C), D = Math.ceil(room.D / C);
    const cx = x => Math.max(0, Math.min(W - 1, Math.floor((x + room.W / 2) / C))), cz = z => Math.max(0, Math.min(D - 1, Math.floor((z + room.D / 2) / C)));
    const wx = i => -room.W / 2 + (i + 0.5) * C, wz = j => -room.D / 2 + (j + 0.5) * C;
    const free = new Uint8Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) free[j * W + i] = blocked(wx(i), wz(j)) ? 0 : 1;
    const s = cz(sz) * W + cx(sx); let g = cz(gz) * W + cx(gx);
    if (!free[g]) { let best = -1, bd = 1e9; for (let k = 0; k < W * D; k++) if (free[k]) { const d = Math.hypot(wx(k % W) - gx, wz((k / W) | 0) - gz); if (d < bd) { bd = d; best = k; } } if (best < 0) return [[gx, gz]]; g = best; }
    const prev = new Int32Array(W * D).fill(-1); prev[s] = s; const q = [s];
    for (let h = 0; h < q.length && prev[g] < 0; h++) { const k = q[h], i = k % W, j = (k / W) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= D) continue; const n = nj * W + ni; if (prev[n] >= 0 || !free[n]) continue; if (di && dj && (!free[j * W + ni] || !free[nj * W + i])) continue; prev[n] = k; q.push(n); } }
    if (prev[g] < 0) return [[gx, gz]];
    const pts = []; for (let k = g; k !== s; k = prev[k]) pts.unshift([wx(k % W), wz((k / W) | 0)]);
    pts.push([gx, gz]);
    const out = []; let ax = sx, az = sz, i = 0;
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !clearLine(ax, az, pts[j][0], pts[j][1])) j--; out.push(pts[j]); [ax, az] = pts[j]; i = j + 1; }
    return out;
  }
  function walkTo(x, z) { route = findPath(player.position.x, player.position.z, x, z); target = route.shift(); stuckT = 0; lastDist = 1e9; }
  function go(o) { hidePick(); pending = o; const sp = standPoint(o); walkTo(sp[0], sp[1]); cb.onWalk && cb.onWalk(); }

  /* ───────── 입력: 탭·클릭, 근처 사물 고르기, 핀치·휠 줌, 드래그로 둘러보기 ───────── */
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.x = ((ev.clientX - r.left) / r.width) * 2 - 1; mouse.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(objects.map(o => o.group), true);
    if (hits.length) { let n = hits[0].object; while (n && !n.userData.obj) n = n.parent; if (n) return { obj: n.userData.obj }; }
    const fh = raycaster.intersectObject(floorMesh);
    return fh.length ? { floor: fh[0].point } : {};
  }
  const _v = new THREE.Vector3(), _b = new THREE.Box3();
  function screenOf(o) {
    _b.setFromObject(o.group); _b.getCenter(_v);
    if (o.npc) _v.y = Math.max(_v.y, 1.2);
    _v.project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (_v.x + 1) / 2 * r.width, y: r.top + (1 - _v.y) / 2 * r.height };
  }
  function nearby(x, y, rad, hit) {
    const list = objects.map(o => { const s = screenOf(o); return { o, d: o === hit ? -1 : Math.hypot(s.x - x, s.y - y) }; }).filter(c => c.d < rad).sort((a, b) => a.d - b.d);
    return list.slice(0, 3).map(c => c.o);
  }
  let pickEl = null;
  function showPick(list, x, y) {
    hidePick();
    const host = renderer.domElement.parentElement, r = host.getBoundingClientRect();
    pickEl = document.createElement('div'); pickEl.className = 'pickbox';
    pickEl.innerHTML = `<em>${list.length > 1 ? '어느 것을 볼까?' : '이거?'}</em>` + list.map(o => `<button data-pick="${o.id}"><b>${o.name}</b><i>›</i></button>`).join('');
    host.appendChild(pickEl);
    const w = pickEl.offsetWidth, h = pickEl.offsetHeight;
    pickEl.style.left = THREE.MathUtils.clamp(x - r.left - w / 2, 6, r.width - w - 6) + 'px';
    pickEl.style.top = THREE.MathUtils.clamp(y - r.top - h - 18, 6, r.height - h - 6) + 'px';
    setHover(list[0], null);
  }
  function hidePick() { if (pickEl) { pickEl.remove(); pickEl = null; setHover(null, null); } }

  function setHover(o, ev) {
    if (hovered === o) { if (o && ev) moveTip(ev); return; }
    if (hovered) hovered.group.traverse(n => { if (n.material && n.userData.e0 !== undefined) { n.material.emissive.setHex(n.userData.e0); n.material.emissiveIntensity = n.userData.ei0; } });
    hovered = o;
    const tip = document.getElementById('tip');
    if (o) {
      o.group.traverse(n => { if (n.material && n.material.emissive && !n.material.emissiveMap) { n.userData.e0 = n.material.emissive.getHex(); n.userData.ei0 = n.material.emissiveIntensity; n.material.emissive.setHex(0x7a4a1a); n.material.emissiveIntensity = 0.6; } });
      if (ev) { tip.textContent = o.name; tip.classList.add('on'); moveTip(ev); renderer.domElement.style.cursor = 'pointer'; }
    } else { tip.classList.remove('on'); renderer.domElement.style.cursor = 'default'; }
  }
  function moveTip(ev) { const tip = document.getElementById('tip'); tip.style.left = ev.clientX + 14 + 'px'; tip.style.top = ev.clientY + 12 + 'px'; }

  const ptrs = new Map(); let pinch = null, down = null, gestureEnd = 0;
  function onDown(ev) {
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    try { renderer.domElement.setPointerCapture(ev.pointerId); } catch (e) {}
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoomGoal }; down = null; }
    else if (ptrs.size === 1) down = { x: ev.clientX, y: ev.clientY, lx: ev.clientX, ly: ev.clientY, drag: false };
  }
  function onPMove(ev) {
    if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d); return; }
    if (down) {
      if (!down.drag && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 12) { down.drag = true; hidePick(); }
      if (down.drag && zoom > 1.05) {   // 줌인 상태에서 끌면 둘러보기
        const h = renderer.domElement.clientHeight, worldPerPx = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camOff.length() / camera.zoom / h;
        pan.x -= (ev.clientX - down.lx) * worldPerPx; pan.z -= (ev.clientY - down.ly) * worldPerPx * 1.3;
        const lim = Math.max(room.W, room.D) / 2; pan.x = THREE.MathUtils.clamp(pan.x, -lim, lim); pan.z = THREE.MathUtils.clamp(pan.z, -lim, lim);
      }
      down.lx = ev.clientX; down.ly = ev.clientY;
      return;
    }
    if (ev.pointerType === 'mouse' && !ptrs.size) { if (!enabled || pickEl) return; const p = pick(ev); setHover(p.obj || null, ev); }
  }
  function onUp(ev) {
    ptrs.delete(ev.pointerId);
    if (pinch) { if (ptrs.size < 2) { pinch = null; gestureEnd = performance.now(); } down = null; return; }
    const d = down; down = null;
    if (!d || d.drag || performance.now() - gestureEnd < 250) return;
    tap(ev);
  }
  function tap(ev) {
    if (!enabled) return;
    const coarse = ev.pointerType !== 'mouse';
    const p = pick(ev);
    const cands = nearby(ev.clientX, ev.clientY, coarse ? 60 : 26, p.obj);
    if (p.obj && (!coarse || cands.length <= 1)) { go(p.obj); return; }
    if (cands.length) { showPick(cands, ev.clientX, ev.clientY); return; }
    hidePick();
    if (p.floor) { pending = null; walkTo(p.floor.x, p.floor.z); ring(p.floor); }
  }
  function onWheel(ev) { ev.preventDefault(); setZoom(zoomGoal * Math.exp(-ev.deltaY * 0.0016)); }
  let ringMesh;
  function ring(pt) {
    if (!ringMesh) { ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 24), new THREE.MeshBasicMaterial({ color: 0xf2c46b, transparent: true })); ringMesh.rotation.x = -Math.PI / 2; }
    root.add(ringMesh); ringMesh.position.set(pt.x, 0.02, pt.z); ringMesh.material.opacity = 1; ringMesh.scale.set(1, 1, 1);
  }
  /* 생각하기(힌트)가 가리키는 사물: 바닥에 빛나는 고리 */
  function highlight(id, ms = 8000) {
    const o = objects.find(o => o.id === id); if (!o) return false;
    if (hlRing) root.remove(hlRing);
    hlRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, depthWrite: false }));
    hlRing.rotation.x = -Math.PI / 2; hlRing.position.set(o.at[0], 0.03, o.at[1]); root.add(hlRing);
    hlUntil = performance.now() + ms;
    const mk = markers.find(m => m.userData.id === id); if (mk) mk.visible = true;
    return true;
  }

  /* ───────── 루프 ───────── */
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
    if (!room) return;
    step(dt);
    markers.forEach((m, i) => { m.rotation.y = t * 2; m.position.y = (objects.find(o => o.id === m.userData.id)?.my || 2.2) + Math.sin(t * 3 + i) * 0.06; });
    if (ringMesh && ringMesh.parent) { ringMesh.material.opacity *= 0.93; ringMesh.scale.multiplyScalar(1.02); if (ringMesh.material.opacity < 0.05) root.remove(ringMesh); }
    if (hlRing) { const left = hlUntil - performance.now(); if (left <= 0) { root.remove(hlRing); hlRing = null; refreshMarkers(); } else { const s = 1 + Math.sin(t * 5) * 0.12; hlRing.scale.set(s, s, s); hlRing.material.opacity = Math.min(1, left / 800) * (0.65 + Math.sin(t * 5) * 0.3); } }
    root.traverse(n => { if (n.userData.flicker) n.intensity = Math.random() < 0.03 ? 0.15 : 0.9; });
    npcs.forEach((n, i) => CHARS.animate(n, t + i * 2, false));
    if (Math.abs(zoom - zoomGoal) > 0.001) { zoom += (zoomGoal - zoom) * Math.min(1, dt * 10); camera.zoom = zoomFit * zoom; camera.updateProjectionMatrix(); }
    const want = camTarget(_t);
    lookAt.lerp(want, Math.min(1, dt * 4)); placeCam();
    renderer.render(scene, camera);
  }
  const _t = new THREE.Vector3();
  function resize() {
    const el = renderer.domElement.parentElement;
    if (!el.clientWidth || !el.clientHeight) return;
    renderer.setSize(el.clientWidth, el.clientHeight);
    fitCamera();
  }

  function init(container, callbacks) {
    cb = callbacks;
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.75 : 2));
    renderer.domElement.style.touchAction = 'none';
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
    clock = new THREE.Clock(); raycaster = new THREE.Raycaster(); mouse = new THREE.Vector2();
    resize(); addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(container);
    if (matchMedia('(pointer: coarse)').matches) { zoom = zoomGoal = callbacks.mobileZoom ?? 1.55; }
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onPMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', ev => { ptrs.delete(ev.pointerId); pinch = null; down = null; });
    cv.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') setHover(null, ev); });
    cv.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('click', ev => { const b = ev.target.closest('[data-pick]'); if (!b) return; const o = objects.find(o => o.id === b.dataset.pick); if (o) go(o); });
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.key.toLowerCase()] = true; });
    addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
    loop();
  }
  function openDrawer() {
    const o = objects.find(o => o.id === 'drawer'); if (!o) return;
    const g = o.group; if (g.userData.open) return; g.userData.open = true;
    g.userData.diary.visible = true;
    let k = 0; const iv = setInterval(() => { k++; g.position.z += 0.025; if (k >= 16) clearInterval(iv); }, 16);
  }

  /* ───────── 스냅샷: 게임 속 3D 장면을 CCTV 화면·사진·프로필 사진으로 찍는다 ─────────
   * snap({ set: 'lobby'|'studio'|… 또는 SETS 이름, cam:[x,y,z], look:[x,y,z], fov, figs:[{id|cat, at:[x,z], ry, over, mood, walk, pose}], door:'open', hideNpcs, w, h })
   * 같은 요청은 캐시에서 바로 돌려준다. */
  let snapR = null, snapTimer = 0;
  const snapCache = new Map();
  function snapRenderer(w, h) {
    if (!snapR) {
      snapR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      snapR.shadowMap.enabled = true; snapR.shadowMap.type = THREE.PCFSoftShadowMap;
      snapR.outputEncoding = THREE.sRGBEncoding; snapR.toneMapping = THREE.ACESFilmicToneMapping;
    }
    snapR.setPixelRatio(1); snapR.setSize(w, h, false);
    clearTimeout(snapTimer); snapTimer = setTimeout(() => { snapR.dispose(); snapR.forceContextLoss(); snapR = null; }, 5000);
    return snapR;
  }
  function buildOff(fn) {
    const saved = [root, objects, colliders, markers, npcs, floorMesh, refs];
    root = new THREE.Group(); objects = []; colliders = []; markers = []; npcs = []; refs = {};
    let out;
    try { fn(); out = { group: root, refs, npcs, markers }; }
    finally { [root, objects, colliders, markers, npcs, floorMesh, refs] = saved; }
    out.markers.forEach(m => { m.visible = false; });
    return out;
  }
  function snap(o) {
    const key = o.key || JSON.stringify(o);
    if (snapCache.has(key)) return snapCache.get(key);
    const w = o.w || 640, h = o.h || 360;
    try {
      const sc = new THREE.Scene();
      const built = buildOff(() => (ROOMS[o.set] ? ROOMS[o.set].build(o.sceneState) : SETS[o.set]()));
      sc.add(built.group);
      if (o.hideNpcs) built.npcs.forEach(n => { n.visible = false; });
      if (o.door === 'open' && built.refs.door) { built.refs.door.visible = false; built.refs.knob.visible = false; built.refs.gap.visible = true; }
      if (o.frontWall && ROOMS[o.set]) { const RM = ROOMS[o.set]; sc.add(box(RM.W + 0.4, 3, 0.2, o.frontWall, 0, 0, RM.D / 2 + 0.1)); }
      sc.background = new THREE.Color(o.bg ?? 0x111214);
      (o.figs || []).forEach(f => {
        const m = f.cat ? catFig(f.cat === true ? 0x9a9aa2 : f.cat, f.pose || 'sit') : figure(f.id, f.over);
        m.position.set(f.at[0], f.y || 0, f.at[1]); m.rotation.y = f.ry || 0;
        if (f.mood && !f.cat) CHARS.setExpression(m, f.mood);
        if (f.walk && !f.cat) CHARS.animate(m, f.walk, true);
        if (f.arms && !f.cat) {
          m.userData.limbs.armL.rotation.x = f.arms[0];
          m.userData.limbs.armR.rotation.x = f.arms[1];
        }
        sc.add(m);
      });
      const cam = new THREE.PerspectiveCamera(o.fov || 50, w / h, 0.05, 90);
      cam.position.set(...o.cam); cam.lookAt(new THREE.Vector3(...o.look));
      const r = snapRenderer(w, h);
      r.toneMappingExposure = o.exposure || 1.1;
      r.render(sc, cam);
      const url = r.domElement.toDataURL('image/jpeg', 0.86);
      sc.traverse(n => { if (n.geometry) n.geometry.dispose(); });
      snapCache.set(key, url);
      return url;
    } catch (e) { console.warn('snap 실패', e); return ''; }
  }
  /* 프로필 사진: 얼굴과 어깨 */
  const PF_BG = { seojin: 0xf3d9c0, seoyun: 0xcfe3f2, prof: 0xd9d2e2, taeo: 0xc9ced6, woobin: 0xd7dadf, detective: 0xc8d2e0, jisu: 0xf2dcb0, grandma: 0xf0d2da, guard: 0xcfd6e2, seoa: 0xf6d6e0, doyun: 0xc8d4e6, manager: 0xdfe8c8, grad1: 0xd2e2cc, grad2: 0xeee0c4 };
  function portrait(id, mood) {
    if (id === 'cat:dubu' || id === 'cat:mochi') {
      return snap({ key: 'pf:' + id, set: 'plain', w: 192, h: 192, bg: id === 'cat:dubu' ? 0xf6e2c8 : 0xe2dccf, fov: 26, cam: [0.25, 0.95, 1.9], look: [0, 0.62, 0], figs: [{ cat: id === 'cat:dubu' ? 0xf4f1ea : 0x9a9aa2, at: [0, 0], ry: 0.15 }] });
    }
    return snap({ key: 'pf:' + id + (mood || ''), set: 'plain', w: 192, h: 192, bg: PF_BG[id] ?? 0xdedad2, fov: 24, cam: [0.35, 1.42, 3.2], look: [0, 1.22, 0], figs: [{ id, at: [0, 0], ry: 0.1, mood }] });
  }

  return {
    init, goRoom, openDrawer, refreshMarkers, highlight, snap, portrait,
    zoomBy(k) { setZoom(zoomGoal * k); }, setZoom, get zoom() { return zoomGoal; },
    express(mood, ms = 2600) { if (!player) return; CHARS.setExpression(player, mood); clearTimeout(this._et); if (ms) this._et = setTimeout(() => player && CHARS.setExpression(player, player.userData.spec.eye.mood), ms); },
    walkTo(id) { const o = objects.find(o => o.id === id); if (!o) return false; go(o); return true; },
    has(id) { return objects.some(o => o.id === id); },
    screenPos(id) { const o = objects.find(o => o.id === id); return o ? screenOf(o) : null; },
    playerScreen() { if (!player) return null; const v = player.position.clone(); v.y = 2.3; v.project(camera); const r = renderer.domElement.getBoundingClientRect(); return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height }; },
    setEnabled(v) { enabled = v; if (!v) { setHover(null, null); hidePick(); Object.keys(keys).forEach(k => keys[k] = false); } },
    get room() { return room && room.id; },
    debug() { return { p: player && [player.position.x.toFixed(2), player.position.z.toFixed(2)], target, pending: pending && pending.id, stuckT, enabled, zoom: zoomGoal, fov: camera.fov.toFixed(1) }; },
  };
})();
