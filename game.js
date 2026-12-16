// THE HAVELI OF BHANGARH — 3D Survival Horror Engine (Three.js + Web Audio)

let scene, camera, renderer;
let gameStarted = false;
let gameOver = false;
let dawnWon = false;

// Player State
const player = {
  pos: new THREE.Vector3(0, 1.7, 24),
  yaw: 0,
  pitch: 0,
  speed: 5.2,
  crouching: false,
  hiding: false,
  hasKey: false,
  gateUnlocked: false,
  poojaUnlocked: false,
  matches: 3,
  torchBattery: 100,
  torchDead: false,
  lightOn: true,
  hasDiya: false,
  diyaLit: false,
  samagri: {
    sindoor: false,
    diya: false,
    gangajal: false,
    scroll: false
  },
  ritualStep: 0,
  chakraTimer: 0
};

// Input State
const keys = {};
const mobileMove = { up: false, down: false, left: false, right: false };

// World Objects
const walls = [];
const interactables = [];
let gateDoorMesh, poojaDoorMesh, exitDoorLeft, exitDoorRight;
let chandrikaGroup, torchLight, diyaLight, ambientLight, dirLight;
let chakraRingMesh, placedDiyaMesh;

// Chandrika AI
const chandrika = {
  pos: new THREE.Vector3(0, 0, -14),
  state: 'PATROL',
  target: new THREE.Vector3(0, 0, -14),
  waypoints: [
    new THREE.Vector3(-10, 0, 8),
    new THREE.Vector3(10, 0, 8),
    new THREE.Vector3(-12, 0, -10),
    new THREE.Vector3(12, 0, -10),
    new THREE.Vector3(0, 0, -22)
  ],
  wpIndex: 0,
  ghungrooTimer: 0
};

// Procedural Web Audio Synthesizer
let audioCtx = null;
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playTone(freq, type, duration, vol = 0.15, slideFreq = null) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (slideFreq) {
    osc.frequency.exponentialRampToValueAtTime(slideFreq, audioCtx.currentTime + duration);
  }
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playGhungrooBell(intense = false) {
  const base = intense ? 2400 : 1850;
  playTone(base, 'sine', 0.14, intense ? 0.14 : 0.06, base * 1.25);
  setTimeout(() => playTone(base * 1.33, 'triangle', 0.12, intense ? 0.12 : 0.05), 55);
}

function playJumpscareAudio() {
  playTone(140, 'sawtooth', 0.9, 0.35, 42);
  playTone(620, 'square', 0.65, 0.25, 190);
}

// Subtitle Helper
let subTimeout;
function showSubtitle(text, duration = 4500) {
  const el = document.getElementById('subtitle-banner');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(subTimeout);
  subTimeout = setTimeout(() => el.classList.add('hidden'), duration);
}

// Initialize 3D Scene
function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040306);
  scene.fog = new THREE.FogExp2(0x060408, 0.052);

  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.copy(player.pos);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  ambientLight = new THREE.AmbientLight(0x161224, 0.42);
  scene.add(ambientLight);

  dirLight = new THREE.DirectionalLight(0x3a4a7a, 0.25);
  dirLight.position.set(15, 30, 10);
  scene.add(dirLight);

  torchLight = new THREE.SpotLight(0xfff1d6, 2.8, 26, Math.PI / 5.5, 0.45, 1.2);
  torchLight.position.copy(camera.position);
  scene.add(torchLight);
  scene.add(torchLight.target);

  diyaLight = new THREE.PointLight(0xff8c24, 0, 14, 1.6);
  scene.add(diyaLight);

  buildHaveliArchitecture();
  spawnItemsAndNPCs();
  buildChandrikaModel();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function addWall(x, y, z, w, h, d, color = 0x3b2d23) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  walls.push(new THREE.Box3().setFromObject(mesh));
  return mesh;
}

function buildHaveliArchitecture() {
  const floorGeo = new THREE.PlaneGeometry(70, 90);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.95 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  addWall(-18, 3, -4, 1, 6, 68, 0x2e231c);
  addWall(18, 3, -4, 1, 6, 68, 0x2e231c);
  addWall(0, 3, 29, 37, 6, 1, 0x2e231c);
  addWall(0, 3, -36, 37, 6, 1, 0x2a1d17);

  addWall(-10.5, 3, 16, 15, 6, 1, 0x38281e);
  addWall(10.5, 3, 16, 15, 6, 1, 0x38281e);
  gateDoorMesh = addWall(0, 2.5, 16, 6, 5, 0.5, 0x221814);

  addWall(-5.5, 0.6, 20, 1.4, 1.2, 1.4, 0x4d3c30);

  [[-7, 10], [7, 10], [-7, 1], [7, 1]].forEach(([px, pz]) => {
    addWall(px, 3, pz, 1.1, 6, 1.1, 0x4a382b);
  });

  addWall(-8, 3, 9, 1, 6, 8, 0x382a20);
  addWall(-8, 3, -2, 1, 6, 6, 0x382a20);
  addWall(8, 3, 9, 1, 6, 8, 0x382a20);
  addWall(8, 3, -2, 1, 6, 6, 0x382a20);

  addWall(-10.5, 3, -6, 15, 6, 1, 0x33241b);
  addWall(10.5, 3, -6, 15, 6, 1, 0x33241b);

  addWall(-6, 3, -14, 1, 6, 14, 0x302119);
  poojaDoorMesh = addWall(-12, 2.5, -7, 11, 5, 0.5, 0x4a1c16);

  exitDoorLeft = addWall(-2.2, 3, -34.5, 4.2, 6, 0.7, 0x4f2a18);
  exitDoorRight = addWall(2.2, 3, -34.5, 4.2, 6, 0.7, 0x4f2a18);

  const ringGeo = new THREE.RingGeometry(2.1, 2.45, 32);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff2200, side: THREE.DoubleSide });
  chakraRingMesh = new THREE.Mesh(ringGeo, ringMat);
  chakraRingMesh.rotation.x = -Math.PI / 2;
  chakraRingMesh.position.set(0, 0.03, -29);
  chakraRingMesh.visible = false;
  scene.add(chakraRingMesh);

  placedDiyaMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.15, 0.2, 16),
    new THREE.MeshBasicMaterial({ color: 0xffaa22 })
  );
  placedDiyaMesh.position.set(0, 0.12, -29);
  placedDiyaMesh.visible = false;
  scene.add(placedDiyaMesh);
}

function addInteractable(id, name, prompt, x, y, z, color, shape = 'box') {
  const geo = shape === 'sphere'
    ? new THREE.SphereGeometry(0.28, 16, 16)
    : new THREE.BoxGeometry(0.45, 0.45, 0.45);
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  interactables.push({ id, name, prompt, mesh, active: true });
  return mesh;
}

function spawnItemsAndNPCs() {
  addInteractable('kaka', 'Kaka Bhairav', '[E] Speak to Kaka Bhairav', 3.5, 1.1, 19, 0xd9a773, 'box');
  addInteractable('key', 'Purani Chabi', '[E] Pick up Purani Chabi (Old Key)', -5.5, 1.35, 20, 0xd4af37, 'sphere');

  interactables.push({
    id: 'main_gate',
    name: 'Main Iron Gate',
    prompt: '[E] Unlock Main Iron Gate',
    mesh: gateDoorMesh,
    active: true
  });

  addInteractable('diya', 'Peetal ka Diya', '[E] Collect Peetal ka Diya (Brass Lamp)', -14, 1.0, 4, 0xffaa22, 'sphere');
  addInteractable('sindoor', 'Lal Sindoor', '[E] Collect Lal Sindoor Dani', 14, 1.0, 2, 0xe61919, 'sphere');
  addInteractable('diary', 'Pandit Diary', '[E] Read & Take Pandit Raghunath Diary', 14, 1.0, 6, 0x9c5a2b, 'box');
  addInteractable('matches', 'Machis', '[E] Pick up Matchbox (+4 Sticks)', 12, 1.0, 0, 0xf2c94c, 'box');
  addInteractable('mirror', 'Toota Aaina', '[E] Inspect Shattered Mirror', 16.5, 1.6, -12, 0x88bbee, 'box');
  addInteractable('ghungroo', 'Rusted Ghungroo', '[E] Inspect Rusted Ghungroo Anklets', 5, 0.3, -15, 0xc9933b, 'sphere');

  interactables.push({
    id: 'pooja_door',
    name: 'Cursed Pooja Room Door',
    prompt: '[E] Unlock Cursed Pooja Room',
    mesh: poojaDoorMesh,
    active: true
  });

  addInteractable('gangajal', 'Gangajal Kalash', '[E] Collect Sacred Gangajal Kalash', -13, 1.1, -13, 0xd96b27, 'sphere');
  addInteractable('scroll', 'Prachin Bhojpatra', '[E] Collect Prachin Bhojpatra Scroll', -13, 1.1, -17, 0xf2d694, 'box');
  addInteractable('hide_trunk', 'Loha ka Sandook', '[E] Hide inside Old Trunk', -11, 0.8, 12, 0x2b4f4a, 'box');
  addInteractable('ritual_spot', 'Main Hall Threshold', '[E] Perform Banishing Ritual at Threshold', 0, 0.4, -29, 0xff4500, 'sphere');
}

function buildChandrikaModel() {
  chandrikaGroup = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.85, 16),
    new THREE.MeshStandardMaterial({ color: 0x6e0d0d, roughness: 0.8 })
  );
  body.position.y = 0.95;
  chandrikaGroup.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c9 })
  );
  head.position.y = 2.0;
  chandrikaGroup.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat);
  leftEye.position.set(-0.08, 2.03, 0.21);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat);
  rightEye.position.set(0.08, 2.03, 0.21);
  chandrikaGroup.add(leftEye, rightEye);

  const ghostGlow = new THREE.PointLight(0xff1111, 1.4, 8);
  ghostGlow.position.y = 1.6;
  chandrikaGroup.add(ghostGlow);

  chandrikaGroup.position.copy(chandrika.pos);
  scene.add(chandrikaGroup);
}

function handleInteract() {
  if (!gameStarted || gameOver || dawnWon) return;

  if (player.hiding) {
    player.hiding = false;
    showSubtitle('You stepped out of the hiding trunk.');
    return;
  }

  let closest = null;
  let minDist = 3.4;

  for (const item of interactables) {
    if (!item.active) continue;
    const d = player.pos.distanceTo(item.mesh.position);
    if (d < minDist) {
      minDist = d;
      closest = item;
    }
  }

  if (!closest) return;

  switch (closest.id) {
    case 'kaka':
      player.matches += 2;
      updateHUD();
      showSubtitle('Kaka Bhairav: "Ruk jao babu! Aaj Amavas hai... Chandrika jaag chuki hai! Yeh machis rakh lo!"', 5500);
      playTone(320, 'triangle', 0.25, 0.12);
      break;

    case 'key':
      player.hasKey = true;
      closest.active = false;
      closest.mesh.visible = false;
      updateHUD();
      showSubtitle('Aarav: "Toote hue Tulsi ke gamle ke paas yeh Purani Chabi... isse darwaza khulega."');
      playTone(880, 'sine', 0.2, 0.15, 1200);
      break;

    case 'main_gate':
      if (!player.hasKey) {
        showSubtitle('Main Iron Gate is locked! Search near the broken Tulsi pedestal on the left.');
      } else if (!player.gateUnlocked) {
        player.gateUnlocked = true;
        closest.active = false;
        gateDoorMesh.position.x = -5.2;
        walls.length = 0;
        showSubtitle('Gate unlocked! Beware—Chandrika is roaming inside the Haveli...');
        playTone(150, 'sawtooth', 0.5, 0.2, 90);
      }
      break;

    case 'diya':
      player.hasDiya = true;
      player.samagri.diya = true;
      closest.active = false;
      closest.mesh.visible = false;
      relightDiya();
      updateHUD();
      showSubtitle('Collected Peetal ka Diya (Brass Lamp)! Press [R] if wind blows out the flame.');
      break;

    case 'sindoor':
      player.samagri.sindoor = true;
      closest.active = false;
      closest.mesh.visible = false;
      updateHUD();
      showSubtitle('Collected Lal Sindoor! Essential for drawing the Suraksha Chakra.');
      break;

    case 'diary':
      closest.active = false;
      closest.mesh.visible = false;
      document.getElementById('diary-modal').classList.remove('hidden');
      document.exitPointerLock?.();
      break;

    case 'matches':
      player.matches += 4;
      closest.active = false;
      closest.mesh.visible = false;
      updateHUD();
      showSubtitle('Found 4 extra matchsticks!');
      break;

    case 'mirror':
      triggerJumpscare('Aarav: "Woh aaine mein mere peeche khadi thi! Bhagwan ke liye, jaldi samagri dhoondho!"');
      chandrika.state = 'CHASE';
      break;

    case 'ghungroo':
      closest.active = false;
      closest.mesh.visible = false;
      playGhungrooBell(true);
      chandrika.state = 'CHASE';
      showSubtitle('Chandrika: "Thakur ke vanshaj... aaj is Haveli se koi zinda nahi jayega!"');
      break;

    case 'pooja_door':
      if (!player.hasKey) {
        showSubtitle('Cursed Pooja Room is locked! You need the Purani Chabi.');
      } else {
        player.poojaUnlocked = true;
        closest.active = false;
        poojaDoorMesh.visible = false;
        showSubtitle('Unlocked the Cursed Pooja Room! Collect Gangajal and Bhojpatra.');
      }
      break;

    case 'gangajal':
      player.samagri.gangajal = true;
      closest.active = false;
      closest.mesh.visible = false;
      updateHUD();
      showSubtitle('Collected Gangajal Kalash!');
      break;

    case 'scroll':
      player.samagri.scroll = true;
      closest.active = false;
      closest.mesh.visible = false;
      updateHUD();
      showSubtitle('Collected Prachin Bhojpatra! Head to the Main Hall Threshold (North) for the final ritual!');
      break;

    case 'hide_trunk':
      player.hiding = true;
      chandrika.state = 'PATROL';
      showSubtitle('Hiding inside Loha ka Sandook... Chandrika cannot see you here. Press [E] to exit.');
      break;

    case 'ritual_spot':
      executeRitualStep();
      break;
  }
}

function executeRitualStep() {
  const s = player.samagri;
  if (!s.sindoor || !s.diya || !s.gangajal || !s.scroll) {
    showSubtitle('You need all 4 Sacred Puja Samagri (Sindoor, Diya, Gangajal, Bhojpatra) first!');
    return;
  }

  if (player.ritualStep === 0) {
    player.ritualStep = 1;
    chakraRingMesh.visible = true;
    player.chakraTimer = 15;
    document.getElementById('chakra-badge').classList.remove('hidden');
    playTone(440, 'sine', 0.4, 0.2, 660);
    showSubtitle('Step 1/4: Suraksha Chakra drawn with Lal Sindoor! (15s protection). Press [E] to place Diya.');
  } else if (player.ritualStep === 1) {
    if (!player.diyaLit) {
      showSubtitle('Light the Peetal ka Diya with a matchstick [R] before placing it!');
      return;
    }
    player.ritualStep = 2;
    placedDiyaMesh.visible = true;
    playTone(528, 'sine', 0.4, 0.2, 780);
    showSubtitle('Step 2/4: Sacred Diya placed in the Chakra! Press [E] to sprinkle Gangajal.');
  } else if (player.ritualStep === 2) {
    player.ritualStep = 3;
    playTone(620, 'triangle', 0.5, 0.22, 920);
    showSubtitle('Step 3/4: Threshold purified with Gangajal! Press [E] to chant the Bhojpatra Mantra!');
  } else if (player.ritualStep === 3) {
    player.ritualStep = 4;
    winDawnEnding();
  }
}

function winDawnEnding() {
  dawnWon = true;
  chandrikaGroup.visible = false;
  document.getElementById('chakra-badge').classList.add('hidden');
  showSubtitle('ॐ ह्रीं क्लीं अघोर-बाधा-विनाशाय... Chandrika: "Dhanyawaad... mujhe mukti mil gayi..." — Subah ho gayi!', 8000);

  scene.background = new THREE.Color(0xd99b52);
  scene.fog = new THREE.FogExp2(0xd99b52, 0.012);
  ambientLight.color.setHex(0xffe4b5);
  ambientLight.intensity = 1.6;
  exitDoorLeft.position.x = -5.5;
  exitDoorRight.position.x = 5.5;

  playTone(523.25, 'sine', 1.2, 0.25);
  setTimeout(() => playTone(659.25, 'sine', 1.2, 0.25), 250);
  setTimeout(() => playTone(783.99, 'sine', 1.6, 0.25), 500);

  setTimeout(() => {
    document.getElementById('end-title').textContent = 'CURSE BROKEN • DAWN HAS ARRIVED';
    document.getElementById('end-desc').textContent =
      'Aarav completed the 4-step ritual, liberated Chandrika's soul, and escaped The Haveli of Bhangarh at sunrise.';
    document.getElementById('end-screen').classList.remove('hidden');
    document.exitPointerLock?.();
  }, 4500);
}

function triggerJumpscare(msg) {
  const flash = document.getElementById('jumpscare-flash');
  flash.classList.remove('hidden');
  playJumpscareAudio();
  showSubtitle(msg, 4500);
  setTimeout(() => flash.classList.add('hidden'), 260);
}

function relightDiya() {
  if (!player.hasDiya) {
    showSubtitle('You have not found the Peetal ka Diya yet!');
    return;
  }
  if (player.diyaLit) return;
  if (player.matches > 0) {
    player.matches--;
    player.diyaLit = true;
    player.lightOn = true;
    playTone(950, 'sawtooth', 0.15, 0.15, 400);
    updateHUD();
    showSubtitle('Lit the Peetal ka Diya!');
  } else {
    showSubtitle('No matchsticks left!');
  }
}

function updateHUD() {
  document.getElementById('match-count').textContent = player.matches;
  document.getElementById('key-status').textContent = player.hasKey ? 'YES (Purani Chabi)' : 'NO';
  document.getElementById('slot-sindoor').classList.toggle('collected', player.samagri.sindoor);
  document.getElementById('slot-diya').classList.toggle('collected', player.samagri.diya);
  document.getElementById('slot-gangajal').classList.toggle('collected', player.samagri.gangajal);
  document.getElementById('slot-scroll').classList.toggle('collected', player.samagri.scroll);

  const modeEl = document.getElementById('light-mode-text');
  const fillEl = document.getElementById('light-meter-fill');
  if (!player.torchDead) {
    modeEl.textContent = 'VINTAGE TORCH';
    fillEl.style.width = `${Math.max(0, player.torchBattery)}%`;
  } else {
    modeEl.textContent = player.diyaLit ? 'PEETAL KA DIYA (LIT)' : 'PEETAL KA DIYA (OUT)';
    fillEl.style.width = player.diyaLit ? '100%' : '0%';
  }

  const roomEl = document.getElementById('room-name');
  if (player.pos.z > 16) roomEl.textContent = 'MAIN GATE (प्रवेश द्वार)';
  else if (player.pos.z > -6) roomEl.textContent = 'INNER COURTYARD & ROOMS';
  else if (player.pos.z > -22) roomEl.textContent = 'DARK CORRIDOR & POOJA ROOM';
  else roomEl.textContent = 'MAIN HALL THRESHOLD (मुख्यालय)';
}

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!gameStarted || gameOver || dawnWon) {
    renderer.render(scene, camera);
    return;
  }

  if (!player.hiding) {
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const moveDir = new THREE.Vector3();

    if (keys['KeyW'] || keys['ArrowUp'] || mobileMove.up) moveDir.add(forward);
    if (keys['KeyS'] || keys['ArrowDown'] || mobileMove.down) moveDir.sub(forward);
    if (keys['KeyA'] || keys['ArrowLeft'] || mobileMove.left) moveDir.sub(right);
    if (keys['KeyD'] || keys['ArrowRight'] || mobileMove.right) moveDir.add(right);

    const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && !player.crouching;
    const speed = player.crouching ? 2.5 : (sprinting ? 8.0 : player.speed);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize().multiplyScalar(speed * dt);
      const nextPos = player.pos.clone().add(moveDir);

      nextPos.x = THREE.MathUtils.clamp(nextPos.x, -16.5, 16.5);
      nextPos.z = THREE.MathUtils.clamp(nextPos.z, -33.0, 27.5);
      if (!player.gateUnlocked && nextPos.z < 17.0) nextPos.z = 17.0;
      if (!player.poojaUnlocked && nextPos.x < -6.8 && nextPos.z < -6.2 && nextPos.z > -20) {
        nextPos.z = -6.2;
      }

      player.pos.copy(nextPos);

      if (sprinting && player.pos.distanceTo(chandrika.pos) < 15) {
        chandrika.state = 'CHASE';
      }
    }
  }

  const targetEyeY = player.hiding ? 0.9 : (player.crouching ? 1.05 : 1.7);
  player.pos.y = THREE.MathUtils.lerp(player.pos.y, targetEyeY, dt * 10);

  camera.position.copy(player.pos);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  if (!player.torchDead && player.pos.z < -6.5) {
    player.torchDead = true;
    torchLight.intensity = 0;
    showSubtitle('Aarav: "Nahi! Torch ki battery khatam ho gayi! Bas Peetal ka Diya hi sahara hai!"', 5000);
    if (player.hasDiya) relightDiya();
  }

  if (!player.torchDead) {
    if (player.lightOn && player.torchBattery > 0) {
      player.torchBattery -= 1.3 * dt;
      torchLight.intensity = player.torchBattery < 20 ? (1.2 + Math.random() * 1.6) : 2.8;
      if (player.torchBattery <= 0) {
        player.torchDead = true;
        torchLight.intensity = 0;
      }
    } else {
      torchLight.intensity = 0;
    }
    torchLight.position.copy(camera.position);
    const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
    torchLight.target.position.copy(camera.position).add(lookDir);
  }

  if (player.hasDiya && player.diyaLit) {
    diyaLight.position.copy(player.pos);
    diyaLight.intensity = 2.4 + Math.sin(now * 0.02) * 0.35;
  } else {
    diyaLight.intensity = 0;
  }

  if (player.chakraTimer > 0) {
    player.chakraTimer -= dt;
    if (player.chakraTimer <= 0) {
      document.getElementById('chakra-badge').classList.add('hidden');
    }
  }

  updateChandrikaAI(dt);

  let hoveredPrompt = null;
  for (const item of interactables) {
    if (!item.active) continue;
    if (player.pos.distanceTo(item.mesh.position) < 3.4) {
      hoveredPrompt = item.prompt;
      break;
    }
  }
  const promptEl = document.getElementById('interact-prompt');
  if (hoveredPrompt) {
    promptEl.textContent = hoveredPrompt;
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }

  updateHUD();
  renderer.render(scene, camera);
}

function updateChandrikaAI(dt) {
  if (!player.gateUnlocked) return;

  const distToPlayer = chandrika.pos.distanceTo(player.pos);
  const dangerEl = document.getElementById('danger-status');

  chandrika.ghungrooTimer -= dt * (chandrika.state === 'CHASE' ? 2.4 : 1.0);
  if (chandrika.ghungrooTimer <= 0 && distToPlayer < 22) {
    playGhungrooBell(chandrika.state === 'CHASE');
    chandrika.ghungrooTimer = 0.95;
  }

  if (distToPlayer < 9) {
    dangerEl.textContent = 'Ghungroo Proximity: DANGER! VERY CLOSE!';
    dangerEl.style.color = '#ff4d4d';
  } else if (distToPlayer < 18) {
    dangerEl.textContent = 'Ghungroo Proximity: Faint bells nearby...';
    dangerEl.style.color = '#f2a950';
  } else {
    dangerEl.textContent = 'Ghungroo Proximity: Distant';
    dangerEl.style.color = '#d4c7b4';
  }

  if (!player.hiding && distToPlayer < 11) {
    chandrika.state = 'CHASE';
  }

  let targetPos = chandrika.waypoints[chandrika.wpIndex];
  let moveSpeed = 2.3;

  if (chandrika.state === 'CHASE') {
    if (player.hiding) {
      chandrika.state = 'PATROL';
    } else {
      targetPos = player.pos;
      moveSpeed = 4.35;
    }
  }

  const toTarget = new THREE.Vector3().subVectors(targetPos, chandrika.pos);
  toTarget.y = 0;

  if (toTarget.length() < 1.1 && chandrika.state === 'PATROL') {
    chandrika.wpIndex = (chandrika.wpIndex + 1) % chandrika.waypoints.length;
  } else if (toTarget.length() > 0.1) {
    toTarget.normalize();
    const nextGhostPos = chandrika.pos.clone().addScaledVector(toTarget, moveSpeed * dt);

    if (player.chakraTimer > 0 && nextGhostPos.distanceTo(chakraRingMesh.position) < 2.8) {
      // Repelled at edge of chakra
    } else {
      chandrika.pos.copy(nextGhostPos);
    }
    chandrikaGroup.position.copy(chandrika.pos);
    chandrikaGroup.lookAt(targetPos.x, 0, targetPos.z);
  }

  if (!player.hiding && player.chakraTimer <= 0 && distToPlayer < 1.35) {
    gameOver = true;
    playJumpscareAudio();
    document.getElementById('end-title').textContent = 'CHANDRIKA CAUGHT YOU';
    document.getElementById('end-desc').textContent =
      'Amavas ki raat adhoori reh gayi... Hide in trunks or draw the Sindoor Suraksha Chakra!';
    document.getElementById('end-screen').classList.remove('hidden');
    document.exitPointerLock?.();
  }
}

document.getElementById('start-btn').addEventListener('click', () => {
  initAudio();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  gameStarted = true;
  showSubtitle('Dadi Savitri: "Aarav beta, Amavas ki raat ko is Haveli ki dehleez kabhi paar mat karna..."', 5500);
  renderer.domElement.requestPointerLock?.();
});

document.getElementById('retry-btn').addEventListener('click', () => location.reload());
document.getElementById('diary-btn').addEventListener('click', () => {
  document.getElementById('diary-modal').classList.remove('hidden');
  document.exitPointerLock?.();
});
document.getElementById('close-diary-btn').addEventListener('click', () => {
  document.getElementById('diary-modal').classList.add('hidden');
  renderer.domElement.requestPointerLock?.();
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyE') handleInteract();
  if (e.code === 'KeyF') {
    player.lightOn = !player.lightOn;
    playTone(600, 'square', 0.06, 0.1);
  }
  if (e.code === 'KeyR') relightDiya();
  if (e.code === 'KeyC') player.crouching = !player.crouching;
  if (e.code === 'KeyJ') {
    document.getElementById('diary-modal').classList.toggle('hidden');
  }
  if (e.code === 'Escape') {
    document.getElementById('diary-modal').classList.add('hidden');
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === renderer.domElement) {
    player.yaw -= e.movementX * 0.0022;
    player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.2, 1.2);
  }
});

let lastTouchX = null, lastTouchY = null;
window.addEventListener('touchstart', (e) => {
  if (e.target.tagName === 'BUTTON') return;
  const t = e.touches[0];
  lastTouchX = t.clientX;
  lastTouchY = t.clientY;
});
window.addEventListener('touchmove', (e) => {
  if (e.target.tagName === 'BUTTON' || lastTouchX === null) return;
  const t = e.touches[0];
  player.yaw -= (t.clientX - lastTouchX) * 0.005;
  player.pitch = THREE.MathUtils.clamp(player.pitch - (t.clientY - lastTouchY) * 0.005, -1.2, 1.2);
  lastTouchX = t.clientX;
  lastTouchY = t.clientY;
});

document.querySelectorAll('#move-pad button').forEach((btn) => {
  const dir = btn.dataset.dir;
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); mobileMove[dir] = true; });
  btn.addEventListener('touchend', (e) => { e.preventDefault(); mobileMove[dir] = false; });
});
document.getElementById('mob-interact').addEventListener('click', handleInteract);
document.getElementById('mob-light').addEventListener('click', () => { player.lightOn = !player.lightOn; });
document.getElementById('mob-match').addEventListener('click', relightDiya);
document.getElementById('mob-crouch').addEventListener('click', () => { player.crouching = !player.crouching; });

initScene();
animate(performance.now());
