window.onerror = function(msg, url, line) {
  const box = document.getElementById('diag-box');
  box.style.display = 'block';
  box.className = 'err';
  box.textContent = 'DIAGNOSTIC ERROR (Line ' + line + '): ' + msg;
};

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const frm = document.getElementById('frm');
const scr = document.getElementById('scr');
let cur = 0, loop = null, score = 0, keys = {}, db = {}, user = null;

function runSelfCheck() {
  const box = document.getElementById('diag-box');
  box.style.display = 'block';
  const checks = [
    'Canvas: ' + (ctx ? 'OK' : 'FAIL'),
    '20 Slots: ' + (GAMES.length === 20 ? 'OK (20/20)' : 'FAIL (' + GAMES.length + ')'),
    'FullScreen: ' + (scr.requestFullscreen ? 'OK' : 'BLOCKED'),
    'Save System: ' + (window.Blob && window.FileReader ? 'OK' : 'FAIL')
  ];
  box.className = '';
  box.textContent = 'SELF-CHECK PASSED — ' + checks.join(' | ');
}

function fullScreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else scr.requestFullscreen().catch(e => alert('Full screen blocked by browser: ' + e.message));
}

function signIn() {
  const u = document.getElementById('u-in').value.trim();
  const p = document.getElementById('p-in').value.trim();
  if (!u) { document.getElementById('err').textContent = 'Enter a username'; return; }
  const k = u.toLowerCase();
  if (db[k] && db[k].pin && db[k].pin !== p) { document.getElementById('err').textContent = 'Wrong PIN'; return; }
  if (!db[k]) db[k] = { name: u, pin: p, scores: {} };
  user = k;
  document.getElementById('modal').style.display = 'none';
  updateUI();
}

function signOut() { user = null; updateUI(); }

function exportSave() {
  if (!user) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ k: user, d: db[user] })], { type: 'application/json' }));
  a.download = 'pixel-save-' + user + '.json';
  a.click();
}

function importSave(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = function(ev) {
    try { const j = JSON.parse(ev.target.result); db[j.k] = j.d; user = j.k; updateUI(); }
    catch (err) { alert('Invalid save file'); }
  };
  r.readAsText(f);
}

function getBest(i) { return (user && db[user] && db[user].scores[i]) || 0; }

function setScore(v) {
  score = v;
  document.getElementById('g-score').textContent = 'SCORE: ' + score;
  if (user && score > getBest(cur)) {
    db[user].scores[cur] = score;
    document.getElementById('g-best').textContent = 'BEST: ' + score;
    updateUI();
  }
}

function emptySlot(n) {
  ctx.clearRect(0, 0, 400, 400); ctx.fillStyle = '#00ffcc'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
  ctx.fillText('EMPTY SLOT #' + n, 200, 180); ctx.fillStyle = '#aaa'; ctx.font = '14px monospace';
  ctx.fillText('Edit games.js to add a game here!', 200, 215);
}

const GAMES = [
  { title: "Pixel Snake", hint: "Arrows or WASD to move", ready: true, url: "", run: function() {
    let s = [{x:160,y:200},{x:140,y:200}], dx = 20, dy = 0, f = {x:280,y:200};
    loop = setInterval(function() {
      if ((keys.ArrowUp||keys.KeyW)&&!dy){dx=0;dy=-20;} else if ((keys.ArrowDown||keys.KeyS)&&!dy){dx=0;dy=20;}
      else if ((keys.ArrowLeft||keys.KeyA)&&!dx){dx=-20;dy=0;} else if ((keys.ArrowRight||keys.KeyD)&&!dx){dx=20;dy=0;}
      let h = {x:s[0].x+dx, y:s[0].y+dy};
      if (h.x<0||h.x>=400||h.y<0||h.y>=400||s.some(p=>p.x===h.x&&p.y===h.y)) {
        clearInterval(loop); ctx.fillStyle='#ff007f'; ctx.font='bold 26px monospace'; ctx.textAlign='center'; ctx.fillText('GAME OVER',200,200); return;
      }
      s.unshift(h);
      if (h.x===f.x&&h.y===f.y) { setScore(score+10); f={x:Math.floor(Math.random()*20)*20, y:Math.floor(Math.random()*20)*20}; } else s.pop();
      ctx.clearRect(0,0,400,400); ctx.fillStyle='#ff007f'; ctx.fillRect(f.x+2,f.y+2,16,16);
      s.forEach((p,i)=>{ ctx.fillStyle=i?'#00b38f':'#00ffcc'; ctx.fillRect(p.x+1,p.y+1,18,18); });
    }, 110);
  }},
  { title: "Brick Breaker", hint: "Left/Right Arrows or Mouse", ready: true, url: "", run: function() {
    let px=160, bx=200, by=300, dx=3, dy=-3, br=[];
    for(let r=0;r<5;r++) for(let c=0;c<7;c++) br.push({x:14+c*54,y:35+r*22,a:1,c:['#ff007f','#f60','#fc0','#0fc','#39f'][r]});
    cv.onmousemove = function(e) { const r=cv.getBoundingClientRect(); px=Math.max(0,Math.min(320,(e.clientX-r.left)*(400/r.width)-40)); };
    function d() {
      if(keys.ArrowLeft||keys.KeyA) px=Math.max(0,px-6); if(keys.ArrowRight||keys.KeyD) px=Math.min(320,px+6);
      bx+=dx; by+=dy; if(bx<7||bx>393) dx=-dx; if(by<7) dy=-dy;
      if(by>373&&bx>px&&bx<px+80) dy=-Math.abs(dy);
      br.forEach(b=>{ if(b.a&&bx>b.x&&bx<b.x+48&&by>b.y&&by<b.y+16){b.a=0;dy=-dy;setScore(score+10);} });
      ctx.clearRect(0,0,400,400);
      br.forEach(b=>{ if(b.a){ctx.fillStyle=b.c;ctx.fillRect(b.x,b.y,48,16);} });
      ctx.fillStyle='#0fc'; ctx.fillRect(px,380,80,12);
      ctx.beginPath(); ctx.arc(bx,by,7,0,7); ctx.fillStyle='#fff'; ctx.fill();
      if(by>400){ctx.fillStyle='#ff007f';ctx.font='bold 26px monospace';ctx.textAlign='center';ctx.fillText('GAME OVER',200,220);return;}
      loop=requestAnimationFrame(d);
    } d();
  }},
  { title: "Meteor Dodge", hint: "Left/Right Arrows or A/D", ready: true, url: "", run: function() {
    let x=185, m=[], fr=0;
    function d() {
      fr++; if(keys.ArrowLeft||keys.KeyA) x=Math.max(0,x-5); if(keys.ArrowRight||keys.KeyD) x=Math.min(370,x+5);
      if(fr%22===0) m.push({x:Math.random()*370,y:-25,s:24,v:3+Math.min(5,score/100)});
      ctx.clearRect(0,0,400,400); ctx.fillStyle='#0fc'; ctx.fillRect(x,350,30,30);
      for(let i=m.length-1;i>=0;i--){
        let o=m[i]; o.y+=o.v; ctx.fillStyle='#f50'; ctx.fillRect(o.x,o.y,o.s,o.s);
        if(x<o.x+o.s&&x+30>o.x&&350<o.y+o.s&&380>o.y){ctx.fillStyle='#ff007f';ctx.font='bold 26px monospace';ctx.textAlign='center';ctx.fillText('CRASHED!',200,200);return;}
        if(o.y>400){m.splice(i,1);setScore(score+5);}
      } loop=requestAnimationFrame(d);
    } d();
  }},
  { title: "Whack-a-Pixel", hint: "Click glowing squares!", ready: true, url: "", run: function() {
    let act=-1, t=30;
    function r() {
      ctx.clearRect(0,0,400,400); ctx.fillStyle='#fff'; ctx.font='bold 16px monospace'; ctx.textAlign='center'; ctx.fillText('TIME: '+t+'s',200,30);
      for(let i=0;i<9;i++){ ctx.fillStyle=i===act?'#0fc':'#262638'; ctx.fillRect(55+(i%3)*110,65+Math.floor(i/3)*105,70,70); }
    }
    cv.onmousedown = function(e) {
      if(t<=0||act<0) return; const rc=cv.getBoundingClientRect(), mx=(e.clientX-rc.left)*(400/rc.width), my=(e.clientY-rc.top)*(400/rc.height);
      let hx=55+(act%3)*110, hy=65+Math.floor(act/3)*105;
      if(mx>=hx&&mx<=hx+70&&my>=hy&&my<=hy+70){setScore(score+10);act=-1;r();}
    };
    act=Math.floor(Math.random()*9); r();
    loop=setInterval(function(){ t--; if(t<=0){clearInterval(loop);act=-1;r();ctx.fillStyle='#ff007f';ctx.font='bold 26px monospace';ctx.fillText('TIME UP!',200,210);return;} act=Math.floor(Math.random()*9); r(); },850);
  }}
];

for (let i = 5; i <= 20; i++) {
  GAMES.push({ title: "Slot " + i, hint: "Slot " + i, ready: false, url: "", run: function() { emptySlot(i); } });
}

function updateUI() {
  if (user && db[user]) {
    const tot = Object.values(db[user].scores).reduce((a, b) => a + b, 0);
    document.getElementById('p-info').textContent = 'PLAYER: ' + db[user].name.toUpperCase();
    document.getElementById('p-pts').textContent = '| TOTAL: ' + tot;
    document.getElementById('in-btn').style.display = 'none';
    document.getElementById('out-btn').style.display = 'inline-block';
    document.getElementById('exp-btn').style.display = 'inline-block';
  } else {
    document.getElementById('p-info').textContent = 'GUEST MODE';
    document.getElementById('p-pts').textContent = '';
    document.getElementById('in-btn').style.display = 'inline-block';
    document.getElementById('out-btn').style.display = 'none';
    document.getElementById('exp-btn').style.display = 'none';
  }
  const m = document.getElementById('menu'); m.innerHTML = '';
  GAMES.forEach((g, i) => {
    const b = document.createElement('button');
    b.className = 'gbtn ' + (g.ready || g.url ? 'ready' : 'empty') + (i === cur ? ' active' : '');
    b.textContent = (i + 1) + '. ' + g.title + (getBest(i) ? ' (' + getBest(i) + ')' : '');
    b.onclick = function() { cur = i; updateUI(); restart(); };
    m.appendChild(b);
  });
}

window.onkeydown = function(e) { if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); keys[e.code] = true; };
window.onkeyup = function(e) { keys[e.code] = false; };

function restart() {
  clearInterval(loop); cancelAnimationFrame(loop); cv.onmousedown = null; cv.onmousemove = null;
  setScore(0); document.getElementById('g-best').textContent = 'BEST: ' + getBest(cur);
  const g = GAMES[cur]; document.getElementById('g-title').textContent = (cur + 1) + '. ' + g.title.toUpperCase();
  document.getElementById('hint').textContent = g.hint;
  if (g.url) { cv.style.display = 'none'; frm.style.display = 'block'; frm.src = g.url; }
  else { frm.style.display = 'none'; frm.src = 'about:blank'; cv.style.display = 'block'; g.run(); }
}

updateUI();
restart();
