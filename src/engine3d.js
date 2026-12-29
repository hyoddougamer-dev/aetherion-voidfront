// Valkor Online — 60 FPS 3D Cel-Shaded Anime/Comic Engine (Three.js + CC0 Quaternius)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { CLASSES, OUTFITS, SECTORS } from './data.js';

// Crisp 3-band toon shading ramp (Option 1: Cel-Shaded Anime/Comic)
function createToonGradient() {
  const data = new Uint8Array([
    64, 64, 68, 255,
    158, 160, 168, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const TOON_GRAD = createToonGradient();
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x070912, side: THREE.BackSide });

export class ValkorEngine3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    this.outlinesEnabled = true;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1628);
    this.scene.fog = new THREE.FogExp2(0x0f1628, 0.017);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 120);
    this.camPos = new THREE.Vector3(0, 11.5, 11);
    this.camLook = new THREE.Vector3(0, 0.9, 0);
    this.shakeTime = 0;
    this.shakeAmp = 0;

    // Studio & Creator mode
    this.mode = 'title'; // 'title' | 'creator' | 'play'
    this.creatorRotY = 0.3;

    // Asset cache
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.sharedAnims = null;

    // Dynamic pools
    this.vfx = [];
    this.crystalsAnim = [];
    this.outlineMeshes = [];
    this.mixers = new Set();

    // Entity scene groups
    this.worldGroup = new THREE.Group();
    this.entitiesGroup = new THREE.Group();
    this.vfxGroup = new THREE.Group();
    this.creatorGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.entitiesGroup, this.vfxGroup, this.creatorGroup);

    this._setupLights();
    this._setupCreatorPedestal();

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth || 960;
    const h = window.innerHeight || 480;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _setupLights() {
    this.hemi = new THREE.HemisphereLight(0x88c8f0, 0x24183c, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff6ea, 1.48);
    this.sun.position.set(10, 18, 12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.isMobile ? 512 : 1024, this.isMobile ? 512 : 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 52;
    const d = 18;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(this.sun, this.sun.target);

    this.rimCyan = new THREE.PointLight(0x22eeff, 3.2, 24);
    this.rimCyan.position.set(-6, 4.5, 4);
    this.scene.add(this.rimCyan);

    this.rimViolet = new THREE.PointLight(0xc070ff, 3.0, 24);
    this.rimViolet.position.set(6, 4.5, -4);
    this.scene.add(this.rimViolet);
  }

  _setupCreatorPedestal() {
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.32, 0.22, 24),
      new THREE.MeshToonMaterial({ color: 0x1c2840, gradientMap: TOON_GRAD })
    );
    ped.position.set(0, 0.11, 0);
    ped.receiveShadow = true;
    this.creatorGroup.add(ped);

    this.creatorRing = this.makeRuneRing(1.22, 0x38e8ff, 0.9);
    this.creatorRing.position.set(0, 0.23, 0);
    this.creatorGroup.add(this.creatorRing);
    this.creatorGroup.position.set(0, 0, 80); // isolated studio platform far from world!
    this.creatorHeroSlot = new THREE.Group();
    this.creatorHeroSlot.position.set(0, 0.22, 0);
    this.creatorGroup.add(this.creatorHeroSlot);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(8, 32),
      new THREE.MeshToonMaterial({ color: 0x121b2e, gradientMap: TOON_GRAD })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.creatorGroup.add(floor);
  }

  async loadGLB(filename) {
    if (this.cache.has(filename)) return this.cache.get(filename);
    const glb = await new Promise((res, rej) =>
      this.loader.load(`./assets/models/${filename}`, res, undefined, rej)
    );
    this.cache.set(filename, glb);
    return glb;
  }

  async preloadCore(onProgress) {
    const core = [
      'cyberpunk_Character.glb',
      'modular_sci_fi_FloorTile_Basic.glb',
      'modular_sci_fi_FloorTile_Basic2.glb',
      'modular_sci_fi_Column_1.glb',
      'modular_sci_fi_Props_Capsule.glb',
      'modular_sci_fi_Props_Computer.glb',
      'modular_sci_fi_Props_Chest.glb',
      'modular_sci_fi_Door_Double.glb',
      'medieval_weapons_pack_Claymore.glb',
      'medieval_weapons_pack_Shield_Heater_2.glb',
      'modular_sci_fi_guns_pack_AR_3.glb',
      'medieval_weapons_pack_Scythe.glb',
      'medieval_weapons_pack_Spear.glb',
      'cyberpunk_pack_Enemy_Flying_Gun.glb',
      'cyberpunk_pack_Enemy_2Legs_Gun.glb',
      'cyberpunk_pack_Enemy_Large_Gun.glb',
      'modular_men_Spacesuit.glb',
      'modular_men_Swat.glb',
      'modular_men_Punk.glb',
      'modular_women_SciFi.glb',
      'modular_women_Witch.glb',
      'modular_women_Soldier.glb',
    ];
    let done = 0;
    await Promise.all(core.map(async (f) => {
      await this.loadGLB(f);
      done++;
      if (onProgress) onProgress(done / core.length);
    }));
    this.sharedAnims = this.cache.get('cyberpunk_Character.glb').animations;
    this.buildWorld();
  }

  // Convert standard materials to crisp 3-band Cel-Shaded Toon + optional dark ink outline!
  applyCelStyle(root, opts = {}) {
    const { outline = true, outlineScale = 1.036, tintHex = null, tintAmt = 0.34, darken = 1.0, emissiveHex = null, emissiveInt = 0 } = opts;
    const tintCol = tintHex && tintHex !== '#ffffff' ? new THREE.Color(tintHex) : null;
    const meshes = [];
    root.traverse(c => { if (c.isMesh && !c.userData.isOutline) meshes.push(c); });

    for (const c of meshes) {
      c.castShadow = true;
      c.receiveShadow = true;
      const old = c.material;
      if (old && !Array.isArray(old)) {
        const col = old.color ? old.color.clone() : new THREE.Color(0xffffff);
        if (tintCol) col.lerp(tintCol, tintAmt);
        if (darken !== 1.0) col.multiplyScalar(darken);
        const toon = new THREE.MeshToonMaterial({
          color: col,
          map: old.map || null,
          emissive: emissiveHex ? new THREE.Color(emissiveHex) : (old.emissive ? old.emissive.clone() : new THREE.Color(0x000000)),
          emissiveIntensity: emissiveHex ? emissiveInt : (old.emissiveIntensity || 0),
          gradientMap: TOON_GRAD,
        });
        c.material = toon;
      }
      if (outline) {
        let om;
        if (c.isSkinnedMesh) {
          om = new THREE.SkinnedMesh(c.geometry, OUTLINE_MAT);
          om.bind(c.skeleton, c.bindMatrix);
          om.scale.setScalar(outlineScale);
          om.userData.isOutline = true;
          om.visible = this.outlinesEnabled;
          c.parent.add(om);
        } else {
          om = new THREE.Mesh(c.geometry, OUTLINE_MAT);
          om.scale.setScalar(outlineScale + 0.01);
          om.userData.isOutline = true;
          om.visible = this.outlinesEnabled;
          c.add(om);
        }
        this.outlineMeshes.push(om);
      }
    }
  }

  setOutlinesEnabled(on) {
    this.outlinesEnabled = !!on;
    for (const om of this.outlineMeshes) {
      if (om) om.visible = this.outlinesEnabled;
    }
  }

  makeRuneRing(radius, colorHex, opacity = 0.85) {
    const grp = new THREE.Group();
    const r1 = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.86, radius, 32),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity })
    );
    r1.rotation.x = -Math.PI / 2;
    grp.add(r1);
    const r2 = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.56, radius * 0.62, 6),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: opacity * 0.65 })
    );
    r2.rotation.x = -Math.PI / 2;
    grp.add(r2);
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.88, 24),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = -0.005;
    grp.add(fill);
    return grp;
  }

  makeCrystalSpire(colorHex, h = 2.4) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.72, 0.4, 6),
      new THREE.MeshToonMaterial({ color: 0x24304a, gradientMap: TOON_GRAD })
    );
    base.position.y = 0.2;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const crys = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52, 0),
      new THREE.MeshToonMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.75,
        gradientMap: TOON_GRAD,
      })
    );
    crys.scale.set(0.85, h, 0.85);
    crys.position.y = 1.6;
    crys.castShadow = true;
    const om = new THREE.Mesh(crys.geometry, OUTLINE_MAT);
    om.scale.setScalar(1.07);
    om.userData.isOutline = true;
    om.visible = this.outlinesEnabled;
    crys.add(om);
    this.outlineMeshes.push(om);
    g.add(crys);
    this.crystalsAnim.push({ mesh: crys, baseY: 1.6, phase: Math.random() * Math.PI * 2 });
    return g;
  }

  buildWorld() {
    this.worldGroup.clear();
    this.crystalsAnim = [];

    const floor1 = this.cache.get('modular_sci_fi_FloorTile_Basic.glb').scene;
    const floor2 = this.cache.get('modular_sci_fi_FloorTile_Basic2.glb').scene;
    const col1 = this.cache.get('modular_sci_fi_Column_1.glb').scene;
    const capsule = this.cache.get('modular_sci_fi_Props_Capsule.glb').scene;
    const comp = this.cache.get('modular_sci_fi_Props_Computer.glb').scene;
    const chest = this.cache.get('modular_sci_fi_Props_Chest.glb').scene;
    const door = this.cache.get('modular_sci_fi_Door_Double.glb').scene;

    // 1. Base Alien Planet Surface (deep dark twilight obsidian — Layer 1)
    const planet = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshToonMaterial({ color: 0x0e0f1e, gradientMap: TOON_GRAD })
    );
    planet.rotation.x = -Math.PI / 2;
    planet.position.y = -0.06;
    planet.receiveShadow = true;
    this.worldGroup.add(planet);

    const placeTile = (x, z, alt = false) => {
      const t = (alt ? floor2 : floor1).clone();
      this.applyCelStyle(t, { outline: false, tintHex: '#1c283e', tintAmt: 0.65, darken: 0.24 });
      t.position.set(x, -0.08, z);
      this.worldGroup.add(t);
    };

    // 2. Orbital Citadel Hub (0, 0) — 7x7 modular sci-fi steel deck
    for (let gx = -5; gx <= 5; gx++) {
      for (let gz = -5; gz <= 5; gz++) {
        if (Math.abs(gx) === 5 && Math.abs(gz) === 5) continue;
        placeTile(gx * 2.0, gz * 2.0, (gx + gz) % 2 === 0);
      }
    }
    // Safe Zone Cyan Holographic Ring
    const safeRing = this.makeRuneRing(10.5, 0x38e8ff, 0.55);
    safeRing.position.set(0, 0.08, 0);
    this.worldGroup.add(safeRing);

    // 3. Glowing Energy Bridges radiating East (Circuits), West (Rift), North (Void Core)
    const addBridge = (x0, z0, len, horizontal, colorHex) => {
      const count = Math.floor(len / 2);
      for (let i = 0; i < count; i++) {
        const bx = horizontal ? x0 + i * 2 : x0;
        const bz = horizontal ? z0 : z0 - i * 2;
        placeTile(bx, bz, i % 2 === 0);
      }
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(horizontal ? len : 0.34, horizontal ? 0.34 : len),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(horizontal ? x0 + len / 2 - 1 : x0, 0.08, horizontal ? z0 : z0 - len / 2 + 1);
      this.worldGroup.add(strip);
    };
    addBridge(12, 0, 26, true, 0x48f0b8);    // East -> Circuit Sector (Lv 1-5)
    addBridge(-36, 0, 26, true, 0xc078ff);   // West -> Basalt Rift (Lv 6-12)
    addBridge(0, -12, 26, false, 0xff6850);  // North -> Void Core (Lv 13-20)

    // 4. Sector 1 East Platform (Circuit Sector Lv 1-5)
    for (let gx = 10; gx <= 18; gx++) {
      for (let gz = -5; gz <= 5; gz++) {
        if ((gx + gz) % 3 === 0) continue;
        placeTile(gx * 2.0, gz * 2.0, (gx + gz) % 2 === 0);
      }
    }

    // 5. Citadel Props (Cryo Pods, Tech Terminals, Blast Gates, Chest, Columns)
    const placeProp = (src, x, z, ry = 0, s = 1) => {
      const p = src.clone();
      this.applyCelStyle(p, { outline: true, outlineScale: 1.03 });
      p.scale.setScalar(s);
      p.position.set(x, 0, z);
      p.rotation.y = ry;
      this.worldGroup.add(p);
    };
    // Back/corner columns (clear camera visibility!)
    for (const [cx, cz] of [[-8, -8], [0, -9], [8, -8], [-8, 8], [8, 8]]) {
      placeProp(col1, cx, cz, 0, 1);
    }
    placeProp(capsule, -5.5, -6.5, 0.3, 1.05);
    placeProp(capsule, -3.2, -6.5, 0.1, 1.05);
    placeProp(comp, 4.2, -6.4, -0.25, 1.05);
    placeProp(chest, 6.2, -5.5, -0.4, 1.15);
    placeProp(door, 11.2, 0, Math.PI / 2, 1.0);
    placeProp(door, -11.2, 0, Math.PI / 2, 1.0);
    placeProp(door, 0, -11.2, 0, 1.0);

    // 6. Glowing Arcane Crystal Spires & Rune Circles in Combat Sectors (Sci-Fi + Fantasy!)
    const spires = [
      // Circuit Sector (Cyan/Emerald crystals)
      [22, -9, 0x38f0b8, 2.2], [35, -8, 0x22eeff, 2.6], [36, 9, 0x38f0b8, 2.3], [24, 9, 0x22eeff, 2.1],
      // Basalt Rift (Violet/Cyan Arcane crystals)
      [-22, -10, 0xc078ff, 2.8], [-35, -9, 0x38e8ff, 2.4], [-36, 9, 0xb868ff, 3.0], [-23, 10, 0xd478ff, 2.5],
      // Void Core Boss Arena (Crimson/Violet spires)
      [-10, -24, 0xff4858, 3.0], [10, -24, 0xff4858, 3.0], [-11, -38, 0xc060ff, 3.4], [11, -38, 0xc060ff, 3.4], [0, -43, 0xff3850, 3.8],
    ];
    for (const [sx, sz, col, h] of spires) {
      const sp = this.makeCrystalSpire(col, h);
      sp.position.set(sx, 0, sz);
      this.worldGroup.add(sp);
    }

    // Arcane Rune Circles marking each combat sector & boss altar
    const rCirc = this.makeRuneRing(4.2, 0x48f0b8, 0.72); rCirc.position.set(34, 0.08, 0); this.worldGroup.add(rCirc);
    const rRift = this.makeRuneRing(5.0, 0xc078ff, 0.78); rRift.position.set(-32, 0.08, 0); this.worldGroup.add(rRift);
    const rCore = this.makeRuneRing(6.8, 0xff4458, 0.85); rCore.position.set(0, 0.08, -32); this.worldGroup.add(rCore);
  }

  _findBone(root, cleanNames) {
    const bones = [];
    root.traverse(o => { if (o.isBone) bones.push(o); });
    for (const k of cleanNames) {
      for (const b of bones) {
        const cn = b.name.replace(/[._\s]/g, '').toLowerCase();
        if (cn === k || cn.endsWith(k)) return b;
      }
    }
    return null;
  }

  _attachHandWeapon(charRoot, boneKeys, glbName, targetMeters, offset, rot, energyHex, accentType = null) {
    const glb = this.cache.get(glbName);
    const bone = this._findBone(charRoot, boneKeys);
    if (!glb || !bone) return null;

    // Normalize raw weapon size in meters
    const w = glb.scene.clone();
    const box = new THREE.Box3().setFromObject(w);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const maxDim = Math.max(sz.x, sz.y, sz.z) || 1;
    const normScale = targetMeters / maxDim;

    // Crisp dark cel-shaded metallic look with subtle plasma tint
    this.applyCelStyle(w, {
      outline: true,
      outlineScale: 1.055,
      tintHex: '#2c3a50',
      tintAmt: 0.36,
      emissiveHex: energyHex,
      emissiveInt: 0.16,
    });

    const socket = new THREE.Group();
    w.scale.setScalar(normScale);
    socket.add(w);

    // Sleek glowing sci-fi energy core accent cleanly aligned to each weapon!
    const glowMat = new THREE.MeshBasicMaterial({ color: energyHex });
    if (accentType === 'blade') {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.036, targetMeters * 0.62, 0.042), glowMat);
      strip.position.set(0, targetMeters * 0.44, 0);
      socket.add(strip);
    } else if (accentType === 'rifle') {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(targetMeters * 0.52, 0.032, 0.042), glowMat);
      rail.position.set(targetMeters * 0.10, targetMeters * 0.17, 0);
      socket.add(rail);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), glowMat);
      muzzle.position.set(targetMeters * 0.50, targetMeters * 0.15, 0);
      socket.add(muzzle);
    } else if (accentType === 'staff') {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: energyHex })
      );
      gem.scale.set(0.8, 1.45, 0.8);
      gem.position.set(0, targetMeters * 0.72, 0);
      socket.add(gem);
    } else if (accentType === 'scythe') {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 8), glowMat);
      collar.position.set(0, targetMeters * 0.38, 0);
      socket.add(collar);
    } else if (accentType === 'shield') {
      const rim = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.19, 6), new THREE.MeshBasicMaterial({ color: energyHex, side: THREE.DoubleSide }));
      rim.position.set(0, 0, 0.085);
      socket.add(rim);
    }

    // Compensate for CharacterArmature world scale (100x in Quaternius FBX->GLB)
    charRoot.updateMatrixWorld(true);
    const bws = new THREE.Vector3();
    bone.getWorldScale(bws);
    const inv = 1 / (bws.x || 1);
    socket.scale.setScalar(inv);
    socket.position.set(offset[0] * inv, offset[1] * inv, offset[2] * inv);
    socket.rotation.set(rot[0], rot[1], rot[2]);
    bone.add(socket);
    return socket;
  }

  async createHeroRig(profile) {
    const cls = CLASSES[profile.classId] || CLASSES.vanguard;
    const gender = profile.gender === 'female' ? 'female' : 'male';
    const outfits = OUTFITS[gender];
    const outfitObj = outfits.find(o => o.id === profile.outfit) || outfits[0];
    let glb;
    try {
      glb = await this.loadGLB(outfitObj.file);
    } catch (err) {
      console.warn('Outfit GLB fallback:', outfitObj.file, err);
      glb = this.cache.get('cyberpunk_Character.glb');
    }

    const wrap = new THREE.Group();
    const model = SkeletonUtils.clone(glb.scene);
    this.applyCelStyle(model, { outline: true, outlineScale: 1.03, tintHex: profile.armorTint });
    wrap.add(model);

    // Hero glowing ground ring
    const energyHex = parseInt((profile.energyColor || cls.accent).replace('#', ''), 16);
    const ring = this.makeRuneRing(0.85, energyHex, 0.85);
    ring.position.y = 0.06;
    wrap.add(ring);

    // Attach normalized 3D Class Weapons directly into HandR & HandL palm bones!
    if (cls.weapon === 'claymore') {
      this._attachHandWeapon(model, ['handr', 'wristr', 'lowerarmr'], 'medieval_weapons_pack_Claymore.glb', 1.24, [0, 0.06, 0.02], [Math.PI * 0.52, -0.18, 0.06], energyHex, 'blade');
    } else if (cls.weapon === 'rifle') {
      this._attachHandWeapon(model, ['handr', 'wristr', 'lowerarmr'], 'modular_sci_fi_guns_pack_AR_3.glb', 0.72, [0, 0.05, 0.04], [0, -Math.PI * 0.5, Math.PI * 0.5], energyHex, 'rifle');
    } else if (cls.weapon === 'spear') {
      // Vertical Archmage Crystal Staff gripped right in the palm!
      this._attachHandWeapon(model, ['handr', 'wristr', 'lowerarmr'], 'medieval_weapons_pack_Spear.glb', 1.54, [0, -0.08, 0.03], [Math.PI, 0, 0.12], energyHex, 'staff');
    } else if (cls.weapon === 'scythe') {
      this._attachHandWeapon(model, ['handr', 'wristr', 'lowerarmr'], 'medieval_weapons_pack_Scythe.glb', 1.46, [0, 0.06, 0.02], [Math.PI * 0.52, Math.PI * 0.5, 0], energyHex, 'scythe');
    }
    if (cls.offhand === 'shield') {
      this._attachHandWeapon(model, ['handl', 'wristl', 'lowerarml'], 'medieval_weapons_pack_Shield_Heater_2.glb', 0.62, [0.05, 0.06, 0.04], [0, Math.PI * 0.5, 0], 0x22d8ff, 'shield');
    }

    // Arcanist Orbiting Arcane Halo & Crystals!
    let orbitGroup = null;
    if (cls.hasCrystals) {
      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.42, -0.32);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.022, 8, 28),
        new THREE.MeshBasicMaterial({ color: energyHex, transparent: true, opacity: 0.78 })
      );
      orbitGroup.add(halo);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const cr = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshToonMaterial({ color: energyHex, emissive: energyHex, emissiveIntensity: 1.2, gradientMap: TOON_GRAD })
        );
        cr.scale.set(0.7, 1.5, 0.7);
        cr.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0);
        orbitGroup.add(cr);
      }
      wrap.add(orbitGroup);
    }

    // Technomancer Floating AI Companion Drone (framed cleanly beside shoulder!)
    let droneObj = null;
    if (cls.hasDrone) {
      const drGlb = this.cache.get('cyberpunk_pack_Enemy_Flying_Gun.glb');
      if (drGlb) {
        droneObj = SkeletonUtils.clone(drGlb.scene);
        droneObj.scale.setScalar(0.28);
        droneObj.position.set(0.78, 1.56, 0.14);
        this.applyCelStyle(droneObj, { outline: true, outlineScale: 1.05, tintHex: profile.energyColor || '#38f0b8' });
        wrap.add(droneObj);
      }
    }

    // Animation Mixer using shared 22-clip Quaternius Armature!
    const mixer = new THREE.AnimationMixer(model);
    this.mixers.add(mixer);
    const actions = {};
    for (const clip of this.sharedAnims) {
      const short = clip.name.split('|').pop();
      actions[short] = mixer.clipAction(clip);
    }
    const rig = {
      group: wrap,
      model,
      mixer,
      actions,
      currentAnim: null,
      ring,
      orbitGroup,
      droneObj,
      shieldMesh: null,
      play(name, { loop = true, timeScale = 1, fade = 0.14 } = {}) {
        const next = actions[name] || actions.Idle_Neutral;
        if (!next) return;
        if (this.currentAnim === next && loop) return;
        next.reset();
        next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        next.clampWhenFinished = !loop;
        next.timeScale = timeScale;
        if (this.currentAnim && this.currentAnim !== next) {
          this.currentAnim.fadeOut(fade);
          next.fadeIn(fade);
        }
        next.play();
        this.currentAnim = next;
      },
      setShield(active) {
        if (active && !this.shieldMesh) {
          const sh = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.22, wireframe: true })
          );
          sh.position.y = 1.05;
          wrap.add(sh);
          this.shieldMesh = sh;
        } else if (!active && this.shieldMesh) {
          wrap.remove(this.shieldMesh);
          this.shieldMesh.geometry.dispose();
          this.shieldMesh.material.dispose();
          this.shieldMesh = null;
        }
      },
      dispose: () => {
        this.mixers.delete(mixer);
        if (wrap.parent) wrap.parent.remove(wrap);
      },
    };
    rig.play(cls.animIdle);
    return rig;
  }

  createEnemyRig(tpl) {
    const glb = this.cache.get(tpl.model);
    const wrap = new THREE.Group();
    const model = SkeletonUtils.clone(glb.scene);
    model.scale.setScalar(tpl.scale);
    model.position.y = tpl.yOff || 0;
    this.applyCelStyle(model, { outline: true, outlineScale: 1.038, tintHex: tpl.tint });
    wrap.add(model);

    const targetRing = this.makeRuneRing(tpl.boss ? 1.45 : 0.92, 0xff3452, 0.92);
    targetRing.position.y = 0.07;
    targetRing.visible = false;
    wrap.add(targetRing);

    const mixer = new THREE.AnimationMixer(model);
    this.mixers.add(mixer);
    const actions = {};
    for (const clip of glb.animations) {
      const short = clip.name.split('|').pop();
      actions[short] = mixer.clipAction(clip);
    }

    const rig = {
      group: wrap,
      model,
      mixer,
      actions,
      targetRing,
      currentAnim: null,
      play(name, { loop = true, timeScale = 1 } = {}) {
        const next = actions[name] || actions.Idle || Object.values(actions)[0];
        if (!next) return;
        if (this.currentAnim === next && loop) return;
        next.reset();
        next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        next.clampWhenFinished = !loop;
        next.timeScale = timeScale;
        if (this.currentAnim && this.currentAnim !== next) {
          this.currentAnim.fadeOut(0.12);
          next.fadeIn(0.12);
        }
        next.play();
        this.currentAnim = next;
      },
      dispose: () => {
        this.mixers.delete(mixer);
        if (wrap.parent) wrap.parent.remove(wrap);
      },
    };
    rig.play('Idle');
    this.entitiesGroup.add(wrap);
    return rig;
  }

  createNpcRig(x, z, colorHex) {
    const glb = this.cache.get('cyberpunk_Character.glb');
    const wrap = new THREE.Group();
    const model = SkeletonUtils.clone(glb.scene);
    this.applyCelStyle(model, { outline: true, outlineScale: 1.032, tintHex: colorHex });
    wrap.add(model);
    const ring = this.makeRuneRing(0.95, parseInt(colorHex.replace('#', ''), 16), 0.78);
    ring.position.y = 0.06;
    wrap.add(ring);
    wrap.position.set(x, 0, z);
    wrap.rotation.y = Math.atan2(-x, 3 - z);

    const mixer = new THREE.AnimationMixer(model);
    this.mixers.add(mixer);
    const idle = glb.animations.find(a => a.name.includes('Idle_Neutral')) || glb.animations[0];
    if (idle) mixer.clipAction(idle).play();

    this.entitiesGroup.add(wrap);
    return { group: wrap, mixer };
  }

  // ==================== 3D CEL-SHADED COMBAT VFX ====================
  triggerShake(amp = 0.22, dur = 0.14) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  spawnSlashArc(x, z, rotY, colorHex = '#ff8a30', radius = 1.95) {
    const col = new THREE.Color(colorHex);
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.52, radius, 20, 1, -0.85, 1.7),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotY - Math.PI / 2;
    mesh.position.set(x, 1.15, z);
    this.vfxGroup.add(mesh);
    this.vfx.push({ mesh, life: 0.22, maxLife: 0.22, spin: 4.5, grow: 1.8 });
  }

  spawnBeam(x1, z1, x2, z2, colorHex = '#22eeff') {
    const dx = x2 - x1, dz = z2 - z1;
    const dist = Math.hypot(dx, dz) || 0.1;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, dist, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.92 })
    );
    mesh.position.set((x1 + x2) / 2, 1.25, (z1 + z2) / 2);
    mesh.rotation.z = Math.PI / 2;
    mesh.rotation.y = -Math.atan2(dz, dx);
    this.vfxGroup.add(mesh);
    this.vfx.push({ mesh, life: 0.18, maxLife: 0.18 });
  }

  spawnShockwave(x, z, maxRadius, colorHex = '#c078ff', dur = 0.38) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.0, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.14, z);
    this.vfxGroup.add(mesh);
    this.vfx.push({ mesh, life: dur, maxLife: dur, expandTo: maxRadius });
  }

  spawnSparkBurst(x, y, z, colorHex = '#ffd254', count = 6) {
    const col = new THREE.Color(colorHex);
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 3.5;
      this.vfxGroup.add(m);
      this.vfx.push({
        mesh: m, life: 0.28 + Math.random() * 0.14, maxLife: 0.4,
        vx: Math.cos(ang) * spd, vy: 2.2 + Math.random() * 2.5, vz: Math.sin(ang) * spd,
        sharedGeo: true,
      });
    }
  }

  projectToScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const w = window.innerWidth, h = window.innerHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1 && v.z > -1,
    };
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'creator') {
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
    } else {
      this.camera.fov = 42;
      this.camera.updateProjectionMatrix();
    }
  }

  update(dt, playerPos, elapsed) {
    // Advance all skeletal animations
    for (const mx of this.mixers) mx.update(dt);

    // Floating arcane crystals
    for (const c of this.crystalsAnim) {
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.1 + c.phase) * 0.16;
      c.mesh.rotation.y += dt * 0.65;
    }

    // Update 3D VFX pool
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      const fx = this.vfx[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.vfxGroup.remove(fx.mesh);
        if (!fx.sharedGeo) fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        this.vfx.splice(i, 1);
        continue;
      }
      const p = 1 - fx.life / fx.maxLife;
      fx.mesh.material.opacity = Math.max(0, 1 - p);
      if (fx.spin) fx.mesh.rotation.z -= fx.spin * dt;
      if (fx.grow) fx.mesh.scale.setScalar(1 + p * (fx.grow - 1));
      if (fx.expandTo) fx.mesh.scale.setScalar(0.35 + p * fx.expandTo);
      if (fx.vx !== undefined) {
        fx.mesh.position.x += fx.vx * dt;
        fx.mesh.position.y += fx.vy * dt;
        fx.mesh.position.z += fx.vz * dt;
        fx.vy -= 9.5 * dt;
      }
    }

    // Camera logic
    if (this.mode === 'creator') {
      this.camera.position.set(0.95, 1.85, 84.35);
      this.camera.lookAt(0.75, 1.05, 80);
      this.creatorRing.rotation.y += dt * 0.5;
      this.sun.position.set(5, 10, 86);
      this.sun.target.position.set(0, 0, 80);
      this.rimCyan.position.set(-3, 2.5, 82);
      this.rimViolet.position.set(3, 2.5, 78);
    } else if (this.mode === 'title') {
      const a = elapsed * 0.22;
      this.camera.position.set(Math.sin(a) * 14, 10.5, Math.cos(a) * 14);
      this.camera.lookAt(0, 1.0, -2);
    } else if (playerPos) {
      // Smooth spring-damped top-down 3/4 MMO camera
      const tx = playerPos.x;
      const tz = playerPos.z;
      const desiredPos = new THREE.Vector3(tx, 10.8, tz + 10.4);
      const desiredLook = new THREE.Vector3(tx, 0.9, tz - 0.3);
      const k = 1 - Math.exp(-8.5 * dt);
      this.camPos.lerp(desiredPos, k);
      this.camLook.lerp(desiredLook, k);

      let sx = 0, sy = 0;
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        sx = (Math.random() - 0.5) * this.shakeAmp;
        sy = (Math.random() - 0.5) * this.shakeAmp;
        this.shakeAmp *= 0.86;
      }
      this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
      this.camera.lookAt(this.camLook);

      // Quantized shadow follow so shadows stay razor sharp across the open world
      const qx = Math.round(tx / 2) * 2;
      const qz = Math.round(tz / 2) * 2;
      this.sun.position.set(qx + 10, 18, qz + 12);
      this.sun.target.position.set(qx, 0, qz);
      this.rimCyan.position.set(tx - 6, 4.5, tz + 3);
      this.rimViolet.position.set(tx + 6, 4.5, tz - 3);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
