// Matrixtest: speelt elke gevraagde combinatie (8/13/24/37 deelnemers × 2/4/6 borden) helemaal uit
// met het aanbevolen poulevoorstel, en toont per combinatie de schema's, byes en hoe tellers gekozen zijn.
// Gebruik: node tests/matrix.test.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'darttoernooi.html'), 'utf8');
const ctx = {}; vm.createContext(ctx); vm.runInContext(html.match(/<script id="logic">([\s\S]*?)<\/script>/)[1], ctx);
const L = ctx.DartLogic;

function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('   FOUT: ' + m); } };
const VARIANTEN = [{ w: 2, l: 2, naam: '1-2 winnaars, 3-4 verliezers' }, { w: 2, l: -1, naam: '1-2 winnaars, 3+ verliezers' }];

console.log('N   B  poules                         instelling                    winnaars          verliezers        tellers: regel / uitgesch. / wachtend / geen');
for (const N of [8, 13, 24, 37]) for (const B of [2, 4, 6]) for (const v of VARIANTEN) {
  const r = rng(N * 100 + B * 10 + (v.l < 0 ? 1 : 0));
  const prop = L.proposals(N, B, 10, v.w, v.l)[0];
  const players = Array.from({ length: N }, (_, i) => ({ id: 'p' + (i + 1), name: 'Speler ' + (i + 1) }));
  const ids = L.shuffle(players.map(p => p.id), r); let k = 0;
  const pools = prop.sizes.map((n, i) => ({ name: L.poolName(i), board: 1, players: ids.slice(k, k += n), ranking: [] }));
  pools.forEach(p => { p.ranking = L.shuffle(p.players, r); });
  const st = { players, settings: { boards: B, wCount: v.w, lCount: v.l, thirdW: true, thirdL: false }, pools };
  const tag = `N=${N} B=${B} ${v.naam}`;
  ok(L.koGenerate(st, r) === true, tag + ': genereren');

  const desc = {};
  for (const key of ['W', 'L']) {
    const br = st.ko.brackets[key]; if (!br) { desc[key] = '-'; continue; }
    const M = br.ent.length; if (M < 2) { desc[key] = M + ' speler'; continue; }
    const S = L.nextPow2(M), rep = L.bracketReport(br), place = {}, pool = {};
    br.ent.forEach(e => { place[e.pid] = e.place; pool[e.pid] = e.pool; });
    // byes
    ok(br.size === S && rep.byes.length === S - M, `${tag} [${key}]: ${rep.byes.length} byes, verwacht ${S - M}`);
    const byeSet = new Set(rep.byes);
    const worstBye = Math.max(-Infinity, ...rep.byes.map(p => place[p]));
    const bestOther = Math.min(Infinity, ...br.ent.filter(e => !byeSet.has(e.pid)).map(e => e.place));
    ok(!rep.byes.length || worstBye <= bestOther, `${tag} [${key}]: bye naar plaats ${worstBye} terwijl plaats ${bestOther} geen bye heeft`);
    // geen poulegenoten tegen elkaar in de eerste ronde (en zo laat mogelijk)
    for (let i = 0; i < S; i += 2) { const a = br.slots[i], b = br.slots[i + 1]; if (a && b) ok(pool[a] !== pool[b], `${tag} [${key}]: poulegenoten in ronde 1`); }
    ok(rep.ok, `${tag} [${key}]: zelfde-poule-regel: ${JSON.stringify(rep.problems)}`);
    desc[key] = `${M} in ${S}, ${S - M} bye${S - M === 1 ? '' : 's'}`;
  }

  // uitspelen en tellers controleren
  const stat = { regel: 0, uit: 0, wacht: 0, geen: 0 };
  const gezien = new Set();
  for (let g = 0; g < 2000; g++) {
    const res = L.koResolve(st);
    const as = st.ko.boards.filter(b => b.matchId);
    if (!as.length) { ok(res.list.every(d => d.bye || d.winner), tag + ': vastgelopen'); break; }
    for (const b of as) {
      const d = res.map[b.matchId], m = st.ko.m[b.matchId];
      if (!gezien.has(d.id)) {
        gezien.add(d.id);
        if (!m.teller) stat.geen++; else if (m.tellerRule) stat.regel++; else if (L.pendingSet(st, res).has(m.teller)) stat.wacht++; else stat.uit++;
      }
      // vorige verliezer is teller als die vrij is
      const prev = b.log[b.log.length - 1];
      if (prev) {
        const los = res.map[prev].loser, busy = L.busySet(st, res, d.id);
        if (los && !d.players.includes(los) && !busy.has(los)) ok(m.teller === los, `${tag}: bord ${b.n} vorige verliezer was vrij maar telt niet`);
      }
      if (m.teller) ok(!d.players.includes(m.teller) && !L.busySet(st, res, d.id).has(m.teller), `${tag}: teller dubbel bezet`);
      // geen teller alleen als echt niemand vrij is
      if (!m.teller) { const busy = L.busySet(st, res, d.id); ok(st.players.every(p => d.players.includes(p.id) || busy.has(p.id)), `${tag}: geen teller terwijl er iemand vrij is`); }
    }
    const b = as[Math.floor(r() * as.length)], d = res.map[b.matchId];
    L.koSetWinner(st, d.id, d.players[r() < 0.5 ? 0 : 1]);
  }
  console.log(`${String(N).padEnd(3)} ${B}  ${L.describeSizes(prop.sizes).padEnd(30)} ${v.naam.padEnd(29)} ${desc.W.padEnd(17)} ${desc.L.padEnd(17)} ${stat.regel} / ${stat.uit} / ${stat.wacht} / ${stat.geen}`);
}
console.log(fails ? `\n${fails} fouten` : '\nAlle combinaties kloppen');
process.exit(fails ? 1 : 0);
