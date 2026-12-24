const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const scoreEls = [null, document.getElementById("score1"), document.getElementById("score2")];
const countdownEl = document.getElementById("countdown");
const gameOverEl = document.getElementById("gameOver");
const resultEl = document.getElementById("result");

const W = 960, H = 540;
canvas.width = W; canvas.height = H;

let players, obstacles, distance, speed, running, lastTime, spawnTimer, countdown;
const keys = {};
const touch = {1:{}, 2:{}};

function newPlayer(id) {
  return {id, lane: id === 1 ? 0 : 1, x: id === 1 ? 240 : 720, y: 0,
    jumpV: 0, sliding: 0, alive: true, score: 0, color: id === 1 ? "#7bd7ff" : "#ffc56b"};
}
function reset() {
  players = [newPlayer(1), newPlayer(2)];
  obstacles = [];
  distance = 0; speed = 330; spawnTimer = 0.8;
  running = false; lastTime = 0;
  scoreEls[1].textContent = "0"; scoreEls[2].textContent = "0";
  gameOverEl.classList.add("hidden");
  countdownEl.classList.remove("hidden");
  countdown = 3;
  countdownEl.textContent = "3";
  statusEl.textContent = "Get ready!";
  let start = performance.now();
  function tick(now) {
    let n = 3 - Math.floor((now - start) / 700);
    if (n > 0) countdownEl.textContent = n;
    else {
      countdownEl.classList.add("hidden");
      running = true; lastTime = now; statusEl.textContent = "RUN!";
      requestAnimationFrame(loop);
      return;
    }
    requestAnimationFrame(tick);
  }
  draw();
  requestAnimationFrame(tick);
}
function actionDown(id, action) {
  const p = players[id-1];
  if (!p || !p.alive || !running) return;
  if (action === "left") p.x = p.lane === 0 ? 120 : 600;
  if (action === "right") p.x = p.lane === 0 ? 360 : 840;
  if (action === "jump" && p.y === 0) p.jumpV = 610;
  if (action === "slide") p.sliding = 0.65;
}
function isDown(id, action) { return !!touch[id][action]; }
document.querySelectorAll("[data-player]").forEach(btn => {
  const id = Number(btn.dataset.player), action = btn.dataset.action;
  const down = e => { e.preventDefault(); touch[id][action] = true; actionDown(id, action); };
  const up = e => { e.preventDefault(); touch[id][action] = false; };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointercancel", up);
  btn.addEventListener("pointerleave", up);
});
document.addEventListener("keydown", e => {
  if (keys[e.code]) return;
  keys[e.code] = true;
  const map = {
    KeyA:[1,"left"], KeyD:[1,"right"], KeyW:[1,"jump"], KeyS:[1,"slide"],
    ArrowLeft:[2,"left"], ArrowRight:[2,"right"], ArrowUp:[2,"jump"], ArrowDown:[2,"slide"]
  };
  if (map[e.code]) actionDown(...map[e.code]);
});
document.addEventListener("keyup", e => keys[e.code] = false);
document.getElementById("restart").addEventListener("click", reset);

function spawnObstacle() {
  // Each obstacle belongs to one player's half, so both players can be challenged independently.
  const lane = Math.random() < 0.5 ? 0 : 1;
  const types = ["rock", "log", "tree", "branch"];
  const type = types[Math.floor(Math.random()*types.length)];
  obstacles.push({lane, type, z: 1, checked:false});
}
function update(dt) {
  if (!running) return;
  distance += speed * dt;
  speed = Math.min(610, 330 + distance * 0.018);
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnObstacle();
    spawnTimer = Math.max(0.48, 1.05 - distance/9000) + Math.random()*0.45;
  }
  players.forEach(p => {
    if (!p.alive) return;
    if (p.jumpV) {
      p.y += p.jumpV * dt;
      p.jumpV -= 1450 * dt;
      if (p.y < 0) {p.y = 0; p.jumpV = 0;}
    }
    if (p.sliding > 0) p.sliding -= dt;
    p.score = Math.floor(distance / 10);
    scoreEls[p.id].textContent = p.score;
  });
  obstacles.forEach(o => {
    o.z -= speed * dt / 650;
    if (o.z < 0.17 && o.z > 0.02 && !o.checked) {
      o.checked = true;
      const p = players[o.lane];
      if (p.alive) {
        const jumped = p.y > 55;
        const slid = p.sliding > 0;
        const safe = (o.type === "branch" && slid) ||
          ((o.type === "rock" || o.type === "log") && jumped) ||
          (o.type === "tree" && (jumped || slid));
        if (!safe) p.alive = false;
      }
    }
  });
  obstacles = obstacles.filter(o => o.z > -0.1);
  if (players.every(p => !p.alive)) {
    running = false;
    statusEl.textContent = "Game finished";
    const a = players[0].score, b = players[1].score;
    resultEl.textContent = a === b ? `It's a tie! Both scored ${a}.` :
      (a > b ? `Player 1 wins! ${a} points to ${b}.` : `Player 2 wins! ${b} points to ${a}.`);
    gameOverEl.classList.remove("hidden");
  }
}
function roundedRect(x,y,w,h,r,color) {
  ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
}
function drawDino(x,y,scale,color="#4b5b3d") {
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
  // Stylized chasing T-rex silhouette
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(-65,5); ctx.lineTo(-120,22); ctx.lineTo(-85,-3); ctx.lineTo(-50,-18);
  ctx.lineTo(-42,-62); ctx.lineTo(-5,-88); ctx.lineTo(34,-78); ctx.lineTo(48,-49);
  ctx.lineTo(83,-40); ctx.lineTo(98,-23); ctx.lineTo(74,-10); ctx.lineTo(42,-15);
  ctx.lineTo(31,20); ctx.lineTo(18,55); ctx.lineTo(-2,55); ctx.lineTo(-4,15);
  ctx.lineTo(-30,18); ctx.lineTo(-43,55); ctx.lineTo(-63,55); ctx.lineTo(-55,10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle="#f2e8c8"; ctx.beginPath(); ctx.moveTo(61,-24); ctx.lineTo(88,-23); ctx.lineTo(70,-13); ctx.fill();
  ctx.fillStyle="#f5d45c"; ctx.beginPath(); ctx.arc(27,-62,4,0,Math.PI*2); ctx.fill();
  ctx.restore();
}
function drawObstacle(o) {
  const depth = 1-o.z;
  const y = 300 + depth*190;
  const x = o.lane === 0 ? 240 : 720;
  const s = 0.35 + depth*1.45;
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  if(o.type==="rock"){
    ctx.fillStyle="#77766b"; ctx.beginPath(); ctx.moveTo(-35,15); ctx.lineTo(-25,-17); ctx.lineTo(0,-35); ctx.lineTo(32,-16); ctx.lineTo(42,15); ctx.closePath(); ctx.fill();
    ctx.fillStyle="#a4a092"; ctx.beginPath(); ctx.moveTo(-20,-12); ctx.lineTo(0,-30); ctx.lineTo(12,-14); ctx.fill();
  } else if(o.type==="log"){
    ctx.fillStyle="#765035"; ctx.fillRect(-55,-12,110,27); ctx.fillStyle="#b98755"; ctx.beginPath(); ctx.arc(-55,1,13,0,Math.PI*2); ctx.fill();
  } else if(o.type==="branch"){
    ctx.strokeStyle="#68472b"; ctx.lineWidth=15; ctx.beginPath(); ctx.moveTo(-55,-55); ctx.lineTo(50,-25); ctx.stroke();
    ctx.strokeStyle="#8b6841"; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(-12,-44); ctx.lineTo(-25,-78); ctx.moveTo(20,-35); ctx.lineTo(43,-66); ctx.stroke();
  } else {
    ctx.fillStyle="#5b422a"; ctx.fillRect(-13,-12,26,85);
    ctx.fillStyle="#31583a"; ctx.beginPath(); ctx.arc(0,-37,43,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(-25,-12,30,0,Math.PI*2); ctx.arc(24,-10,32,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
function drawRunner(p) {
  const ground = 458 - p.y;
  const x = p.x;
  ctx.save(); ctx.translate(x,ground);
  if(p.sliding>0) {
    roundedRect(-28,-24,58,20,9,p.color);
    ctx.fillStyle="#e8c7a5"; ctx.beginPath(); ctx.arc(30,-20,12,0,Math.PI*2); ctx.fill();
  } else {
    ctx.strokeStyle="#1c2520"; ctx.lineWidth=9; ctx.lineCap="round";
    const swing = Math.sin(distance/22)*9;
    ctx.beginPath(); ctx.moveTo(-7,-20); ctx.lineTo(-13+swing,0); ctx.moveTo(8,-20); ctx.lineTo(16-swing,0); ctx.stroke();
    roundedRect(-17,-61,34,43,8,p.color);
    ctx.fillStyle="#e8c7a5"; ctx.beginPath(); ctx.arc(0,-74,13,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=p.color; ctx.lineWidth=7; ctx.beginPath(); ctx.moveTo(-14,-52); ctx.lineTo(-26, -37-swing/2); ctx.moveTo(14,-52); ctx.lineTo(25,-39+swing/2); ctx.stroke();
  }
  ctx.restore();
  if(!p.alive){ctx.globalAlpha=.35; roundedRect(x-28,ground-78,56,78,10,"#555");ctx.globalAlpha=1;}
}
function draw() {
  const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,"#8eb6a0"); sky.addColorStop(.48,"#54775b"); sky.addColorStop(1,"#243b2a");
  ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
  // distant jungle layers
  for(let i=0;i<18;i++){
    const x=i*58 - (distance*.12%58);
    ctx.fillStyle=i%2?"#31553b":"#3e6545";
    ctx.beginPath();ctx.arc(x,210+(i%3)*18,70,Math.PI,Math.PI*2);ctx.fill();
  }
  // two perspective tracks
  for(let lane=0;lane<2;lane++){
    const left=lane*480;
    ctx.fillStyle="#6a6651";ctx.beginPath();ctx.moveTo(left+130,260);ctx.lineTo(left+350,260);ctx.lineTo(left+480,540);ctx.lineTo(left,540);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#c1b58b";ctx.lineWidth=3;ctx.setLineDash([22,22]);
    ctx.beginPath();ctx.moveTo(left+240,260);ctx.lineTo(left+240,540);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle="#273f2c";ctx.fillRect(left,260,130,280);ctx.fillRect(left+350,260,130,280);
  }
  ctx.strokeStyle="#e9e4cb";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(480,0);ctx.lineTo(480,540);ctx.stroke();
  // dinosaur behind each player
  players.forEach(p=>{ if(p.alive) drawDino(p.lane===0?240:720,190,0.72,"#3d4d37"); });
  obstacles.slice().sort((a,b)=>a.z-b.z).forEach(drawObstacle);
  players.forEach(drawRunner);
  // lane labels
  ctx.fillStyle="#ffffffcc";ctx.font="bold 17px Arial";ctx.fillText("PLAYER 1",18,28);ctx.fillText("PLAYER 2",498,28);
  ctx.fillStyle="#ffffff99";ctx.font="12px Arial";ctx.fillText("DODGE THE DINOSAUR",18,47);ctx.fillText("DODGE THE DINOSAUR",498,47);
}
function loop(now) {
  if(!running) return;
  const dt=Math.min((now-lastTime)/1000,0.04); lastTime=now;
  update(dt); draw();
  if(running) requestAnimationFrame(loop);
}
reset();
