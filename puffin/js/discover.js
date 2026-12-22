// Optional little stories and close looks. Everything stays on the same canvas.
import * as THREE from './three.js';
import { ellipse, blob, poly } from './shapes.js';
import { groundY, SURFACE, setSeaLevel, STOPS } from './ground.js';

export const ADVENTURES = [
  { key: 'echo', x: -10, target: -73, home: -10, colour: 0xe8be61, lines: ['ad-echo-start', 'ad-echo-find', 'ad-echo-home'] },
  { key: 'moss', x: 23, target: -36, home: 23, colour: 0xd4a3c5, lines: ['ad-moss-start', 'ad-moss-find', 'ad-moss-home'] },
  { key: 'picnic', x: 8, target: -3, home: 8, colour: 0xa3be68, lines: ['ad-picnic-start', 'ad-picnic-find', 'ad-picnic-home'] },
];
export function nextAdventure(step) { return (step + 1) % 3; }

export function installDiscover(ctx) {
  const { kit, island, stage, oona, baba, cast, sound } = ctx;
  let time = 0, tide = 0, target = 0, tideClock = 0, refresh = 0, paintedLevel = SURFACE;
  let close = null, quiet = 0, shrimpSeen = false, folded = 0, crabRun = 0;
  let mood = 'following', moodTime = 0, mimic = -1, lastMode = oona.s.mode, idle = 0, curious = false;
  const steps = ADVENTURES.map(() => 0);
  const mesh = (g, shape, colour, z = 0) => { const m = kit.mesh(shape, colour, { z }); g.add(m); return m; };
  const dot = (g, x, y, rx, ry, colour, z = 0) => mesh(g, ellipse(x, y, rx, ry), colour, z);
  const register = (g, name, x) => {
    g.userData.pick = name; g.userData.stop = x;
    island.byName[name] = g; island.things.push(g); island.stage.add(g);
    g.position.set(x, groundY(x) + 1.9, 1.1); return g;
  };
  const shell = (colour) => {
    const g = new THREE.Group();
    mesh(g, blob([[-0.4, 0], [-0.55, 0.35], [-0.3, 0.7], [0, 0.8], [0.3, 0.7], [0.55, 0.35], [0.4, 0]], 24), colour);
    for (let i = -2; i <= 2; i++) mesh(g, poly([[0, 0.05], [i * 0.18 - 0.025, 0.6], [i * 0.18 + 0.025, 0.6]]), 0xffefcf, 0.01);
    return g;
  };
  const markers = ADVENTURES.map((a) => register(shell(a.colour), `adventure-${a.key}`, a.x));
  const wheels = [38.5, 92].map((x, i) => register(shell(0x9bcac9), `tide-${i}`, x));
  const tidalPool = register(shell(0x80bcbc), 'tidal-pool', 44.5);
  tidalPool.visible = false;
  const tideBasin = new THREE.Group(); island.stage.add(tideBasin);
  tideBasin.position.set(44.5,groundY(44.5)+0.03,0.1);
  dot(tideBasin,0,0,0.7,0.12,0x8fc2bb);
  tideBasin.visible = false;
  const cave = register(new THREE.Group(), 'sea-cave', 43);
  cave.position.set(43, groundY(43) + 0.05, -0.1);
  dot(cave, 0, 0.75, 0.85, 0.9, 0x8c9994);
  dot(cave, 0, 0.6, 0.57, 0.65, 0x405b64, 0.02);
  const caveCue = shell(0xe8d1ad); caveCue.scale.setScalar(0.5);
  caveCue.position.set(0,1.8,1.2); cave.add(caveCue); cave.userData.glow = caveCue;
  cave.visible = false;

  // A close-up diorama beyond the island, with space for portrait screens.
  const detail = new THREE.Group(); detail.position.x = 200; detail.visible = false; stage.scene.add(detail);
  mesh(detail, poly([[-40,-40],[40,-40],[40,40],[-40,40]]), 0x819e9c, -3);
  dot(detail, 0, 0, 5.7, 3.7, 0xb6b5a0, -1.5);
  dot(detail, 0, 0.2, 5.1, 3.1, 0x629f9e, -1.3);
  dot(detail, 0, 0, 4.8, 2.8, 0x9ac6b8, -1.2);
  for (let i = 0; i < 25; i++) {
    const a = i * 2.399, r = 0.5 + (i % 7) * 0.63;
    dot(detail, Math.cos(a)*r, Math.sin(a)*r*0.53-0.5, 0.12+(i%3)*0.08, 0.1, i%2 ? 0xd4cba8 : 0x718e88, -0.8);
  }
  for (const x of [-3.7, 3.6]) for (let i = 0; i < 5; i++) {
    mesh(detail, blob([[x+i*0.13,-1.5],[x-0.3+i*0.1,-0.2],[x+i*0.13,0.8+i*0.12],[x+0.15+i*0.13,-0.1],[x+0.12+i*0.13,-1.5]], 22), i%2 ? 0x658a58 : 0x7ca76a, -0.5+i*0.01);
  }
  const caveWalls = new THREE.Group(); detail.add(caveWalls); caveWalls.visible = false;
  dot(caveWalls,0,0,5.2,3.2,0x657c7b,-0.7);
  dot(caveWalls,0,0,4.3,2.8,0x344f5a,-0.6);
  dot(caveWalls,0,-1.6,4.1,1,0xb9b195,-0.5);
  dot(caveWalls,0,1.05,1.5,1.3,0xa5d5d7,-0.4);
  dot(caveWalls,0,0.5,1.4,0.65,0x76a6ab,-0.3);
  const echoRing = mesh(caveWalls, new THREE.Shape(), 0xd6e3d4, 0.05);
  echoRing.geometry.dispose(); echoRing.geometry = new THREE.RingGeometry(0.8,0.84,48); echoRing.visible = false;
  let echoTime = 0;
  const creatures = [];
  const creature = (name, x, y) => { const g = new THREE.Group(); g.userData.pick = name; g.position.set(x,y,0); detail.add(g); creatures.push(g); return g; };
  const crab = creature('pool-crab', -2, -0.8);
  dot(crab,0,0,0.55,0.33,0xc88764);
  for (const side of [-1,1]) {
    for(let i=0;i<3;i++) mesh(crab,poly([[side*0.3,-0.03],[side*(0.85-i*0.07),-0.17-i*0.12],[side*0.4,-0.12]]),0xab7057,0.01);
    dot(crab,side*0.65,0.35,0.22,0.26,0xd99b72,0.02);
    dot(crab,side*0.22,0.34,0.08,0.13,0x343f44,0.03);
  }
  const anemone = creature('pool-anemone', 1.65, -0.75);
  dot(anemone,0,0,0.55,0.3,0xc86b75);
  const arms = new THREE.Group(); anemone.add(arms);
  for(let i=0;i<9;i++) {
    const a = -1.3+i*0.325;
    mesh(arms,blob([[-0.06,0],[Math.sin(a)*0.7-0.08,Math.cos(a)*0.95],[Math.sin(a)*0.7+0.08,Math.cos(a)*0.95],[0.08,0]],18),i%2 ? 0xe298a1 : 0xd97d91,0.01+i*0.005);
  }
  const shrimp = creature('pool-shrimp', 0.1, 0.6);
  shrimp.visible = false;
  dot(shrimp,0,0,0.38,0.14,0xe8c9a5);
  dot(shrimp,0.28,0.08,0.035,0.035,0x3c5054,0.02);
  mesh(shrimp,poly([[-0.3,0],[-0.55,0.2],[-0.55,-0.17]]),0xd6ae8c,0.01);
  for(let i=0;i<4;i++) mesh(shrimp,poly([[-0.2+i*0.12,0],[-0.3+i*0.12,-0.25],[-0.16+i*0.12,-0.07]]),0xc3987e,0.01);
  const caveShell = creature('cave-shell', 0, -0.8); caveShell.add(shell(0xf1d3b0));
  const pebble = dot(cast.baba.root, 0.32, 0.65, 0.13, 0.09, 0xe5c49c, 0.5); pebble.visible = false;

  const back = document.createElement('button');
  back.id = 'discovery-back'; back.textContent = '↩'; back.setAttribute('aria-label','Back to Oona and Baba');
  back.style.cssText = 'position:fixed;bottom:max(16px,env(safe-area-inset-bottom));left:16px;z-index:18;border:0;border-radius:50%;width:58px;height:58px;background:#fff4d9;color:#426768;font-size:36px;cursor:pointer';
  back.hidden = true; document.body.append(back);
  function leave() {
    if (!close) return;
    ctx.cancelPending();
    close = null; detail.visible = false; back.hidden = true; ctx.busy = false;
    ctx.snapCamera();
  }
  back.onclick = leave;
  function open(kind) {
    if (ctx.busy || ctx.where !== 'island') return;
    close = kind; quiet = 0; shrimpSeen = false; folded = 0; crabRun = 0;
    ctx.cancelPending(); oona.stop(); baba.stop(); ctx.busy = true;
    detail.visible = true; back.hidden = false; caveWalls.visible = kind === 'cave'; echoTime = 0;
    crab.visible = anemone.visible = kind === 'pool'; shrimp.visible = false; caveShell.visible = kind === 'cave';
    ctx.say(kind === 'pool' ? 'pool-welcome' : 'cave-welcome');
    if (kind === 'pool') ctx.award('pools');
    ctx.award(kind === 'pool' ? 'pool-look' : 'tide-cave');
    ctx.snapCamera();
  }
  function changeTide() {
    if (ctx.busy || ctx.where !== 'island') return;
    target = target > 0.5 ? 0 : 1; tideClock = 0;
    ctx.say(target ? 'tide-out' : 'tide-in'); sound.gurgle();
  }
  function adventure(i) {
    if (ctx.busy || ctx.where !== 'island') return;
    const a = ADVENTURES[i], step = steps[i];
    ctx.say(a.lines[step]); ctx.hop(cast.baba);
    if (step === 2) {
      ctx.award(`ad-${a.key}`); ctx.hop(cast[a.key === 'moss' ? 'mossy' : a.key === 'picnic' ? 'may' : 'baba']);
    }
    if (step === 1 && a.key === 'echo') ctx.friendAction('frog');
    if (step === 1 && a.key === 'moss') ctx.friendAction('mushroom-2');
    steps[i] = nextAdventure(step);
    const x = steps[i] === 1 ? a.target : a.home;
    markers[i].position.set(x,groundY(x)+1.9,1.1); markers[i].userData.stop = x;
  }
  addEventListener('keydown', (e) => {
    if (close && ['Escape','Backspace','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','d','w','s'].includes(e.key)) {
      if (e.key === 'Escape' || e.key === 'Backspace') leave();
      else if (e.key === 'Enter') tap(close === 'cave' ? 'cave-shell' : 'pool-crab');
      else if (e.key === 'ArrowLeft') tap('pool-crab');
      else if (e.key === 'ArrowRight') tap('pool-anemone');
      e.preventDefault(); e.stopImmediatePropagation();
    } else if (e.key.toLowerCase() === 't' && oona.s.x > 35) { changeTide(); e.preventDefault(); }
  }, true);
  function tap(name) {
    if (!close) return false;
    quiet = 0;
    if (name === 'pool-crab') { crabRun = 2; ctx.say('pool-crab'); sound.splash(); }
    if (name === 'pool-anemone') { folded = 4; ctx.say('pool-anemone'); }
    if (name === 'pool-shrimp' && shrimp.visible) ctx.say('pool-shrimp');
    if (name === 'cave-shell') { echoTime = 2; ctx.say('cave-echo'); sound.gurgle(); ctx.hop(cast.baba); }
    return true;
  }
  return {
    active: () => !!close,
    camera: () => close ? { x:200, y:0.25, z:13 } : null,
    pickables: () => creatures.filter(g => g.visible),
    holdsOona: () => !!close,
    holdsBaba: () => !!close,
    tap, leave, changeTide,
    act(name) {
      if (name.startsWith('tide-')) { changeTide(); return true; }
      if (name === 'sea-cave') { if(tide > 0.8) open('cave'); return true; }
      if (name === 'crab' || name === 'anemone' || name === 'tidal-pool') { open('pool'); return true; }
      const i = ADVENTURES.findIndex(a => name === `adventure-${a.key}`);
      if (i >= 0) { adventure(i); return true; }
      return false;
    },
    react(event) { if (['splash','wade','cannonball','boing','landed'].includes(event) && mimic < 0) mimic = 0.7; },
    update(t, dt) {
      time += dt;
      if (!close && !ctx.busy && ctx.where === 'island') {
        tideClock += dt;
        if(tideClock > 150) { target = 1-target; tideClock = 0; }
        tide += Math.sign(target-tide)*Math.min(Math.abs(target-tide),dt/8);
        setSeaLevel(-1.15 - 1.2*tide);
        if ((refresh += dt) > 0.2 && Math.abs(paintedLevel-SURFACE)>0.001) { refresh = 0; paintedLevel = SURFACE; island.refreshTide(); }
      }
      tideBasin.visible = tide > 0.8 && ctx.where === 'island';
      tidalPool.visible = tide > 0.8 && ctx.where === 'island';
      cave.visible = tide > 0.8 && ctx.where === 'island';
      for(const g of [...markers,...wheels]) g.scale.setScalar(0.7+0.05*Math.sin(time*2));
      if (close) {
        echoTime = Math.max(0,echoTime-dt); echoRing.visible = close === 'cave' && echoTime > 0; echoRing.scale.setScalar(1+(2-echoTime)*2);
        quiet += dt; folded = Math.max(0,folded-dt); crabRun = Math.max(0,crabRun-dt);
        arms.scale.y += ((folded > 0 ? 0.15 : 1)-arms.scale.y)*Math.min(1,dt*4);
        crab.position.x = -2+Math.sin((2-crabRun)*3)* (crabRun>0 ? 0.6 : 0);
        shrimp.visible = close === 'pool' && quiet > 4;
        shrimp.position.x = Math.sin(time*0.6)*0.8; shrimp.position.y = 0.5+Math.sin(time)*0.1;
        if(shrimp.visible && !shrimpSeen) { shrimpSeen = true; ctx.say('pool-quiet'); ctx.award('pool-patience'); }
        caveShell.scale.setScalar(1+0.08*Math.sin(time*2));
        return;
      }
      if(ctx.busy || ctx.where !== 'island' || ctx.otherHoldsBaba()) { mood = 'following'; moodTime = 0; pebble.visible = false; mimic = -1; return; }
      if(lastMode !== 'fly' && oona.s.mode === 'fly' && mimic < 0) mimic = 0.8;
      lastMode = oona.s.mode;
      if(mimic >= 0) {
        mimic -= dt;
        if(mimic < 0 && Math.abs(baba.s.x-oona.s.x)<5) {
          mood = baba.s.mode === 'swim' ? 'splashing' : 'copying'; moodTime = 1.8; ctx.hop(cast.baba);
          if(mood === 'splashing') ctx.splashUp(baba.s.x,baba.s.y,8);
        }
      }
      idle = Math.abs(oona.s.vx)<0.1 ? idle+dt : 0;
      if(idle>7 && oona.s.x>36 && oona.s.x<40 && !moodTime) { mood='pebble'; moodTime=4; idle=0; ctx.say('baba-pebble'); }
      if(!curious && oona.s.x>80 && oona.s.x<86) { curious=true; mood='curious'; moodTime=4; ctx.hop(cast.baba); ctx.say('baba-crab'); }
      if(moodTime>0) { moodTime=Math.max(0,moodTime-dt); if(!moodTime) mood='following'; }
      pebble.visible = mood==='pebble';
    },
    pose(c) {
      if(c!==cast.baba || mood==='following' || close) return null;
      return {mode:'stand',facing:mood==='curious' ? 1 : Math.sign(oona.s.x-baba.s.x)||1, breathe:0.04*Math.sin(time*6)};
    },
    state: () => ({ tide:tide<0.1?'high':tide>0.9?'low':'changing', level:SURFACE, target:target?'low':'high', caveAvailable:cave.visible, closeup:close, shrimpVisible:close === 'pool' && shrimp.visible, anemoneOpen:folded<=0, babaMood:mood, adventures:ADVENTURES.map((a,i)=>({key:a.key,step:steps[i],x:markers[i].userData.stop})) }),
  };
}
