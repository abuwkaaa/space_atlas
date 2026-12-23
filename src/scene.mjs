import * as THREE from '../vendor/three/three.module.js';
import { bodies, planets, sun, blackHole, orbitalPosition, displayPeriodSeconds } from './data.mjs';

const noiseGLSL = [
  'float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}',
  'float n3(vec3 p){vec3 i=floor(p), f=fract(p);f=f*f*(3.0-2.0*f);',
  'return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),',
  'mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
  'float fb(vec3 p){return .57*n3(p)+.28*n3(p*2.03+7.1)+.15*n3(p*4.09+13.4);}'
].join('\n');

const surfaces = {
  sun: [
    'float f=fb(p*13.0+vec3(uTime*.035,0.,0.));',
    'float g=fb(p*43.0-vec3(0.,uTime*.025,0.));',
    'vec3 c=mix(vec3(.70,.12,.008),vec3(1.0,.49,.045),smoothstep(.22,.65,f));',
    'c=mix(c,vec3(1.0,.88,.43),smoothstep(.48,.82,g)*.80); diffuseColor.rgb=c*1.35;'
  ],
  mercury: [
    'float f=fb(p*12.0); float g=fb(p*49.0);',
    'vec3 c=mix(vec3(.12,.115,.11),vec3(.48,.44,.39),f);',
    'c*=.68+.55*g; diffuseColor.rgb=c;'
  ],
  venus: [
    'float f=fb(p*vec3(5.,19.,5.)+vec3(0.,0.,uTime*.008));',
    'diffuseColor.rgb=mix(vec3(.40,.19,.055),vec3(.94,.72,.38),smoothstep(.15,.85,f));'
  ],
  earth: [
    'float f=fb(p*3.8)+.12*fb(p*16.0);',
    'vec3 ocean=mix(vec3(.006,.036,.13),vec3(.018,.22,.43),fb(p*8.));',
    'vec3 land=mix(vec3(.035,.16,.065),vec3(.46,.32,.13),fb(p*11.));',
    'vec3 c=mix(ocean,land,smoothstep(.61,.64,f));',
    'c=mix(c,vec3(.72,.85,.87),smoothstep(.78,.94,abs(p.y)+.10*fb(p*12.)));',
    'float cloud=fb(p*vec3(9.,16.,9.)+vec3(uTime*.006,0.,0.));',
    'c=mix(c,vec3(.83,.91,.96),smoothstep(.55,.78,cloud)*.82); diffuseColor.rgb=c;'
  ],
  mars: [
    'float f=fb(p*6.0); vec3 c=mix(vec3(.20,.045,.018),vec3(.69,.24,.075),f);',
    'c=mix(c,vec3(.75,.70,.60),smoothstep(.91,.99,abs(p.y)+.045*fb(p*18.))); diffuseColor.rgb=c;'
  ],
  jupiter: [
    'float f=fb(p*7.); float b=sin(p.y*48.+f*4.)*.5+.5;',
    'float a=sin(p.y*22.+f*2.)*.5+.5;',
    'vec3 c=mix(vec3(.29,.11,.045),vec3(.91,.71,.47),.52*b+.48*a);',
    'float spot=length(vec2((p.x-.79)*3.0,(p.y+.19)*9.0));',
    'c=mix(c,vec3(.67,.19,.065), (1.-smoothstep(.45,1.,spot))*smoothstep(.1,.6,p.z)); diffuseColor.rgb=c;'
  ],
  saturn: [
    'float f=fb(p*6.); float b=sin(p.y*51.+f*3.)*.5+.5;',
    'diffuseColor.rgb=mix(vec3(.44,.28,.12),vec3(.90,.72,.42),.35*b+.65*f);'
  ],
  uranus: [
    'float f=fb(p*vec3(4.,14.,4.));',
    'diffuseColor.rgb=mix(vec3(.13,.44,.47),vec3(.42,.78,.77),f*.65+.18);'
  ],
  neptune: [
    'float f=fb(p*6.); float b=sin(p.y*37.+f*4.)*.5+.5;',
    'vec3 c=mix(vec3(.018,.045,.27),vec3(.055,.20,.72),.68*f+.32*b);',
    'c=mix(c,vec3(.36,.54,.88),smoothstep(.70,.86,fb(p*vec3(9.,28.,9.)))*.92); diffuseColor.rgb=c;'
  ]
};

function surfaceMaterial(id, timeUniform) {
  const material = id === 'sun'
    ? new THREE.MeshBasicMaterial({ color: 0xffffff })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurface;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface=normalize(position);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurface;\nuniform float uTime;\n' + noiseGLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 p=normalize(vSurface);\n' + surfaces[id].join('\n'));
  };
  material.customProgramCacheKey = () => 'surface-' + id;
  return material;
}

function randomGenerator(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function glowTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addStars(scene) {
  const random = randomGenerator(1948);
  const count = 10500, positions = [], colors = [], sizes = [];
  const palette = [new THREE.Color('#a9cfff'), new THREE.Color('#d9e6ff'), new THREE.Color('#fff0cf'), new THREE.Color('#9eb8ff')];
  for (let i = 0; i < count; i++) {
    const theta = random() * Math.PI * 2;
    let y = random() * 2 - 1;
    if (i > 6200) y = Math.max(-0.99, Math.min(0.99, (random() + random() + random() - 1.5) * 0.19));
    const r = Math.sqrt(1 - y * y);
    positions.push(700 * r * Math.cos(theta), 700 * y, 700 * r * Math.sin(theta));
    const color = palette[Math.floor(random() * palette.length)];
    const brightness = (i > 6200 ? 0.15 : 0.27) + random() * (i > 6200 ? 0.25 : 0.55);
    colors.push(color.r * brightness, color.g * brightness, color.b * brightness);
    sizes.push(random() < 0.045 ? 2.7 + random() * 2 : 0.8 + random() * 1.3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { pixelRatio: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: [
      'attribute float aSize; uniform float pixelRatio; varying vec3 vColor;',
      'void main(){vColor=color;gl_PointSize=aSize*pixelRatio;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 vColor;',
      'void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.12,1.,d);',
      'gl_FragColor=vec4(vColor,a);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n'),
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(geometry, material);
  stars.frustumCulled = false;
  stars.renderOrder = -10;
  scene.add(stars);
  return stars;
}

function addSaturnRings(parent, radius) {
  const geometry = new THREE.RingGeometry(radius * 1.24, radius * 2.18, 160, 1);
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.91, side: THREE.DoubleSide, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 ringPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nringPosition=position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 ringPosition;')
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'float r=length(ringPosition)/' + radius.toFixed(3) + ';',
        'float bands=.5+.5*sin(r*182.); float fine=.5+.5*sin(r*391.);',
        'float gap=1.-.91*(1.-smoothstep(.018,.04,abs(r-1.79)));',
        'diffuseColor.rgb=mix(vec3(.27,.19,.105),vec3(.83,.71,.48),.55*bands+.25*fine+.20);',
        'diffuseColor.a*=gap*(.52+.42*bands);'
      ].join('\n'));
  };
  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = -Math.PI / 2;
  ring.userData.id = 'saturn';
  parent.add(ring);
  return ring;
}

function addBlackHole(scene, timeUniform) {
  const group = new THREE.Group();
  group.position.set(62, 0, -24);
  const shadow = new THREE.Mesh(new THREE.SphereGeometry(1.1, 64, 40), new THREE.MeshBasicMaterial({ color: 0x010106 }));
  shadow.userData.id = 'black-hole';
  group.add(shadow);
  const diskMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: timeUniform },
    vertexShader: [
      'varying vec2 vDisk;',
      'void main(){vDisk=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
    ].join('\n'),
    fragmentShader: [
      'varying vec2 vDisk; uniform float uTime;',
      noiseGLSL,
      'void main(){float r=length(vDisk);float a=atan(vDisk.y,vDisk.x);',
      'float t=a*3.+r*8.-uTime*.32;',
      'float f=fb(vec3(r*12.,sin(t)*2.,cos(t)*2.));',
      'float streak=.5+.5*sin(r*68.+f*8.);',
      'float hot=1.-smoothstep(1.24,4.4,r);',
      'vec3 col=mix(vec3(.53,.035,.005),vec3(1.,.58,.10),hot);',
      'col=mix(col,vec3(1.,.91,.59),pow(hot,4.));',
      'float edge=smoothstep(1.22,1.4,r)*(1.-smoothstep(3.75,4.45,r));',
      'float boost=.60+.40*(.5+.5*cos(a-.6));',
      'gl_FragColor=vec4(col*(.8+1.0*f+.45*streak)*boost,edge*(.48+.48*f));',
      '#include <tonemapping_fragment>',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n'),
    transparent: true, side: THREE.DoubleSide, depthWrite: false
  });
  const disk = new THREE.Mesh(new THREE.RingGeometry(1.22, 4.45, 192, 12), diskMaterial);
  disk.rotation.x = -Math.PI / 2;
  disk.userData.id = 'black-hole';
  group.add(disk);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture([[0, 'rgba(255,132,40,0)'], [.20, 'rgba(255,145,50,0)'], [.28, 'rgba(255,177,78,.55)'], [.36, 'rgba(255,100,30,.14)'], [.65, 'rgba(255,80,20,.035)'], [1, 'rgba(255,50,0,0)']]),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  halo.scale.set(10, 10, 1);
  group.add(halo);
  const photon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture([[0, 'rgba(255,190,90,0)'], [.67, 'rgba(255,190,90,0)'], [.73, 'rgba(255,218,147,.78)'], [.77, 'rgba(255,148,52,.25)'], [.90, 'rgba(255,90,20,0)'], [1, 'rgba(255,60,0,0)']]),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  photon.scale.set(3, 3, 1);
  group.add(photon);
  scene.add(group);
  return { group, shadow, pickables: [shadow, disk] };
}

export class Observatory {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(43, 1, 0.03, 1800);
    this.timeUniform = { value: 0 };
    this.positions = new Map();
    this.pickables = [];
    this.groups = new Map();
    this.orbitLines = new THREE.Group();
    this.scene.add(this.orbitLines);
    this.stars = addStars(this.scene);
    this.scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x352b35, 0.66));
    const light = new THREE.PointLight(0xffe2b0, 3.1, 0, 0);
    this.scene.add(light);
    this.makeBody(sun);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture([[0, 'rgba(255,255,215,.96)'], [.23, 'rgba(255,191,73,.75)'], [.42, 'rgba(255,124,24,.30)'], [.70, 'rgba(255,78,12,.075)'], [1, 'rgba(255,50,0,0)']]),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glow.scale.set(12.3, 12.3, 1);
    this.scene.add(glow);
    for (const planet of planets) {
      this.makeBody(planet);
      const points = [];
      for (let i = 0; i < 256; i++) {
        const pos = orbitalPosition(planet, i * Math.PI * 2 / 256);
        points.push(new THREE.Vector3(pos.x, pos.y, pos.z));
      }
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x7397bc, transparent: true, opacity: 0.31, depthWrite: false }));
      this.orbitLines.add(line);
    }
    const guide = [];
    for (let i = 0; i <= 360; i++) {
      const a = i * Math.PI * 2 / 360;
      guide.push(new THREE.Vector3(25.6 * Math.cos(a), 0, 25.6 * Math.sin(a)));
    }
    const guideLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(guide), new THREE.LineDashedMaterial({ color: 0x6f85a8, transparent: true, opacity: 0.27, dashSize: 0.12, gapSize: 0.32, depthWrite: false }));
    guideLine.computeLineDistances();
    this.orbitLines.add(guideLine);
    const hole = addBlackHole(this.scene, this.timeUniform);
    this.positions.set(blackHole.id, hole.group.position);
    this.pickables.push(...hole.pickables);
    this.positions.set(sun.id, new THREE.Vector3());
    this.raycaster = new THREE.Raycaster();
    this.target = new THREE.Vector3();
    this.desiredTarget = new THREE.Vector3();
    this.yaw = 0.12;
    this.pitch = 0.64;
    this.distance = 48;
    this.desiredDistance = 48;
    this.selected = 'overview';
    this.elapsed = 0;
    this.resize();
    this.distance = this.desiredDistance;
  }

  makeBody(body) {
    const group = new THREE.Group();
    const tilted = new THREE.Group();
    tilted.rotation.z = (body.tilt || 0) * Math.PI / 180;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(body.radius, 64, 40), surfaceMaterial(body.id, this.timeUniform));
    sphere.userData.id = body.id;
    tilted.add(sphere);
    if (body.id === 'saturn') this.pickables.push(addSaturnRings(tilted, body.radius));
    group.add(tilted);
    this.scene.add(group);
    this.groups.set(body.id, { group, sphere });
    this.positions.set(body.id, group.position);
    this.pickables.push(sphere);
  }

  fitDistance() {
    const freeWidth = this.width > 860 ? this.width - 265 : this.width;
    return Math.max(31, 25.6 / Math.tan(43 * Math.PI / 360) / Math.max(0.52, freeWidth / this.height));
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    const shiftX = this.width > 860 ? 128 : 0;
    const shiftY = this.width > 860 ? 0 : -this.height * 0.07;
    this.camera.projectionMatrix.elements[8] = -2 * shiftX / this.width;
    this.camera.projectionMatrix.elements[9] = 2 * shiftY / this.height;
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    if (this.selected === 'overview') this.desiredDistance = this.fitDistance();
  }

  focus(id) {
    this.selected = id;
    if (id === 'overview') {
      this.desiredDistance = this.fitDistance();
      this.yaw = 0.12;
      this.pitch = 0.64;
      this.orbitLines.visible = this.showOrbits !== false;
    } else {
      const body = bodies.find((item) => item.id === id);
      if (!body) return;
      this.desiredDistance = id === 'black-hole' ? 13 : body.radius * 6.3;
      if (id === 'black-hole') { this.yaw = 0.48; this.pitch = 0.30; }
    }
  }

  zoom(factor) {
    const body = bodies.find((item) => item.id === this.selected);
    const min = this.selected === 'black-hole' ? 3.4 : body ? body.radius * 2.5 : 8;
    this.desiredDistance = THREE.MathUtils.clamp(this.desiredDistance * factor, min, 180);
  }

  orbit(dx, dy) {
    this.yaw -= dx * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.006, -1.48, 1.48);
  }

  setOrbits(visible) { this.showOrbits = visible; this.orbitLines.visible = visible; }

  pick(clientX, clientY) {
    const point = new THREE.Vector2(clientX / this.width * 2 - 1, -(clientY / this.height) * 2 + 1);
    this.raycaster.setFromCamera(point, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    return hits.length ? hits[0].object.userData.id : null;
  }

  project(id) {
    const pos = this.positions.get(id);
    if (!pos) return null;
    const projected = pos.clone().project(this.camera);
    if (projected.z < -1 || projected.z > 1) return null;
    return { x: (projected.x * .5 + .5) * this.width, y: (-projected.y * .5 + .5) * this.height };
  }

  render(dt, playing, speed) {
    if (playing) this.elapsed += dt * speed;
    this.timeUniform.value = this.elapsed;
    for (const planet of planets) {
      const position = orbitalPosition(planet, planet.phase + this.elapsed * Math.PI * 2 / displayPeriodSeconds(planet));
      const entry = this.groups.get(planet.id);
      entry.group.position.set(position.x, position.y, position.z);
      entry.sphere.rotation.y = this.elapsed * (planet.id === 'venus' ? -0.06 : 0.18) + planet.phase;
    }
    this.groups.get('sun').sphere.rotation.y = this.elapsed * .035;
    const position = this.positions.get(this.selected);
    if (this.selected === 'overview' || !position) this.desiredTarget.set(0, 0, 0);
    else this.desiredTarget.copy(position);
    const smoothing = 1 - Math.exp(-Math.min(dt, .05) * 5);
    this.target.lerp(this.desiredTarget, smoothing);
    this.distance = Math.exp(THREE.MathUtils.lerp(Math.log(this.distance), Math.log(this.desiredDistance), smoothing));
    const cp = Math.cos(this.pitch);
    this.camera.position.copy(this.target).add(new THREE.Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp).multiplyScalar(this.distance));
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
    this.stars.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }
}
