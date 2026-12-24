import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function createSoftGlowTexture(innerColor = '#ffffff', midColor = 'rgba(255,222,145,0.62)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.24, midColor);
  g.addColorStop(0.6, 'rgba(255, 200, 96, 0.18)');
  g.addColorStop(1, 'rgba(255, 195, 90, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSnowflakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.98)');
  g.addColorStop(0.42, 'rgba(235,246,255,0.65)');
  g.addColorStop(1, 'rgba(220,240,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const TREE_TIERS = Array.from({ length: 8 }, (_, i) => {
  const t = i / 7;
  const radius = THREE.MathUtils.lerp(2.55, 0.58, Math.pow(t, 0.92));
  const height = THREE.MathUtils.lerp(1.56, 1.06, t);
  const centerY = THREE.MathUtils.lerp(1.56, 6.0, t);
  return {
    i,
    t,
    radius,
    height,
    centerY,
    bottomY: centerY - height / 2,
    topY: centerY + height / 2,
    lobes: Math.round(THREE.MathUtils.lerp(11, 6, t))
  };
});

function treeOuterRadiusAt(y) {
  let maxR = 0.14;
  for (const tier of TREE_TIERS) {
    if (y >= tier.bottomY && y <= tier.topY) {
      const normY = (y - tier.bottomY) / tier.height;
      const r = tier.radius * (1 - normY);
      if (r > maxR) maxR = r;
    }
  }
  return maxR;
}

export class ChristmasScene {
  constructor({ canvas, gifts, callbacks }) {
    this.canvas = canvas;
    this.gifts = gifts || [];
    this.callbacks = callbacks || {};

    this.openedIds = new Set();
    this.giftEntries = [];
    this.interactiveMeshes = [];
    this.hoveredGiftId = null;
    this.focusedGiftId = null;
    this.interactionEnabled = false;

    // Scene animation states
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.isLit = false;
    this.lightProgress = 0.12;
    this.lightTarget = 0.12;
    this.starPulse = 0;
    this.hearthEnabled = true;

    // Smooth camera tween
    this.camAnim = null;
    this.defaultCamPos = new THREE.Vector3(0, 4.05, 10.3);
    this.defaultTarget = new THREE.Vector3(0, 3.25, 0);

    // Mouse parallax & pointer tracking
    this.pointer = new THREE.Vector2(-10, -10);
    this.pointerDownPos = { x: 0, y: 0 };
    this.parallax = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();

    // Dynamic bursts
    this.burstSystems = [];
    this.garlandLightMaterials = [];
    this._renderedFrames = 0;
    this._readyFired = false;

    this._initCore();
    this._buildSkyAndEnvironment();
    this._buildLights();
    this._buildSnowGroundAndProps();
    this._buildChristmasTree();
    this._buildGoldenStringLights();
    this._buildStarTopper();
    this._buildHangingGiftBoxes();
    this._buildSnowfall();
    this._buildAmbientBokeh();
    this._bindEvents();
    this._updateResponsiveCamera(true);
    this._animate();
  }

  _initCore() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x091525, 0.025);

    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isMobile = w < 768;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 95);
    this.camera.position.set(0, 4.4, 13.0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.3;
    // Keep soft shadows on desktop; mobile uses baked tree skirt grounding for silky 60fps
    this.renderer.shadowMap.enabled = !this.isMobile;
    if (!this.isMobile) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 15.5;
    this.controls.minPolarAngle = Math.PI * 0.2;
    this.controls.maxPolarAngle = Math.PI * 0.51;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.5;
    this.controls.target.copy(this.defaultTarget);
    this.controls.update();

    this.glowTex = createSoftGlowTexture('#fffdf0', 'rgba(255, 220, 125, 0.72)');
    this.warmGlowTex = createSoftGlowTexture('#fff2cc', 'rgba(255, 178, 72, 0.65)');
    this.snowTex = createSnowflakeTexture();
  }

  _buildSkyAndEnvironment() {
    const skyGeo = new THREE.SphereGeometry(60, 32, 24);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#050d1d') },
        uMid: { value: new THREE.Color('#0f233b') },
        uBottom: { value: new THREE.Color('#27293d') },
        uHearth: { value: 0.42 }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        uniform float uHearth;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, -0.2, 1.0);
          vec3 col = mix(uBottom, uMid, smoothstep(-0.08, 0.25, h));
          col = mix(col, uTop, smoothstep(0.22, 0.85, h));
          vec3 hearthTint = vec3(0.25, 0.12, 0.04) * uHearth * (1.0 - smoothstep(-0.1, 0.25, h));
          gl_FragColor = vec4(col + hearthTint, 1.0);
        }
      `
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));

    // Distant twilight stars
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.18 + Math.random() * 0.82);
      const r = 46 + Math.random() * 8;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.45,
      map: this.glowTex,
      color: 0xfff3d4,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.scene.add(new THREE.Points(starGeo, starMat));
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0xa4cbf5, 0x453124, 0.88);
    this.scene.add(hemi);

    const moon = new THREE.DirectionalLight(0xd6e9ff, 0.9);
    moon.position.set(-7, 13, 8);
    if (!this.isMobile) {
      moon.castShadow = true;
      moon.shadow.mapSize.set(1024, 1024);
      moon.shadow.camera.near = 2;
      moon.shadow.camera.far = 28;
      moon.shadow.camera.left = -7;
      moon.shadow.camera.right = 7;
      moon.shadow.camera.top = 9;
      moon.shadow.camera.bottom = -2;
      moon.shadow.bias = -0.0005;
    }
    this.scene.add(moon);

    // Warm golden rim fill from opposite side so every colorful box pops cleanly
    const rim = new THREE.DirectionalLight(0xffd99c, 0.82);
    rim.position.set(8, 6.5, -7);
    this.scene.add(rim);

    // 2 high-efficiency golden tree lights (front + back) instead of 5 point lights -> 2x faster mobile fragment shader!
    this.treeLights = [
      this._addWarmPointLight(0xffce6b, 0.8, 3.4, 2.2, 16),
      this._addWarmPointLight(0xffc65c, -0.8, 3.5, -2.3, 16)
    ];

    // Cozy fireplace / lantern hearth light
    this.hearthLight = new THREE.PointLight(0xff8e3c, 1.7, 15, 1.4);
    this.hearthLight.position.set(2.35, 1.15, 2.85);
    this.scene.add(this.hearthLight);
  }

  _addWarmPointLight(color, x, y, z, distance) {
    const light = new THREE.PointLight(color, 0.25, distance, 1.35);
    light.position.set(x, y, z);
    this.scene.add(light);
    return light;
  }

  _buildSnowGroundAndProps() {
    const groundGeo = new THREE.CircleGeometry(28, 72);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const hill = Math.exp(-dist * dist * 0.015) * 0.35;
      const drift =
        Math.sin(x * 0.45) * Math.cos(z * 0.4) * 0.14 * THREE.MathUtils.smoothstep(dist, 2.5, 12);
      pos.setY(i, hill + drift - 0.35);
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xdde9f5,
      roughness: 0.76,
      metalness: 0.04
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Crimson & gold quilted tree skirt
    const skirtGroup = new THREE.Group();
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x991f32,
      roughness: 0.82,
      metalness: 0.08
    });
    const skirtMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.08, 2.52, 0.14, 44), skirtMat);
    skirtMesh.position.y = 0.04;
    skirtMesh.receiveShadow = true;
    skirtGroup.add(skirtMesh);

    const goldTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.058, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xf4cf72,
        metalness: 0.72,
        roughness: 0.26,
        emissive: 0x473008,
        emissiveIntensity: 0.35
      })
    );
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = 0.04;
    skirtGroup.add(goldTrim);
    this.scene.add(skirtGroup);

    // Colorful decorative floor presents tucked under the tree
    const baseGiftSpecs = [
      { x: -1.48, z: 1.28, w: 0.62, h: 0.48, d: 0.56, rot: 0.35, c: 0xc92a3e, r: 0xffe08a },
      { x: -0.72, z: 1.68, w: 0.46, h: 0.38, d: 0.46, rot: -0.4, c: 0x1e6e4f, r: 0xffdf80 },
      { x: 1.35, z: 1.32, w: 0.58, h: 0.52, d: 0.52, rot: -0.28, c: 0x234a8a, r: 0xffe086 },
      { x: 1.72, z: -0.62, w: 0.54, h: 0.44, d: 0.5, rot: 0.6, c: 0xc7446f, r: 0xffe9a6 },
      { x: -1.58, z: -0.95, w: 0.66, h: 0.52, d: 0.6, rot: 0.18, c: 0x1e7c7a, r: 0xffdf86 },
      { x: 0.28, z: -1.72, w: 0.52, h: 0.4, d: 0.5, rot: -0.5, c: 0xd49b2a, r: 0xfff5db },
      { x: -0.65, z: -1.52, w: 0.44, h: 0.36, d: 0.44, rot: 0.22, c: 0x6f53a6, r: 0xffe394 }
    ];
    baseGiftSpecs.forEach((s) => {
      const g = this._createMiniFloorBox(s.w, s.h, s.d, s.c, s.r);
      g.position.set(s.x, s.h / 2 + 0.08, s.z);
      g.rotation.y = s.rot;
      this.scene.add(g);
    });

    // Warm brass lantern on the snow
    this._buildBrassLantern(2.28, 0.02, 1.98);

    // Distant snowy pine silhouettes framing the clearing
    const distantPineMat = new THREE.MeshStandardMaterial({
      color: 0x0f252e,
      roughness: 0.95,
      metalness: 0
    });
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + (i % 2) * 0.12;
      const dist = 13.8 + (i % 3) * 2.8;
      const h = 4.2 + (i % 4) * 1.35;
      const tree = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(h * 0.28, h * 0.62, 7), distantPineMat);
      c1.position.y = h * 0.38;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(h * 0.21, h * 0.5, 7), distantPineMat);
      c2.position.y = h * 0.68;
      tree.add(c1, c2);
      tree.position.set(Math.cos(angle) * dist, -0.32, Math.sin(angle) * dist);
      this.scene.add(tree);
    }
  }

  _createMiniFloorBox(w, h, d, bodyHex, ribbonHex) {
    const group = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.45, metalness: 0.1 });
    const ribMat = new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.25, metalness: 0.65 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.045, h * 0.22, d + 0.045), boxMat);
    lid.position.y = h * 0.42;
    lid.castShadow = true;
    group.add(lid);

    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.03, 0.065), ribMat);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, h + 0.03, d + 0.06), ribMat);
    group.add(rib1, rib2);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.02, 8, 16), ribMat);
      loop.position.set(Math.cos(a) * 0.05, h * 0.56, Math.sin(a) * 0.05);
      loop.rotation.set(0.45, -a, 0.3);
      group.add(loop);
    }
    return group;
  }

  _buildBrassLantern(x, y, z) {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x3a2820, metalness: 0.72, roughness: 0.36 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 6), metal);
    base.position.y = 0.04;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 6), metal);
    cap.position.y = 0.66;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16), metal);
    ring.position.y = 0.8;

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.16, 0.48, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85 })
    );
    glass.position.y = 0.32;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6), metal);
      bar.position.set(Math.cos(a) * 0.19, 0.33, Math.sin(a) * 0.19);
      g.add(bar);
    }

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.warmGlowTex,
        color: 0xffc154,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.position.y = 0.35;
    halo.scale.set(2.1, 2.1, 1);
    this.lanternHalo = halo;

    g.add(base, cap, ring, glass, halo);
    g.position.set(x, y, z);
    this.scene.add(g);
  }

  _buildChristmasTree() {
    this.treeGroup = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.46, 1.45, 16),
      new THREE.MeshStandardMaterial({ color: 0x4c2d1d, roughness: 0.9 })
    );
    trunk.position.y = 0.72;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.treeGroup.add(trunk);

    // 8 lush sculpted pine tiers with rich spruce green + warm-lit snowy tips
    const pineMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: true
    });

    const deepPine = new THREE.Color('#0f3b28');
    const richSpruce = new THREE.Color('#1d6344');
    const frostTip = new THREE.Color('#c8e1e8');

    for (const tier of TREE_TIERS) {
      const { i, radius, height, centerY: baseY, lobes } = tier;
      const geo = new THREE.ConeGeometry(radius, height, lobes * 3, 5, false);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();

      for (let v = 0; v < pos.count; v++) {
        let vx = pos.getX(v);
        let vy = pos.getY(v);
        let vz = pos.getZ(v);
        const r = Math.hypot(vx, vz);
        const angle = Math.atan2(vz, vx);
        const normY = (vy + height / 2) / height;

        if (r > 0.02) {
          const scallop = 1 + 0.14 * Math.sin(angle * lobes + i * 1.1) * (1 - normY * 0.7);
          const droop = -0.14 * (1 - normY) * Math.max(0, Math.sin(angle * lobes + i * 1.1));
          vx *= scallop;
          vz *= scallop;
          vy += droop;
          pos.setXYZ(v, vx, vy, vz);
        }

        const outerFactor = THREE.MathUtils.clamp(r / Math.max(radius, 0.01), 0, 1);
        tmp.copy(deepPine).lerp(richSpruce, 0.35 + normY * 0.58);
        const snowAmount =
          THREE.MathUtils.smoothstep(outerFactor, 0.74, 1.08) * (0.4 + 0.25 * Math.sin(angle * lobes + i));
        tmp.lerp(frostTip, THREE.MathUtils.clamp(snowAmount, 0, 0.72));

        colors[v * 3] = tmp.r;
        colors[v * 3 + 1] = tmp.g;
        colors[v * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, pineMat);
      mesh.position.y = baseY;
      mesh.rotation.y = i * 0.52;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.treeGroup.add(mesh);
    }

    // Dual glowing golden light-garland ribbons wrapping continuously around the tree
    [0, Math.PI].forEach((phaseOffset, idx) => {
      const pts = [];
      const turns = idx === 0 ? 6.8 : 5.2;
      const segments = 200;
      for (let i = 0; i <= segments; i++) {
        const f = i / segments;
        const y = THREE.MathUtils.lerp(0.95, 6.22, f);
        const r = treeOuterRadiusAt(y) + 0.065;
        const a = f * Math.PI * 2 * turns + phaseOffset;
        const drape = Math.sin(f * Math.PI * 2 * turns * 2.0) * 0.045;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y + drape, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const garlandMat = new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xffe28a : 0xf5cc62,
        metalness: 0.75,
        roughness: 0.2,
        emissive: new THREE.Color(idx === 0 ? 0xffc647 : 0xffb336),
        emissiveIntensity: 0.2
      });
      this.garlandLightMaterials.push(garlandMat);

      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 145, idx === 0 ? 0.026 : 0.018, 6, false),
        garlandMat
      );
      this.treeGroup.add(tube);
    });

    // Glossy festive baubles tucked among the golden lights
    const baubleColors = [0xffd263, 0xd43548, 0xfff0d4, 0xe89348, 0x268262, 0x3b67ba];
    const baubleGeo = new THREE.SphereGeometry(0.11, 16, 16);
    const baubleMats = baubleColors.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          metalness: 0.72,
          roughness: 0.18
        })
    );
    for (let i = 0; i < 40; i++) {
      const f = (i + 0.5) / 40;
      const y = THREE.MathUtils.lerp(1.18, 5.9, f);
      const r = treeOuterRadiusAt(y) + 0.04;
      const a = i * 2.399963 + 1.1;
      const bauble = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
      bauble.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      bauble.scale.setScalar(0.76 + (i % 3) * 0.15);
      this.treeGroup.add(bauble);
    }

    this.scene.add(this.treeGroup);
  }

  _buildGoldenStringLights() {
    // 320 radiant warm golden fairy lights wrapping tightly around the tree
    // Combines bright physical bulb cores (InstancedMesh) + lush additive golden glow halos (Points shader)
    const spiralCount = 240;
    const scatterCount = 80;
    const total = spiralCount + scatterCount;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const phases = new Float32Array(total);
    const heights = new Float32Array(total);
    const sizes = new Float32Array(total);

    const palette = [
      new THREE.Color('#ffe58c'), // radiant warm gold
      new THREE.Color('#ffc44d'), // honey gold
      new THREE.Color('#fff5d6'), // bright warm ivory bulb core
      new THREE.Color('#ffb545')  // rich amber gold
    ];

    // Physical mini-bulb spheres for crisp close-up sparkle
    const bulbGeo = new THREE.SphereGeometry(0.042, 8, 8);
    this.bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4 });
    this.bulbInstances = new THREE.InstancedMesh(bulbGeo, this.bulbMat, total);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < total; i++) {
      let x, y, z, f;
      if (i < spiralCount) {
        // Two dense warm golden light strings spiraling around the tree
        const strand = i % 2;
        f = Math.floor(i / 2) / (spiralCount / 2 - 1);
        const turns = strand === 0 ? 6.8 : 5.2;
        const phaseOffset = strand === 0 ? 0 : Math.PI;
        y = THREE.MathUtils.lerp(0.95, 6.24, f);
        const r = treeOuterRadiusAt(y) + 0.1;
        const a = f * Math.PI * 2 * turns + phaseOffset;
        const drape = Math.sin(f * Math.PI * 2 * turns * 2.0) * 0.045;
        x = Math.cos(a) * r;
        y = y + drape;
        z = Math.sin(a) * r;
      } else {
        // Extra twinkling golden lights nestled along outer bough tips
        const idx = i - spiralCount;
        f = idx / (scatterCount - 1);
        y = THREE.MathUtils.lerp(1.05, 6.18, f);
        const r = treeOuterRadiusAt(y) + 0.09 + (Math.random() - 0.5) * 0.07;
        const a = idx * 2.399963 + 0.4;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(0.85 + Math.random() * 0.45);
      dummy.updateMatrix();
      this.bulbInstances.setMatrixAt(i, dummy.matrix);

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      phases[i] = Math.random() * Math.PI * 2;
      heights[i] = f;
      sizes[i] = 0.62 + Math.random() * 0.36;
    }

    this.bulbInstances.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(this.bulbInstances);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.fairyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uLightProgress: { value: 0.12 },
        uPulse: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTex: { value: this.glowTex }
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        attribute float aHeight;
        attribute float aSize;
        uniform float uTime;
        uniform float uLightProgress;
        uniform float uPulse;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float lit = smoothstep(aHeight - 0.15, aHeight + 0.02, uLightProgress);
          float breath = 0.76 + 0.24 * sin(uTime * 2.1 + aPhase);
          float shock = 1.0 + uPulse * 0.95 * sin((1.0 - aHeight) * 6.0);
          vAlpha = mix(0.18, breath * shock, lit);
          vColor = aColor * (1.18 + uPulse * 0.55);

          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (340.0 / -mvPosition.z) * uPixelRatio * (0.76 + 0.45 * vAlpha);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uTex, gl_PointCoord);
          gl_FragColor = vec4(vColor, tex.a * vAlpha);
        }
      `
    });

    this.fairyLights = new THREE.Points(geo, this.fairyMat);
    this.treeGroup.add(this.fairyLights);
  }

  _buildStarTopper() {
    const shape = new THREE.Shape();
    const outerR = 0.48;
    const innerR = 0.21;
    const points = 5;
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.042,
      bevelSegments: 2
    });
    starGeo.center();

    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xffea96,
      metalness: 0.72,
      roughness: 0.18,
      emissive: 0xffc642,
      emissiveIntensity: 0.55
    });

    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 6.76, 0);

    this.starMesh = new THREE.Mesh(starGeo, this.starMat);
    this.starMesh.userData = { type: 'star' };
    this.interactiveMeshes.push(this.starMesh);
    this.starGroup.add(this.starMesh);

    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.userData = { type: 'star' };
    this.interactiveMeshes.push(hitSphere);
    this.starGroup.add(hitSphere);

    this.starGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffe48c,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.starGlowSprite.scale.set(2.9, 2.9, 1);
    this.starGroup.add(this.starGlowSprite);

    this.treeGroup.add(this.starGroup);
  }

  _buildHangingGiftBoxes() {
    const count = this.gifts.length;
    if (!count) return;

    // Share geometries across all 14 hanging gift boxes to keep GPU memory & init ultra-light
    const w = 0.42;
    const h = 0.35;
    const d = 0.4;
    const lidH = 0.095;
    const lidW = w + 0.04;
    const lidD = d + 0.04;

    const sharedGeos = {
      hookStem: new THREE.CylinderGeometry(0.013, 0.015, 0.36, 6),
      cord: new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6),
      hit: new THREE.SphereGeometry(0.48, 8, 8),
      body: new THREE.BoxGeometry(w, h, d),
      bodyRibA: new THREE.BoxGeometry(w + 0.018, h + 0.005, 0.068),
      bodyRibB: new THREE.BoxGeometry(0.068, h + 0.005, d + 0.018),
      lid: new THREE.BoxGeometry(lidW, lidH, lidD),
      lidRibA: new THREE.BoxGeometry(lidW + 0.014, lidH + 0.014, 0.072),
      lidRibB: new THREE.BoxGeometry(0.072, lidH + 0.014, lidD + 0.014),
      bowLoop: new THREE.TorusGeometry(0.082, 0.022, 8, 14),
      knot: new THREE.SphereGeometry(0.044, 10, 10),
      tail: new THREE.BoxGeometry(0.042, 0.01, 0.14),
      eyelet: new THREE.TorusGeometry(0.032, 0.008, 6, 12)
    };
    const cordMat = new THREE.MeshStandardMaterial({
      color: 0xf8d57a,
      metalness: 0.78,
      roughness: 0.24
    });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    this.gifts.forEach((gift, idx) => {
      const f = count === 1 ? 0.5 : idx / (count - 1);
      // Evenly distributed around the entire tree from lower boughs to upper-mid boughs
      const y = THREE.MathUtils.lerp(1.78, 5.25, f);
      const r = treeOuterRadiusAt(y) + 0.3;
      const angle = idx * 2.399963 + 0.35; // golden angle avoids vertical overlap

      const anchor = new THREE.Vector3(Math.cos(angle) * r, y + 0.25, Math.sin(angle) * r);

      const pivot = new THREE.Group();
      pivot.position.copy(anchor);
      pivot.rotation.y = Math.atan2(anchor.x, anchor.z);

      // Golden branch hook stem + hanging silk cord
      const hookStem = new THREE.Mesh(sharedGeos.hookStem, cordMat);
      hookStem.rotation.x = Math.PI / 2;
      hookStem.position.set(0, 0, -0.18);
      pivot.add(hookStem);

      const cord = new THREE.Mesh(sharedGeos.cord, cordMat);
      cord.position.y = -0.14;
      pivot.add(cord);

      // Luxury colorful gift box model sharing pre-allocated geometries
      const { group: giftMeshGroup, lidGroup, innerGlow } = this._createLuxuryGiftBox(gift, sharedGeos, h, d, lidH);
      giftMeshGroup.position.y = -0.46;
      pivot.add(giftMeshGroup);

      // Generous invisible collider for effortless direct tapping on mobile & desktop
      const hitMesh = new THREE.Mesh(sharedGeos.hit, hitMat);
      hitMesh.position.y = -0.46;
      hitMesh.userData = { type: 'gift', giftId: gift.id };
      pivot.add(hitMesh);
      this.interactiveMeshes.push(hitMesh);

      giftMeshGroup.traverse((child) => {
        if (child.isMesh) {
          if (!this.isMobile) child.castShadow = true;
          child.userData = { type: 'gift', giftId: gift.id };
          this.interactiveMeshes.push(child);
        }
      });

      // Warm golden aura halo behind each box
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          color: 0xffe49e,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.position.y = -0.46;
      halo.scale.setScalar(1.08);
      pivot.add(halo);

      this.treeGroup.add(pivot);

      this.giftEntries.push({
        gift,
        pivot,
        giftMeshGroup,
        lidGroup,
        innerGlow,
        halo,
        swayPhase: Math.random() * Math.PI * 2,
        swayImpulse: 0,
        lidOpen: 0,
        lidTarget: 0
      });
    });
  }

  _createLuxuryGiftBox(gift, geos, h, d, lidH) {
    const group = new THREE.Group();
    const boxColor = new THREE.Color(gift.color || '#c92a3e');
    const ribColor = new THREE.Color(gift.ribbon || '#ffe08a');

    const primaryMat = new THREE.MeshStandardMaterial({
      color: boxColor,
      roughness: 0.36,
      metalness: 0.14,
      emissive: boxColor,
      emissiveIntensity: 0.14
    });

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: ribColor,
      roughness: 0.22,
      metalness: 0.72,
      emissive: ribColor,
      emissiveIntensity: 0.18
    });

    const body = new THREE.Mesh(geos.body, primaryMat);
    const bodyRibA = new THREE.Mesh(geos.bodyRibA, ribbonMat);
    const bodyRibB = new THREE.Mesh(geos.bodyRibB, ribbonMat);
    group.add(body, bodyRibA, bodyRibB);

    const innerGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.warmGlowTex,
        color: 0xffdf80,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    innerGlow.position.y = h * 0.42;
    innerGlow.scale.set(0.72, 0.72, 1);
    group.add(innerGlow);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, h * 0.45, -d * 0.48);

    const lidOffset = new THREE.Group();
    lidOffset.position.set(0, 0, d * 0.48);

    const lid = new THREE.Mesh(geos.lid, primaryMat);
    const lidRibA = new THREE.Mesh(geos.lidRibA, ribbonMat);
    const lidRibB = new THREE.Mesh(geos.lidRibB, ribbonMat);
    lidOffset.add(lid, lidRibA, lidRibB);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const loop = new THREE.Mesh(geos.bowLoop, ribbonMat);
      loop.position.set(Math.cos(a) * 0.06, lidH * 0.5 + 0.052, Math.sin(a) * 0.06);
      loop.rotation.set(0.42, -a, 0.28);
      lidOffset.add(loop);
    }

    const knot = new THREE.Mesh(geos.knot, ribbonMat);
    knot.position.y = lidH * 0.5 + 0.038;
    lidOffset.add(knot);

    [-1, 1].forEach((side) => {
      const tail = new THREE.Mesh(geos.tail, ribbonMat);
      tail.position.set(side * 0.055, lidH * 0.5 + 0.012, 0.11);
      tail.rotation.set(0.28, side * 0.35, 0);
      lidOffset.add(tail);
    });

    const eyelet = new THREE.Mesh(geos.eyelet, ribbonMat);
    eyelet.position.y = lidH * 0.5 + 0.105;
    lidOffset.add(eyelet);

    lidGroup.add(lidOffset);
    group.add(lidGroup);

    group.userData.primaryMat = primaryMat;
    return { group, lidGroup, innerGlow };
  }

  _buildSnowfall() {
    const count = this.isMobile ? 360 : 660;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = Math.random() * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
      speeds[i] = 0.55 + Math.random() * 0.95;
      drifts[i] = Math.random() * Math.PI * 2;
      sizes[i] = 0.16 + Math.random() * 0.28;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.snowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uWindX: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTex: { value: this.snowTex }
      },
      vertexShader: `
        attribute float aSpeed;
        attribute float aDrift;
        attribute float aSize;
        uniform float uTime;
        uniform float uWindX;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          p.y = mod(p.y - uTime * aSpeed, 16.0) - 0.5;
          p.x += sin(uTime * 0.65 + aDrift) * 0.65 + uWindX * 1.4;
          p.z += cos(uTime * 0.5 + aDrift) * 0.5;

          vAlpha = smoothstep(-0.5, 1.2, p.y) * (1.0 - smoothstep(13.5, 15.5, p.y)) * 0.78;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * (250.0 / -mv.z) * uPixelRatio;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uTex, gl_PointCoord);
          gl_FragColor = vec4(0.95, 0.97, 1.0, t.a * vAlpha);
        }
      `
    });

    this.snowPoints = new THREE.Points(geo, this.snowMat);
    this.scene.add(this.snowPoints);
  }

  _buildAmbientBokeh() {
    const count = 42;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.0 + Math.random() * 8.5;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.6 + Math.random() * 6.8;
      positions[i * 3 + 2] = Math.sin(a) * r;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.bokehMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uLit: { value: 0.12 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTex: { value: this.warmGlowTex }
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        uniform float uLit;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.45 + aPhase) * 0.35;
          vAlpha = (0.18 + 0.22 * sin(uTime * 1.15 + aPhase)) * uLit;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = 1.6 * (240.0 / -mv.z) * uPixelRatio;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uTex, gl_PointCoord);
          gl_FragColor = vec4(1.0, 0.82, 0.42, t.a * vAlpha);
        }
      `
    });
    this.scene.add(new THREE.Points(geo, this.bokehMat));
  }

  /* ==================== PUBLIC ACTIONS & EFFECTS ==================== */

  lightUpTree() {
    this.isLit = true;
    this.lightTarget = 1.22;
    this.interactionEnabled = true;
    this._updateResponsiveCamera(false);
  }

  setHearthEnabled(enabled) {
    this.hearthEnabled = enabled;
  }

  setInteractionEnabled(enabled) {
    this.interactionEnabled = enabled;
  }

  pickRandomGift() {
    if (!this.gifts.length) return null;
    const unopened = this.gifts.filter((g) => !this.openedIds.has(g.id));
    const pool = unopened.length > 0 ? unopened : this.gifts;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  openGiftVisual(giftId) {
    this.openedIds.add(giftId);
    const entry = this.giftEntries.find((e) => e.gift.id === giftId);
    const origin = new THREE.Vector3(0, 3.2, 0);
    if (entry) {
      entry.lidTarget = 1;
      entry.swayImpulse = 0.34;
      entry.giftMeshGroup.getWorldPosition(origin);
    }
    this._spawnBurst({
      origin,
      count: 155,
      colors: [0xffe794, 0xffc454, 0xfff9e6, 0xffb380],
      speed: 2.9,
      upward: 1.4,
      size: 0.56,
      life: 2.4
    });
  }

  focusGift(giftId, duration = 0.8) {
    const entry = this.giftEntries.find((e) => e.gift.id === giftId);
    if (!entry) return;

    this.focusedGiftId = giftId;
    this.controls.autoRotate = false;
    entry.swayImpulse = 0.28;

    const worldPos = new THREE.Vector3();
    entry.giftMeshGroup.getWorldPosition(worldPos);

    const radial = new THREE.Vector3(worldPos.x, 0, worldPos.z).normalize();
    const isMobile = window.innerWidth < 768;
    const dist = isMobile ? 4.0 : 3.35;
    const camDest = worldPos.clone().addScaledVector(radial, dist);
    camDest.y = Math.max(1.4, worldPos.y + 0.25);

    const targetDest = worldPos.clone();
    targetDest.y -= isMobile ? 0.1 : 0.04;

    this._animateCamera(camDest, targetDest, duration);
  }

  resetCamera(duration = 0.9) {
    this.focusedGiftId = null;
    this._animateCamera(this.defaultCamPos.clone(), this.defaultTarget.clone(), duration, () => {
      this.controls.autoRotate = true;
    });
  }

  triggerStarBurst() {
    this.starPulse = 1.0;
    this._spawnBurst({
      origin: new THREE.Vector3(0, 6.76, 0),
      count: 110,
      colors: [0xffea94, 0xffc84d, 0xffffff],
      speed: 3.2,
      upward: 0.72,
      size: 0.58,
      life: 2.2
    });
  }

  triggerHugOrbs() {
    const count = 60;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const meta = [];
    const palette = [new THREE.Color('#ff9ebb'), new THREE.Color('#ffd87a'), new THREE.Color('#ffc49c')];

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 4;
      const r = 2.6 + Math.random() * 1.1;
      const y = 0.3 + Math.random() * 1.5;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(a) * r;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      meta.push({
        angle: a,
        radius: r,
        y,
        vy: 1.1 + Math.random() * 1.2,
        va: 1.1 + Math.random() * 0.7
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.68,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.burstSystems.push({
      type: 'spiral',
      points,
      geo,
      mat,
      meta,
      age: 0,
      life: 3.4
    });
  }

  _spawnBurst({ origin, count, colors, speed, upward, size, life }) {
    const positions = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    const velocities = [];
    const palette = colors.map((c) => new THREE.Color(c));

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const v = (0.35 + Math.random() * 0.85) * speed;
      velocities.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * v,
          Math.cos(phi) * v * 0.65 + upward,
          Math.sin(phi) * Math.sin(theta) * v
        )
      );

      const c = palette[i % palette.length];
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

    const mat = new THREE.PointsMaterial({
      size,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.burstSystems.push({
      type: 'radial',
      points,
      geo,
      mat,
      velocities,
      age: 0,
      life
    });
  }

  _animateCamera(destPos, destTarget, duration = 1.0, onComplete = null) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      destPos,
      startTarget: this.controls.target.clone(),
      destTarget,
      elapsed: 0,
      duration,
      onComplete
    };
  }

  _updateResponsiveCamera(immediate = false) {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect < 0.78) {
      this.defaultCamPos.set(0, 4.1, 13.0);
      this.defaultTarget.set(0, 3.1, 0);
    } else if (aspect < 1.15) {
      this.defaultCamPos.set(0, 4.05, 11.4);
      this.defaultTarget.set(0, 3.2, 0);
    } else {
      this.defaultCamPos.set(0, 4.0, 10.2);
      this.defaultTarget.set(0, 3.3, 0);
    }

    if (immediate) {
      this.camera.position.copy(this.defaultCamPos).multiplyScalar(1.16);
      this.controls.target.copy(this.defaultTarget);
      this.controls.update();
    } else if (!this.focusedGiftId) {
      this._animateCamera(this.defaultCamPos.clone(), this.defaultTarget.clone(), 1.4);
    }
  }

  /* ==================== EVENTS & RAYCASTING ==================== */

  _bindEvents() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.isMobile = w < 768;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      const pr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
      this.renderer.setPixelRatio(pr);
      if (this.fairyMat) this.fairyMat.uniforms.uPixelRatio.value = pr;
      if (this.snowMat) this.snowMat.uniforms.uPixelRatio.value = pr;
      if (this.bokehMat) this.bokehMat.uniforms.uPixelRatio.value = pr;
      this._updateResponsiveCamera(false);
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.clock.getDelta();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.parallax.x = this.pointer.x;
      this.parallax.y = this.pointer.y;

      if (e.pointerType === 'mouse' && this.isLit && this.interactionEnabled) {
        this._checkHover();
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.camAnim = null;
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.isLit || !this.interactionEnabled) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 9) return;

      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
      if (hits.length > 0) {
        const { type, giftId } = hits[0].object.userData || {};
        if (type === 'star') {
          this.triggerStarBurst();
          if (this.callbacks.onStarClick) this.callbacks.onStarClick();
        } else if (type === 'gift' && giftId) {
          const entry = this.giftEntries.find((en) => en.gift.id === giftId);
          if (entry && this.callbacks.onGiftSelect) {
            this.callbacks.onGiftSelect(entry.gift);
          }
        }
      }
    });
  }

  _checkHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    if (hits.length > 0) {
      const { type, giftId } = hits[0].object.userData || {};
      this.canvas.style.cursor = 'pointer';
      if (type === 'gift' && giftId !== this.hoveredGiftId) {
        this.hoveredGiftId = giftId;
        const entry = this.giftEntries.find((e) => e.gift.id === giftId);
        if (entry) entry.swayImpulse = Math.max(entry.swayImpulse, 0.18);
        if (this.callbacks.onGiftHover) this.callbacks.onGiftHover(giftId);
      }
    } else {
      this.hoveredGiftId = null;
      this.canvas.style.cursor = 'grab';
    }
  }

  /* ==================== ANIMATION LOOP ==================== */

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (document.hidden) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // 1. Light-up progression
    this.lightProgress = THREE.MathUtils.lerp(this.lightProgress, this.lightTarget, dt * 1.15);
    if (this.starPulse > 0.001) {
      this.starPulse = Math.max(0, this.starPulse - dt * 0.65);
    }

    this.fairyMat.uniforms.uTime.value = this.elapsed;
    this.fairyMat.uniforms.uLightProgress.value = this.lightProgress;
    this.fairyMat.uniforms.uPulse.value = this.starPulse;

    this.snowMat.uniforms.uTime.value = this.elapsed;
    this.snowMat.uniforms.uWindX.value = THREE.MathUtils.lerp(
      this.snowMat.uniforms.uWindX.value,
      this.parallax.x * 0.65,
      dt * 2
    );

    this.bokehMat.uniforms.uTime.value = this.elapsed;
    this.bokehMat.uniforms.uLit.value = THREE.MathUtils.clamp(this.lightProgress, 0.12, 1.0);

    // 2. Radiant warm golden tree lighting (2 consolidated lights for bright glow + low GPU cost)
    const litFactor = THREE.MathUtils.clamp(this.lightProgress, 0, 1);
    const breathGlow = Math.sin(this.elapsed * 2.0) * 0.28;

    this.treeLights.forEach((light, idx) => {
      light.intensity =
        0.35 + litFactor * (4.6 + breathGlow + Math.sin(this.elapsed * 1.7 + idx) * 0.22 + this.starPulse * 2.4);
    });

    // Brighten golden garland & bulb cores when tree lights up
    this.garlandLightMaterials.forEach((m, idx) => {
      m.emissiveIntensity = 0.16 + litFactor * ((idx === 0 ? 1.1 : 0.85) + this.starPulse * 0.8);
    });
    if (this.bulbMat) {
      const bVal = 0.38 + litFactor * 0.62;
      this.bulbMat.color.setRGB(bVal, bVal * 0.93, bVal * 0.72);
    }

    // Cozy crackling hearth flicker
    const targetHearth = this.hearthEnabled ? 1 : 0;
    const flicker =
      0.86 + Math.sin(this.elapsed * 7.3) * 0.08 + Math.sin(this.elapsed * 13.7) * 0.06;
    this.hearthLight.intensity = THREE.MathUtils.lerp(
      this.hearthLight.intensity,
      targetHearth * 2.6 * flicker,
      dt * 4
    );
    this.skyMat.uniforms.uHearth.value = THREE.MathUtils.lerp(
      this.skyMat.uniforms.uHearth.value,
      targetHearth * 0.66,
      dt * 2.5
    );
    if (this.lanternHalo) {
      this.lanternHalo.material.opacity = (0.48 + 0.44 * targetHearth) * flicker;
    }

    // 3. Radiant star rotation & shimmer
    if (this.starMesh) {
      this.starMesh.rotation.y = Math.sin(this.elapsed * 0.7) * 0.35;
      this.starMat.emissiveIntensity = 0.45 + litFactor * (1.15 + this.starPulse * 1.5);
      const starScale = 2.4 + litFactor * 1.05 + Math.sin(this.elapsed * 2.5) * 0.22 + this.starPulse * 1.3;
      this.starGlowSprite.scale.set(starScale, starScale, 1);
      this.starGlowSprite.material.opacity = 0.3 + litFactor * 0.68;
    }

    // 4. Hanging colorful mystery gift boxes sway, hover glow, and playful lid-open animation
    this.giftEntries.forEach((entry) => {
      entry.swayImpulse *= Math.exp(-dt * 2.5);
      const isHovered = this.hoveredGiftId === entry.gift.id;
      const isFocused = this.focusedGiftId === entry.gift.id;
      const isOpened = this.openedIds.has(entry.gift.id);

      const breeze = Math.sin(this.elapsed * 1.35 + entry.swayPhase) * 0.055;
      const extra = Math.sin(this.elapsed * 5.6 + entry.swayPhase) * entry.swayImpulse;
      entry.pivot.rotation.z = breeze + extra;
      entry.pivot.rotation.x = Math.cos(this.elapsed * 1.05 + entry.swayPhase) * 0.032;

      const targetScale = isHovered || isFocused ? 1.18 : 1.0;
      const nextScale = THREE.MathUtils.lerp(entry.giftMeshGroup.scale.x, targetScale, dt * 8);
      entry.giftMeshGroup.scale.setScalar(nextScale);

      // Smooth lid pop when opened
      entry.lidOpen = THREE.MathUtils.lerp(entry.lidOpen, entry.lidTarget, dt * 6);
      entry.lidGroup.rotation.x = -entry.lidOpen * 0.48;
      entry.innerGlow.material.opacity = entry.lidOpen * (0.65 + 0.25 * Math.sin(this.elapsed * 3.5 + entry.swayPhase));

      const targetHaloOpacity =
        isHovered || isFocused
          ? 0.95
          : isOpened
          ? 0.56 + 0.16 * Math.sin(this.elapsed * 2.6 + entry.swayPhase)
          : 0.32 * litFactor;
      entry.halo.material.opacity = THREE.MathUtils.lerp(entry.halo.material.opacity, targetHaloOpacity, dt * 6);
    });

    // 5. Camera smooth animation
    if (this.camAnim) {
      this.camAnim.elapsed += dt;
      const t = Math.min(this.camAnim.elapsed / this.camAnim.duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.destPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.destTarget, ease);
      if (t >= 1) {
        const done = this.camAnim.onComplete;
        this.camAnim = null;
        if (done) done();
      }
    }

    this.controls.update();

    // 6. Dynamic 3D particle bursts
    this._updateBursts(dt);

    this.renderer.render(this.scene, this.camera);

    if (!this._readyFired) {
      this._renderedFrames++;
      if (this._renderedFrames >= 2) {
        this._readyFired = true;
        this.callbacks.onReady?.();
      }
    }
  }

  _updateBursts(dt) {
    for (let i = this.burstSystems.length - 1; i >= 0; i--) {
      const b = this.burstSystems[i];
      b.age += dt;
      const lifeRatio = b.age / b.life;
      if (lifeRatio >= 1) {
        this.scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        this.burstSystems.splice(i, 1);
        continue;
      }

      const posAttr = b.geo.attributes.position;
      if (b.type === 'radial') {
        for (let j = 0; j < b.velocities.length; j++) {
          const v = b.velocities[j];
          v.multiplyScalar(Math.pow(0.45, dt));
          v.y += 0.3 * dt;
          posAttr.setXYZ(
            j,
            posAttr.getX(j) + v.x * dt,
            posAttr.getY(j) + v.y * dt,
            posAttr.getZ(j) + v.z * dt
          );
        }
      } else if (b.type === 'spiral') {
        for (let j = 0; j < b.meta.length; j++) {
          const m = b.meta[j];
          m.angle += m.va * dt;
          m.y += m.vy * dt;
          const shrink = Math.max(0.4, 1 - m.y * 0.11);
          const r = m.radius * shrink;
          posAttr.setXYZ(j, Math.cos(m.angle) * r, m.y, Math.sin(m.angle) * r);
        }
      }
      posAttr.needsUpdate = true;
      b.mat.opacity = Math.sin(lifeRatio * Math.PI) * 0.95;
    }
  }
}
