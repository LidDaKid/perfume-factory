// Perfume Factory game logic + UI
(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const store = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let S = null;
  const fresh = (mode, scent) => ({mode, scent, drops: {}, order: [], strength: 'mist', alc: 0, swirled: false, rested: false, phase: 'mix', sel: null,
    tab: mode === 'recreate' ? 'card' : 'all', bottle: {shape: 'mist', glass: '#ffffff', cap: '#c9a14a', name: scent ? scent.name : ''}});

  // ---------- helpers ----------
  const totalDrops = d => Object.values(d).reduce((a, b) => a + b, 0);
  const oilMl = () => totalDrops(S.drops) * DROP_ML;
  const targetAlc = () => { const o = oilMl(); return o / STRENGTHS[S.strength].oil - o; };
  const CAP = 40;
  const visFrac = alc => (oilMl() * 4 + (alc ?? S.alc)) / CAP;
  function mixColor(d) {
    const c = new THREE.Color(0, 0, 0); let w = 0;
    for (const id in d) { if (!d[id]) continue; const nc = new THREE.Color(NOTE[id].color); c.r += nc.r * d[id]; c.g += nc.g * d[id]; c.b += nc.b * d[id]; w += d[id]; }
    if (!w) return new THREE.Color('#ffffff'); c.multiplyScalar(1 / w); return c;
  }
  const liquidHex = () => { const c = mixColor(S.drops); if (S.alc > 0) c.lerp(new THREE.Color('#fff6f2'), clamp(S.alc / (S.alc + oilMl() * 6), 0, .45)); return '#' + c.getHexString(); };
  function pyramid(d) { const t = totalDrops(d) || 1, r = {top: 0, heart: 0, base: 0}; for (const id in d) r[NOTE[id].tier] += d[id]; for (const k in r) r[k] /= t; return r; }
  function families(d) { const f = {}; for (const id in d) f[NOTE[id].fam] = (f[NOTE[id].fam] || 0) + d[id]; return Object.entries(f).sort((a, b) => b[1] - a[1]); }
  function descriptor(d) { const f = families(d); if (!f.length) return ''; return f.slice(0, 2).map(([k]) => FAMILIES[k].name).join(' '); }
  function match(d, target) {
    const a = totalDrops(d), b = totalDrops(target); if (!a) return 0; let dist = 0; const ids = new Set([...Object.keys(d), ...Object.keys(target)]);
    ids.forEach(id => dist += Math.abs((d[id] || 0) / a - (target[id] || 0) / b)); return clamp(1 - dist / 2, 0, 1);
  }
  const starStr = s => '★'.repeat(Math.floor(s)) + (s % 1 ? '½' : '') ;

  // ---------- title ----------
  function showTitle() {
    S = null; $('hud').classList.add('hidden'); $('title').classList.remove('hidden'); $('results').classList.add('hidden');
    $('scentGrid').classList.add('hidden'); $('shelfList').classList.add('hidden'); $('modes').classList.remove('hidden');
    LAB.view('title'); LAB.showDropper(null); LAB.selectNote(null); LAB.showLine(null); LAB.setLiquid(0, '#fff', 0); LAB.showStage(null); refreshShelf();
  }
  const SCENT_CATS = [['all', 'All'], ['pop', 'Popular'], ['orig', 'Originals'], ['designer', 'Designer'], ['britney', 'Britney'], ['vanilla', 'Vanilla'], ['fruity', 'Fruity'], ['floral', 'Floral'], ['sweet', 'Sweet'], ['fresh', 'Fresh'], ['cozy', 'Cozy']];
  const HOL_CATS = [['spooky', 'Halloween'], ['xmas', 'Christmas'], ['val', "Valentine's"], ['easter', 'Easter'], ['summer', 'Summer'], ['fall', 'Fall'], ['stpat', "St. Patrick's"], ['july4', 'July 4th'], ['nye', "New Year's"], ['hanukkah', 'Hanukkah'], ['bday', 'Birthday']];
  const AES_CATS = [['coquette', 'Coquette'], ['softgoth', 'Soft Goth'], ['scene', 'Scene'], ['y2k', 'Y2K'], ['academia', 'Dark Academia'], ['cottage', 'Cottagecore'], ['fairy', 'Fairycore'], ['grunge', 'Grunge'], ['vgirl', 'Vanilla Girl'], ['beach', 'Beach Girl'], ['princess', 'Princess'], ['mallgoth', 'Mall Goth'], ['pastelgoth', 'Pastel Goth'], ['emo', 'Emo'], ['kawaii', 'Kawaii'], ['witchy', 'Witchy'], ['rockstar', 'Rockstar GF'], ['lolita', 'Gothic Lolita']];
  const GROUP = {citrus: 'fruity', fruity: 'fruity', floral: 'floral', gourmand: 'sweet', fresh: 'fresh', green: 'fresh', spicy: 'cozy', amber: 'cozy', woody: 'cozy', musky: null};
  let scentCat = 'all';
  function scentGroup(sc) { const t = {}; for (const id in sc.notes) { const k = GROUP[NOTE[id].fam]; if (k) t[k] = (t[k] || 0) + sc.notes[id]; }
    return Object.keys(t).sort((a, b) => t[b] - t[a])[0]; }
  function showScents() {
    $('modes').classList.add('hidden'); const g = $('scentGrid'); g.classList.remove('hidden'); g.innerHTML = '';
    const best = store('perfume-best', {});
    const back = document.createElement('button'); back.className = 'chip back'; back.textContent = 'Back'; back.onclick = () => { SFX.click(); showTitle(); }; g.appendChild(back);
    const fil = document.createElement('div'); fil.className = 'row filters'; g.appendChild(fil);
    const grid = document.createElement('div'); grid.className = 'grid'; g.appendChild(grid);
    const fil2 = document.createElement('div'); fil2.className = 'row filters'; g.insertBefore(fil2, grid); const fil3 = document.createElement('div'); fil3.className = 'row filters'; g.insertBefore(fil3, grid);
    [[SCENT_CATS, fil], [HOL_CATS, fil2], [AES_CATS, fil3]].forEach(([cats, row]) => cats.forEach(([k, label]) => { const c = document.createElement('button'); c.className = 'chip' + (scentCat === k ? ' on' : ''); c.textContent = label;
      c.onclick = () => { SFX.click(); scentCat = k; showScents(); }; row.appendChild(c); }));
    SCENTS.filter(sc => scentCat === 'all' || (scentCat === 'pop' ? POPULAR.has(sc.id) : scentCat === 'orig' ? !sc.insp : scentCat === 'designer' ? DESIGNER.has(sc.id) : scentCat === 'britney' ? BRITNEY.has(sc.id) : scentCat === 'vanilla' ? (sc.notes.vanilla || 0) >= 3 : (HOLS[scentCat] || AES[scentCat]) ? (HOLS[scentCat] || AES[scentCat]).has(sc.id) : scentGroup(sc) === scentCat)).forEach(sc => { const b = document.createElement('button'); b.className = 'scard';
      const dots = Object.keys(sc.notes).map(id => `<i style="background:${NOTE[id].color}"></i>`).join('');
      b.innerHTML = `<b>${sc.name}</b><small>${sc.insp ? 'inspired by ' + sc.insp : 'Original'}</small><span class="dots">${dots}</span><span class="best">${best[sc.id] ? starStr(best[sc.id]) : ''}</span>`;
      b.onclick = () => { SFX.click(); start('recreate', sc); }; grid.appendChild(b); });
  }
  function showShelf() {
    $('modes').classList.add('hidden'); const g = $('shelfList'); g.classList.remove('hidden'); g.innerHTML = ''; LAB.view('shelf');
    const back = document.createElement('button'); back.className = 'chip back'; back.textContent = 'Back'; back.onclick = () => { SFX.click(); showTitle(); }; g.appendChild(back);
    const list = store('perfume-shelf', []);
    if (!list.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Empty shelf'; g.appendChild(e); return; }
    list.forEach((o, i) => { const c = document.createElement('div'); c.className = 'shelfItem';
      const f = Object.entries(o.drops).map(([id, n]) => `<span><i style="background:${NOTE[id].color}"></i>${NOTE[id].name} <b>${n}</b></span>`).join('');
      c.innerHTML = `<div class="sh-head"><b>${esc(o.name)}</b><span class="stars">${starStr(o.stars || 0)}</span></div><small>${STRENGTHS[o.strength].name}${o.insp ? ' · inspired by ' + o.insp : ''}</small><div class="formula">${f}</div>`;
      const row = document.createElement('div'); row.className = 'row';
      const sp = document.createElement('button'); sp.textContent = 'Spray'; sp.onclick = () => { SFX.spray(); LAB.spray(Object.keys(o.drops).map(id => NOTE[id].color), LAB.shelfBottle(i)); };
      const rm = document.createElement('button'); rm.textContent = 'Remove'; rm.className = 'ghost'; rm.onclick = () => { const l = store('perfume-shelf', []); l.splice(i, 1); save('perfume-shelf', l); refreshShelf(); showShelf(); };
      row.append(sp, rm); c.appendChild(row); g.appendChild(c); });
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  function refreshShelf() { LAB.setShelf(store('perfume-shelf', []).map(o => ({shape: o.shape, glass: o.glass, cap: o.cap, liquid: o.liquid, name: o.name}))); }

  // ---------- game ----------
  function start(mode, scent) {
    S = fresh(mode, scent); $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); $('results').classList.add('hidden');
    LAB.showStage(null); LAB.showLine(null); LAB.setLiquid(0, '#fff', 0); LAB.selectNote(null); LAB.showDropper(null); LAB.view('organ'); renderAll();
  }
  function setPhase(p) {
    S.phase = p; LAB.view(p === 'mix' ? 'organ' : p === 'dilute' ? 'mix' : 'bottle');
    if (p !== 'mix') { S.sel = null; LAB.selectNote(null); LAB.showDropper(null); }
    if (p === 'bottle') { if (!S.bottle.name) S.bottle.name = autoName(); stageBottle(); }
    else LAB.showStage(null);
    LAB.showLine(p === 'dilute' ? visFrac(targetAlc()) : null); renderAll();
  }
  function autoName() { const d = descriptor(S.drops); const n = (store('perfume-shelf', []).length + 1); return (d ? d + ' ' : 'Scent ') + 'No. ' + n; }
  function stageBottle() { LAB.showStage({shape: S.bottle.shape, glass: S.bottle.glass, cap: S.bottle.cap, liquid: liquidHex(), name: S.bottle.name}); }
  function selectNote(id) {
    if (!S || S.phase !== 'mix') return; S.sel = id; LAB.selectNote(id); LAB.showDropper(NOTE[id].color); SFX.pick(); renderCard(); renderNotes(); renderActions();
  }
  let dripping = false;
  function addDrop() {
    if (!S || S.phase !== 'mix') return; if (!S.sel) { toast('Pick a note first'); return; }
    if (totalDrops(S.drops) >= 40) { toast('The flask is full of oils'); return; }
    const id = S.sel; S.drops[id] = (S.drops[id] || 0) + 1; S.order.push(id); S.swirled = S.rested = false; renderCard(); renderReadouts(); renderNotes();
    LAB.drip(NOTE[id].color, () => { SFX.drop(); if (S) updateFlask(); });
  }
  function undoDrop() { const id = S.order.pop(); if (!id) return; S.drops[id]--; if (!S.drops[id]) delete S.drops[id]; S.swirled = S.rested = false; SFX.click(); updateFlask(); renderAll(); }
  function empty() { S.drops = {}; S.order = []; S.alc = 0; S.swirled = S.rested = false; SFX.clink(); updateFlask(); renderAll(); }
  function updateFlask() { const d = totalDrops(S.drops); LAB.setLiquid(visFrac(), liquidHex(), S.alc > 0 ? clamp(oilMl() * 4 / (oilMl() * 4 + S.alc) * 2.2, .3, 1) : (d ? 1 : 0));
    if (S.phase === 'dilute') LAB.showLine(visFrac(targetAlc())); }

  // pouring
  let pourT = null;
  function pourStart() { if (pourT || !S || S.phase !== 'dilute') return; if (!totalDrops(S.drops)) return; LAB.pouring(true); SFX.pour(true);
    let last = performance.now(); setTimeout(() => { if (!pourT) return; }, 0);
    pourT = setInterval(() => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (visFrac() >= 1) { pourStop(); toast('The flask is full'); return; }
      S.alc += dt * 5.5; S.swirled = false; S.rested = false; updateFlask(); renderReadouts(); }, 50); }
  function pourStop() { if (!pourT) return; clearInterval(pourT); pourT = null; LAB.pouring(false); SFX.pour(false); renderAll(); }
  addEventListener('pointerup', pourStop); addEventListener('pointercancel', pourStop);
  function tipOut() { S.alc = Math.max(0, S.alc - 1); SFX.drop(); updateFlask(); renderAll(); }
  function swirl() { if (!S.alc) { toast('Pour the alcohol first'); return; } S.swirled = true; LAB.swirl(); SFX.swirl(); setTimeout(renderAll, 300); }
  function rest() { if (!S.alc) { toast('Pour the alcohol first'); return; } S.rested = true; SFX.rest(); toast('2 days later...'); renderAll(); }

  // ---------- judging ----------
  const TIPS = [

    ['Missing', 'Every note on the card needs to go in'], ['isn’t in this one', 'Only use the notes on the card'],
    ['Way too strong', 'Pour the alcohol before bottling'], ['Too strong', 'Pour until the liquid reaches the gold line'], ['Too weak', 'Stop pouring at the gold line, or use Tip some out'],
    ['Not swirled', 'Hit Swirl after the alcohol goes in'], ['Smells sharp', 'Let it rest so the oils and alcohol blend'],
    ['Barely any top', 'Add a few top notes (citrus, fruit, mint) for the first sniff'], ['Too much top', 'Top notes fade fast, move some drops to heart or base notes'],
    ['No heart', 'Heart notes (flowers, spice) are the middle of the scent'], ['Not enough base', 'Base notes (vanilla, musk, woods) make it last'],
    ['Too heavy', 'Use fewer base notes so it can breathe'], ['Too many notes', 'Stick to 3 to 8 notes'], ['Too few drops', 'Use at least 8 drops'],
    ['Too much', 'Use Undo drop, or start over with fewer drops of it'], ['Not enough', 'Count the drops on the card, it turns green when it’s exact'],
  ];
  function judge() {
    const notes = []; const good = t => notes.push({ok: true, t}), bad = t => notes.push({ok: false, t});
    let stars = 5, m = null;
    if (S.mode === 'recreate') {
      const T = S.scent.notes, tt = totalDrops(T), yt = totalDrops(S.drops) || 1; m = match(S.drops, T);
      stars = m >= .93 ? 5 : m >= .85 ? 4.5 : m >= .77 ? 4 : m >= .68 ? 3.5 : m >= .58 ? 3 : m >= .45 ? 2.5 : 2;
      const issues = [];
      Object.keys(T).forEach(id => { const y = (S.drops[id] || 0) / yt * tt, d = y - T[id];
        if (!S.drops[id]) issues.push([T[id] + 1, `Missing ${NOTE[id].name}`]); else if (d >= 1.5) issues.push([d, `Too much ${NOTE[id].name}`]); else if (d <= -1.5) issues.push([-d, `Not enough ${NOTE[id].name}`]); });
      Object.keys(S.drops).forEach(id => { if (!T[id]) issues.push([S.drops[id] / yt * tt + .5, `${NOTE[id].name} isn’t in this one`]); });
      issues.sort((a, b) => b[0] - a[0]).slice(0, 4).forEach(([, t]) => bad(t));
      if (!issues.length) good('Nailed the formula');
    } else {
      const p = pyramid(S.drops), n = Object.keys(S.drops).length, d = totalDrops(S.drops);
      if (p.top < .12) { bad('Barely any top notes, it opens flat'); stars -= .5; } else if (p.top > .45) { bad('Too much top, it disappears fast'); stars -= .5; }
      if (p.heart < .2) { bad('No heart, it smells hollow'); stars -= .5; }
      if (p.base < .15) { bad('Not enough base, it fades in minutes'); stars -= .5; } else if (p.base > .55) { bad('Too heavy on the base notes'); stars -= .5; }
      if (n > 8) { bad('Too many notes, it smells muddy'); stars -= .5; }
      if (d < 8) { bad('Too few drops, barely smells'); stars -= .5; }
      if (stars === 5) good('Perfectly balanced');
      good('Smells ' + descriptor(S.drops).toLowerCase());
    }
    if (!S.alc) { bad('Way too strong, that’s pure oil'); stars -= 2; }
    else { const r = S.alc / targetAlc(); if (r < .6) { bad('Too strong, it’s harsh'); stars -= 1; } else if (r < .85) { bad('Too strong, a little harsh'); stars -= .5; }
      else if (r > 1.6) { bad('Too weak, barely smells'); stars -= 1; } else if (r > 1.15) { bad('Too weak, a little faint'); stars -= .5; } else good('Strength is just right'); }
    if (S.alc) { if (!S.swirled) { bad('Not swirled, it smells patchy'); stars -= .5; } if (!S.rested) { bad('Smells sharp, like alcohol'); stars -= .5; } else good('Rested and smooth'); }
    return {stars: clamp(Math.round(stars * 2) / 2, 1, 5), notes, match: m};
  }
  let lastResult = null;
  function finish() {
    if (!S.bottle.name) S.bottle.name = autoName();
    const r = judge(); lastResult = r; S.phase = 'done'; renderPhases(); SFX.ding();
    if (S.mode === 'recreate') { const best = store('perfume-best', {}); if ((best[S.scent.id] || 0) < r.stars) { best[S.scent.id] = r.stars; save('perfume-best', best); } }
    $('resTitle').textContent = S.bottle.name; $('resStars').textContent = starStr(r.stars);
    $('resMatch').textContent = r.match != null ? Math.round(r.match * 100) + '% match' : descriptor(S.drops);
    $('resNotes').innerHTML = r.notes.map(n => { const tip = !n.ok && TIPS.find(([k]) => n.t.includes(k)); return `<li class="${n.ok ? 'ok' : 'bad'}">${esc(n.t)}${tip ? `<small class="tip">${tip[1]}</small>` : ''}</li>`; }).join('');
    $('btnSave').disabled = false; $('btnSave').textContent = 'Save to shelf';
    $('results').classList.remove('hidden'); renderActions();
  }
  function saveToShelf() {
    const l = store('perfume-shelf', []); l.unshift({name: S.bottle.name, drops: S.drops, strength: S.strength, shape: S.bottle.shape, glass: S.bottle.glass, cap: S.bottle.cap, liquid: liquidHex(), stars: lastResult.stars, insp: S.scent && S.scent.insp});
    save('perfume-shelf', l.slice(0, 40)); refreshShelf(); SFX.sparkle(); $('btnSave').disabled = true; $('btnSave').textContent = 'Saved';
  }

  // ---------- rendering ----------
  function renderAll() { renderPhases(); renderCard(); renderNotes(); renderReadouts(); renderActions(); }
  function renderPhases() { const P = [['mix', 'Mix'], ['dilute', 'Dilute'], ['bottle', 'Bottle'], ['done', 'Smell']], i = P.findIndex(p => p[0] === S.phase);
    $('phases').innerHTML = P.map(([, l], k) => `<span class="${k < i ? 'past' : k === i ? 'on' : ''}">${l}</span>`).join(''); }
  function renderCard() {
    const rc = S.mode === 'recreate'; $('rcTitle').textContent = rc ? S.scent.name : 'Your scent'; $('rcSub').textContent = rc ? (S.scent.insp ? 'inspired by ' + S.scent.insp : 'Original') : descriptor(S.drops);
    const rows = rc ? Object.entries(S.scent.notes) : Object.entries(S.drops);
    $('rcIng').innerHTML = rows.map(([id, n]) => { const y = S.drops[id] || 0, cls = !rc ? '' : y === n ? 'ok' : y > n ? 'over' : '';
      return `<tr data-id="${id}" class="${S.sel === id ? 'sel' : ''}"><td><i style="background:${NOTE[id].color}"></i>${NOTE[id].name}</td><td class="tier">${NOTE[id].tier}</td>${rc ? `<td class="need">${n}</td>` : ''}<td class="have ${cls}">${y}</td></tr>`; }).join('')
      + (rc ? Object.keys(S.drops).filter(id => !S.scent.notes[id]).map(id => `<tr class="extra"><td><i style="background:${NOTE[id].color}"></i>${NOTE[id].name}</td><td class="tier">${NOTE[id].tier}</td><td class="need">0</td><td class="have over">${S.drops[id]}</td></tr>`).join('') : '');
    $('rcIng').querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => selectNote(tr.dataset.id));
    const steps = rc ? ['Add the drops on the card', 'Pour perfumer’s alcohol to the gold line', 'Swirl', 'Let it rest', 'Bottle it + spray']
      : ['Pick a few top, heart + base notes', 'Pick a strength, pour alcohol to the gold line', 'Swirl', 'Let it rest', 'Bottle it, name it + spray'];
    const done = [totalDrops(S.drops) > 0 && (!rc || match(S.drops, S.scent.notes) > .99), S.alc > 0 && Math.abs(S.alc / targetAlc() - 1) < .15, S.swirled, S.rested, S.phase === 'done'];
    $('rcSteps').innerHTML = steps.map((s, i) => `<li class="${done[i] ? 'done' : ''}">${s}</li>`).join('');
  }
  function renderNotes() {
    const show = S.phase === 'mix'; $('notesPanel').classList.toggle('hidden', !show); if (!show) return;
    const tabs = (S.mode === 'recreate' ? [['card', 'Card']] : []).concat([['all', 'All'], ['top', 'Top'], ['heart', 'Heart'], ['base', 'Base']]);
    $('noteTabs').innerHTML = ''; tabs.forEach(([k, l]) => { const b = document.createElement('button'); b.className = 'chip' + (S.tab === k ? ' on' : ''); b.textContent = l; b.onclick = () => { S.tab = k; SFX.click(); renderNotes(); }; $('noteTabs').appendChild(b); });
    const list = NOTES.filter(n => S.tab === 'all' || (S.tab === 'card' ? S.scent.notes[n.id] : n.tier === S.tab));
    $('noteList').innerHTML = ''; list.forEach(n => { const b = document.createElement('button'); b.className = 'note' + (S.sel === n.id ? ' on' : '');
      b.innerHTML = `<i style="background:${n.color}"></i><span>${n.name}</span><small>${FAMILIES[n.fam].name}</small>${S.drops[n.id] ? `<b>${S.drops[n.id]}</b>` : ''}`; b.onclick = () => selectNote(n.id); $('noteList').appendChild(b); });
  }
  function bar(l, v, c) { return `<div class="bar"><span>${l}</span><div><i style="width:${Math.round(v * 100)}%;background:${c}"></i></div><b>${Math.round(v * 100)}%</b></div>`; }
  function renderReadouts() {
    const r = $('readouts'), d = totalDrops(S.drops); if (S.phase === 'bottle' || S.phase === 'done') { r.classList.add('hidden'); return; } r.classList.remove('hidden');
    const p = pyramid(S.drops); let h = `<div class="ro"><span>Drops</span><b>${d}</b></div>`;
    h += bar('Top', p.top, '#f2c84b') + bar('Heart', p.heart, '#f4a6c8') + bar('Base', p.base, '#b07848');
    if (d) h += `<div class="ro"><span>Smells</span><b>${descriptor(S.drops)}</b></div>`;
    if (S.mode === 'recreate' && d) { const m = match(S.drops, S.scent.notes); h += `<div class="ro"><span>Match</span><b class="${m > .99 ? 'g' : ''}">${Math.round(m * 100)}%</b></div>`; }
    if (S.phase === 'dilute') { const ta = targetAlc(), ratio = S.alc / ta;
      const st = !S.alc ? ['Pure oil', 'r'] : ratio < .85 ? ['Too strong', 'r'] : ratio > 1.15 ? ['Too weak', 'r'] : ['Just right', 'g'];
      h += `<div class="ro"><span>Alcohol</span><b>${S.alc.toFixed(1)} / ${ta.toFixed(1)} ml</b></div><div class="ro"><span>Strength</span><b class="${st[1]}">${st[0]}</b></div>`;
      h += `<div class="ro"><span>Swirled</span><b class="${S.swirled ? 'g' : 'r'}">${S.swirled ? 'Yes' : 'No'}</b></div><div class="ro"><span>Rested</span><b class="${S.rested ? 'g' : 'r'}">${S.rested ? 'Yes' : 'No'}</b></div>`; }
    r.innerHTML = h;
  }
  function btn(label, fn, cls = '') { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.onclick = e => { SFX.click(); fn(e); }; return b; }
  function grp(label, kids) { const g = document.createElement('div'); g.className = 'grp'; if (label) { const l = document.createElement('label'); l.textContent = label; g.appendChild(l); } kids.forEach(k => g.appendChild(k)); return g; }
  function renderActions() {
    const a = $('actions'); a.innerHTML = ''; const add = x => a.appendChild(x); if (!S) return;
    if (S.phase === 'mix') {
      const drop = btn('Add drop', () => {}, 'primary'); drop.onclick = null; let rep = null;
      drop.onpointerdown = () => { addDrop(); rep = setInterval(addDrop, 480); }; const stop = () => clearInterval(rep); drop.onpointerup = stop; drop.onpointerleave = stop;
      drop.disabled = !S.sel; add(grp(S.sel ? NOTE[S.sel].name : '', [drop]));
      add(grp('', [btn('Undo drop', undoDrop), btn('Empty', empty, 'ghost')]));
      const nx = btn('Next', () => setPhase('dilute'), 'go'); nx.disabled = !totalDrops(S.drops); add(grp('', [nx]));
    } else if (S.phase === 'dilute') {
      if (S.mode === 'free') add(grp('Strength', Object.entries(STRENGTHS).map(([k, v]) => btn(v.name, () => { S.strength = k; S.swirled = S.rested = false; updateFlask(); renderAll(); }, S.strength === k ? 'on' : ''))));
      const pour = document.createElement('button'); pour.textContent = 'Hold to pour'; pour.className = 'primary'; pour.onpointerdown = e => { e.preventDefault(); pourStart(); };
      add(grp('Alcohol', [pour, btn('Tip some out', tipOut)]));
      add(grp('', [btn('Swirl', swirl, S.swirled ? 'on' : ''), btn('Let it rest', rest, S.rested ? 'on' : '')]));
      add(grp('', [btn('Back', () => setPhase('mix'), 'ghost'), btn('Next', () => setPhase('bottle'), 'go')]));
    } else if (S.phase === 'bottle') {
      add(grp('Bottle', BOTTLES.map(([k, l]) => btn(l, () => { S.bottle.shape = k; stageBottle(); LAB.spinStage(); renderActions(); }, S.bottle.shape === k ? 'on' : ''))));
      add(grp('Glass', GLASS.map(([l, c]) => { const b = btn('', () => { S.bottle.glass = c; stageBottle(); renderActions(); }, 'sw' + (S.bottle.glass === c ? ' on' : '')); b.style.background = c; b.title = l; return b; })));
      add(grp('Cap', CAPS.map(([l, c]) => { const b = btn('', () => { S.bottle.cap = c; stageBottle(); renderActions(); }, 'sw' + (S.bottle.cap === c ? ' on' : '')); b.style.background = c; b.title = l; return b; })));
      const inp = document.createElement('input'); inp.value = S.bottle.name; inp.maxLength = 28; inp.placeholder = 'Name';
      inp.oninput = () => { S.bottle.name = inp.value; clearTimeout(inp._t); inp._t = setTimeout(stageBottle, 250); }; add(grp('Name', [inp]));
      add(grp('', [btn('Spray', () => { SFX.spray(); LAB.spray(Object.keys(S.drops).map(id => NOTE[id].color)); }), btn('Back', () => setPhase('dilute'), 'ghost'), btn('Finish', finish, 'go')]));
    } else if (S.phase === 'done') {
      add(grp('', [btn('Spray', () => { SFX.spray(); LAB.spray(Object.keys(S.drops).map(id => NOTE[id].color)); }), btn('Results', () => $('results').classList.remove('hidden'))]));
    }
  }
  let toastT = null;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800); }

  // ---------- pointer on 3D ----------
  const cv = () => LAB.renderer.domElement; let downT = 0, holdT = null;
  function onMove(e) {
    if (!S || S.phase !== 'mix') { $('tip').classList.remove('show'); LAB.setHover(-1); return; }
    const h = LAB.pick(e.clientX, e.clientY, [LAB.vialPick]);
    if (h && h.instanceId != null) { const n = NOTE[LAB.vialIndex[h.instanceId]]; LAB.setHover(h.instanceId); const t = $('tip'); t.innerHTML = `<i style="background:${n.color}"></i>${n.name}<small>${n.tier} · ${FAMILIES[n.fam].name}</small>`;
      t.style.left = e.clientX + 14 + 'px'; t.style.top = e.clientY + 10 + 'px'; t.classList.add('show'); cv().style.cursor = 'pointer'; }
    else { LAB.setHover(-1); $('tip').classList.remove('show'); const f = LAB.pick(e.clientX, e.clientY, [LAB.flaskPick]); cv().style.cursor = f && S.sel ? 'pointer' : ''; }
  }
  function onDown(e) {
    if (!S || S.phase !== 'mix' || e.target !== cv()) return;
    const h = LAB.pick(e.clientX, e.clientY, [LAB.vialPick]); if (h && h.instanceId != null) { selectNote(LAB.vialIndex[h.instanceId]); return; }
    const f = LAB.pick(e.clientX, e.clientY, [LAB.flaskPick]); if (f) { addDrop(); holdT = setInterval(addDrop, 480); }
  }
  addEventListener('pointerup', () => clearInterval(holdT));

  // ---------- boot ----------
  function boot() {
    LAB.init($('view'));
    cv().addEventListener('pointermove', onMove); cv().addEventListener('pointerdown', onDown);
    $('btnRecreate').onclick = () => { SFX.click(); showScents(); };
    $('btnFree').onclick = () => { SFX.click(); start('free', null); };
    $('btnShelf').onclick = () => { SFX.click(); showShelf(); };
    $('btnMenu').onclick = () => { SFX.click(); pourStop(); showTitle(); };
    $('btnAgain').onclick = () => { SFX.click(); start(S.mode, S.scent); };
    $('btnResMenu').onclick = () => { SFX.click(); showTitle(); };
    $('btnSave').onclick = saveToShelf;
    $('btnSprayRes').onclick = () => { $('results').classList.add('hidden'); SFX.spray(); LAB.spray(Object.keys(S.drops).map(id => NOTE[id].color)); };
    $('rcToggle').onclick = () => { $('rcBody').classList.toggle('hidden'); $('rcToggle').textContent = $('rcBody').classList.contains('hidden') ? '+' : '–'; };
    const G = {low: 'Low gfx', med: 'Med gfx', high: 'High gfx'}; $('btnGfx').textContent = G[LAB.gfx];
    $('btnGfx').onclick = () => { const n = {low: 'med', med: 'high', high: 'low'}[LAB.gfx]; try { localStorage.setItem('perfume-gfx', n); } catch (e) {} location.reload(); };
    const setSnd = () => $('btnSound').textContent = SFX.muted ? 'Sound off' : 'Sound on'; setSnd(); $('btnSound').onclick = () => { SFX.setMuted(!SFX.muted); setSnd(); };
    const setMus = () => $('btnMusic').textContent = SFX.musicOn ? 'Music on' : 'Music off'; setMus(); $('btnMusic').onclick = () => { SFX.setMusic(!SFX.musicOn); setMus(); };
    addEventListener('pointerdown', () => SFX.startMusic(), {once: true});
    showTitle();
    window.__pf = {get S() { return S; }, start, selectNote, addDrop, setPhase, pourStart, pourStop, swirl, rest, finish, saveToShelf, showShelf, showTitle};
  }
  boot();
})();
