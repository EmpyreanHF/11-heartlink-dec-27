/* Heart Link: Spotlight polls & research (server). One question per poll: choice, multi, rating or number.
   Collections polls and pollAnswers are written only here. */
module.exports = function polls({ cloudinary, app, fsdb, FV, fbAuth, wrap, httpErr, rateLimit }) {
  // the newest polls are shared by everyone for 30 seconds (saves database reads); any change clears it
  let recent = { at: 0, docs: [] };
  const route = (path, max, fn) => app.post('/polls/' + path, fbAuth, wrap(async (req, res) => {
    rateLimit(req.uid, 'polls-' + path, max, 60000);
    const out = await fn(req.body || {}, req.uid);
    if (['create', 'answer', 'delete', 'report'].includes(path)) recent.at = 0;
    res.json(out);
  }));
  const latest = async () => {
    if (Date.now() - recent.at > 30000) recent = { at: Date.now(), docs: (await col().orderBy('createdAt', 'desc').limit(80).get()).docs };
    return recent.docs;
  };
  const col = () => fsdb().collection('polls'), ans = () => fsdb().collection('pollAnswers');
  const txt = (v, n) => String(v || '').trim().slice(0, n);
  const idOf = v => { if (!/^[\w-]{6,40}$/.test(String(v))) throw httpErr(400, 'Invalid poll'); return String(v); };
  const view = (id, p, uid, mine) => {
    const own = p.by === uid, closed = !!p.ends && Date.now() > p.ends, res = p.res || 'vote';
    const show = own || (res === 'vote' && (closed || mine !== null)) || (res === 'end' && closed);
    return { id, res, purpose: p.purpose || '', pub: p.pub !== false, at: p.at || (p.createdAt && p.createdAt.toMillis ? p.createdAt.toMillis() : 0), group: p.gname || '', gid: p.gid || '', q: p.q, type: p.type, o: p.o, pics: p.pics || [], tags: p.tags || [], cover: p.cover || '', unit: p.unit, ends: p.ends, closed, own, mine, today: p.day === Math.floor((Date.now() + 36e5) / 864e5) ? p.dayN : 0, avgSecs: p.timed ? Math.round(p.secs / p.timed) : 0, private: !!p.gid && !p.gpub, quiz: Number.isInteger(p.correct), correct: Number.isInteger(p.correct) && (own || closed || mine !== null) ? p.correct : null, n: p.n,
      c: show ? p.c : null, vals: show && (p.type === 'number' || p.type === 'text') ? p.vals : null };
  };
  const hiddenFor = async uid => {
    const b = fsdb().collection('blocks');
    const [x, y] = await Promise.all([b.where('by', '==', uid).get(), b.where('blocked', '==', uid).get()]);
    return new Set([...x.docs.map(d => d.data().blocked), ...y.docs.map(d => d.data().by)]);
  };

  // group polls (made in a group chat) use the same list and answer route; only members ever see them
  const groups = () => fsdb().collection('groupChats');
  const gview = (g, d, uid, hid) => {
    const x = d.data(), v = x.poll.o.map((t, i) => (x['v' + i] || []).filter(u => !hid.has(u))), mine = v.findIndex(a => a.includes(uid));
    return { by: x.by, id: `g.${g.id}.${d.id}`, res: 'vote', pub: true, gid: g.id, group: g.data().name, q: x.poll.q, type: 'choice', o: x.poll.o, unit: '', ends: 0, closed: false, own: false,
      mine: mine < 0 ? null : mine, n: v.reduce((n, a) => n + a.length, 0), c: v.map(a => a.length), vals: null, at: x.at, private: true, members: (g.data().members || []).length, member: (g.data().members || []).includes(uid),
      ...((g.data().members || []).includes(uid) ? {} : { gid: '', group: 'Group poll' }) };
  };
  const myGroups = async uid => (await groups().where('members', 'array-contains', uid).get()).docs;
  const groupPolls = async (gs, uid, hid) => {
    const all = await Promise.all(gs.map(async g => (await g.ref.collection('messages').where('kind', '==', 'poll').limit(20).get()).docs
      .filter(d => { const x = d.data(), r = x.reports || []; return x.poll && !hid.has(x.by) && r.length < 3 && !r.includes(uid); })
      .map(d => gview(g, d, uid, hid))));
    const top = all.flat().sort((a, b) => b.at - a.at).slice(0, 20);
    // the maker of a members-only group poll can still publish it
    await Promise.all(top.map(async p => { const [, g, m] = p.id.split('.'); if (p.by === uid) p.canShare = !(await pubRef(g, m).get()).exists; delete p.by; }));
    return top;
  };
  // group polls published to everyone are listed in groupPublic (written by group-send)
  const pubRef = (gid, mid) => fsdb().collection('groupPublic').doc(`${gid}_${mid}`);
  const openGroupPoll = async (id, uid) => {
    const [, gid, mid] = id.split('.');
    if (![gid, mid].every(s => /^[\w-]{4,60}$/.test(s || ''))) throw httpErr(400, 'Invalid poll');
    const [g, pub, hid] = await Promise.all([groups().doc(gid).get(), pubRef(gid, mid).get(), hiddenFor(uid)]);
    if (!g.exists || !(pub.exists || (g.data().members || []).includes(uid))) throw httpErr(403, 'Members only');
    const ref = g.ref.collection('messages').doc(mid), x = (await ref.get()).data();
    if (!x || !x.poll || !visible(x, uid, hid)) throw httpErr(404, 'This poll is not available');
    return { g, ref, hid, x };
  };
  const publicGroupPolls = async (mine, uid, hid) => {
    const s = await fsdb().collection('groupPublic').orderBy('at', 'desc').limit(40).get();
    const all = await Promise.all(s.docs.map(async p => {
      const { g: gid, m } = p.data();
      if (mine.has(gid)) return null;
      const g = await groups().doc(gid).get(), d = g.exists ? await g.ref.collection('messages').doc(m).get() : null;
      return d && d.exists && d.data().poll && visible(d.data(), uid, hid) ? { ...gview(g, d, uid, hid), by: undefined, private: false, members: 0 } : null;
    }));
    return all.filter(Boolean);
  };
  const groupAnswer = async (id, i, uid) => {
    const { g, ref, hid } = await openGroupPoll(id, uid);
    await fsdb().runTransaction(async t => {
      const x = (await t.get(ref)).data() || {};
      if (!x.poll || !Number.isInteger(i) || i < 0 || i >= x.poll.o.length) throw httpErr(400, 'Unknown choice');
      if (x.poll.o.some((o, k) => (x['v' + k] || []).includes(uid))) throw httpErr(409, 'You already voted'); t.update(ref, { ['v' + i]: FV().arrayUnion(uid) });
    });
    return { ...gview(g, await ref.get(), uid, hid), by: undefined };
  };

  const member = async (gid, uid) => {
    const g = /^[\w-]{4,60}$/.test(gid) ? await groups().doc(gid).get() : null;
    if (!g || !g.exists || !(g.data().members || []).includes(uid)) throw httpErr(403, 'Members only');
    return g;
  };
  const visible = (p, uid, hid) => !hid.has(p.by) && (p.reports || []).length < 3 && !(p.reports || []).includes(uid);

  route('share', 10, async (b, uid) => {
    const { g, ref, x } = await openGroupPoll(String(b.id), uid);
    if (x.by !== uid) throw httpErr(403, 'Only the creator can do that');
    await pubRef(g.id, ref.id).set({ g: g.id, m: ref.id, at: Date.now() });
    return { ok: true };
  });

  route('list', 30, async (b, uid) => {
    const [s, mine, hid, gs] = await Promise.all([latest(), ans().where('uid', '==', uid).get(), hiddenFor(uid), myGroups(uid)]);
    const my = new Map(mine.docs.map(d => [d.data().pid, d.data().v])), ids = new Set(gs.map(g => g.id));
    const chat = (await groupPolls(gs, uid, hid)).concat(await publicGroupPolls(ids, uid, hid));
    return { groups: gs.map(g => ({ id: g.id, name: g.data().name })),
      items: chat.concat(s.filter(d => { const p = d.data(); return visible(p, uid, hid) && (!p.gid || ids.has(p.gid) || p.gpub) && (p.spot !== false || p.by === uid || ids.has(p.gid)); })
        .map(d => { const p = d.data(), v = view(d.id, p, uid, my.has(d.id) ? my.get(d.id) : null); return p.gid && !ids.has(p.gid) ? { ...v, gid: '', group: 'Group poll' } : v; })) };
  });

  // one poll, opened from a group chat
  route('get', 40, async (b, uid) => {
    const id = idOf(b.id), [s, a, hid] = await Promise.all([col().doc(id).get(), ans().doc(`${id}_${uid}`).get(), hiddenFor(uid)]);
    if (!s.exists || !visible(s.data(), uid, hid)) throw httpErr(404, 'This poll is not available');
    if (s.data().gid && !s.data().gpub) await member(s.data().gid, uid);
    return view(id, s.data(), uid, a.exists ? a.data().v : null);
  });

  // one signed upload per option picture; only pictures from the creator's own uploads are accepted
  route('pic-upload', 30, async (b, uid) => {
    const params = { timestamp: Math.round(Date.now() / 1000), public_id: `polls/${uid}_${Date.now()}${Math.floor(Math.random() * 1e6)}`, allowed_formats: 'jpg,png,webp' };
    return { params: { ...params, signature: cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET), api_key: process.env.CLOUDINARY_API_KEY },
      url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload` };
  });
  const picId = (url, uid) => {
    const start = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
    const m = url.startsWith(start) && url.length < 500 && url.slice(start.length).match(new RegExp(`^(?:v\\d+/)?(polls/${uid}_\\d+)\\.\\w+$`));
    return m ? m[1] : '';
  };

  route('create', 5, async (b, uid) => {
    const q = txt(b.q, 140), type = b.type;
    if (!q || !['choice', 'multi', 'rank', 'rating', 'number', 'text'].includes(type)) throw httpErr(400, 'Add a question and pick a type');
    const picks = ['choice', 'multi', 'rank'].includes(type);
    const o = picks ? [...new Set((Array.isArray(b.o) ? b.o : []).map(v => txt(v, 60)).filter(Boolean))].slice(0, 10) : [];
    // match each picture to its option by name, so blank or repeated rows cannot shift pictures onto the wrong option
    const pics = o.map(name => { const i = b.o.findIndex(v => txt(v, 60) === name), url = String((Array.isArray(b.pics) && b.pics[i]) || '');
      if (url && !picId(url, uid)) throw httpErr(400, 'That picture was not accepted'); return url; });
    if (picks && o.length < 2) throw httpErr(400, 'Add at least 2 choices');
    const tags = o.map(name => txt(Array.isArray(b.tags) && b.tags[b.o.findIndex(v => txt(v, 60) === name)], 40));
    const cover = String(b.cover || '');
    if (cover && !picId(cover, uid)) throw httpErr(400, 'That picture was not accepted');
    const days = Math.min(Math.max(parseInt(b.days, 10) || 7, 1), 90);
    let res = ['vote', 'end', 'own'].includes(b.res) ? b.res : 'vote';
    const to = Array.isArray(b.to) ? b.to : null, has = k => !!to && to.includes(k);
    const spot = !to || has('spotlight'), community = has('community'), profile = has('profile'), live = has('live');
    if (community && !/^g[0-6]$/.test(b.room)) throw httpErr(400, 'Pick a community');
    if (has('group') && !b.gid) throw httpErr(400, 'Pick a group');
    if (to && !spot && !community && !profile && !live && !has('group')) throw httpErr(400, 'Pick where to share');
    const gid = !to || has('group') ? txt(b.gid, 60) : '', g = gid ? await member(gid, uid) : null;
    // only the host of a room that is live right now can put a poll in it (checked before anything is saved)
    const rooms = live ? (await fsdb().collection('rooms').where('hostId', '==', uid).where('status', '==', 'live').limit(1).get()).docs : [];
    if (live && !rooms.length) throw httpErr(409, 'Start your live room first, then share the poll to it');
    // a quiz has one correct choice; it stays on the server until the player has answered
    let quiz = {};
    if (b.purpose === 'Quiz') {
      const correct = o.indexOf(txt(b.answer, 60));
      if (type !== 'choice' || o.length < 2 || correct < 0) throw httpErr(400, 'A quiz needs "Pick one" or "Yes or no", at least two options and a correct answer');
      quiz = { correct }; res = 'vote';
    }
    const ref = await col().add({ ...quiz, by: uid, q, type, o, pics, tags, cover, res, gid, gpub: !!g && (to ? spot || community || profile || live : b.pub !== false), spot, profile, purpose: ['Opinion', 'Election', 'Research', 'Feedback', 'Quiz', 'Event'].includes(b.purpose) ? b.purpose : 'Opinion', gname: g ? g.data().name : '', unit: type === 'number' ? txt(b.unit, 12) : '', ends: Date.now() + days * 864e5,
      pub: spot && b.pub !== false, at: Date.now(), n: 0, c: type === 'rating' ? [0, 0, 0, 0, 0] : o.map(() => 0), vals: [], reports: [], createdAt: FV().serverTimestamp() });
    if (g || community || live) {
      const u = (await fsdb().collection('users').doc(uid).get()).data() || {};
      const msg = { by: uid, name: u.name || 'Member', at: Date.now(), reports: [], text: `📊 Poll: ${q}`, upoll: ref.id };
      if (g) await g.ref.collection('messages').add(msg);
      if (community) await fsdb().collection('hubRooms').doc(b.room).collection('posts').add(msg);
      if (live) await rooms[0].ref.collection('messages').add({ type: 'poll', upoll: ref.id, text: msg.text, from: uid, fromName: msg.name, createdAt: FV().serverTimestamp() });
    }
    return { ok: true };
  });

  // polls a person chose to show on their profile
  route('by-user', 30, async (b, uid) => {
    const who = String(b.uid || ''), hid = await hiddenFor(uid);
    if (!/^[\w-]{6,128}$/.test(who) || hid.has(who)) return { items: [] };
    const s = await col().where('by', '==', who).get();
    return { items: s.docs.filter(d => d.data().profile && visible(d.data(), uid, hid)).sort((x, y) => y.data().at - x.data().at).slice(0, 5).map(d => ({ id: d.id, q: d.data().q })) };
  });

  route('answer', 30, async (b, uid) => {
    if (String(b.id).startsWith('g.')) return groupAnswer(String(b.id), b.v, uid);
    const id = idOf(b.id), ref = col().doc(id), aref = ans().doc(`${id}_${uid}`);
    const first = await ref.get();
    if (!first.exists) throw httpErr(404, 'Poll not found');
    if (first.data().gid && !first.data().gpub) await member(first.data().gid, uid);
    // quiz players choose whether their name appears on the leaderboard
    const name = b.show === true && Number.isInteger(first.data().correct) ? txt(((await fsdb().collection('users').doc(uid).get()).data() || {}).name, 80) : '';
    return fsdb().runTransaction(async t => {
      const [ps, as] = await Promise.all([t.get(ref), t.get(aref)]);
      if (!ps.exists) throw httpErr(404, 'Poll not found');
      const p = ps.data(), old = as.exists ? as.data().v : null, int = (x, max) => Number.isInteger(x) && x >= 0 && x < max;
      if (p.ends && Date.now() > p.ends) throw httpErr(409, 'This poll has ended');
      if (as.exists) throw httpErr(409, 'You already voted');
      let v = b.v;
      const open = p.type === 'number' || p.type === 'text';
      if (p.type === 'multi' || p.type === 'rank') {
        v = [...new Set(Array.isArray(v) ? v : [])];
        if (!v.length || !v.every(i => int(i, p.o.length))) throw httpErr(400, 'Pick a choice');
        if (p.type === 'rank' && v.length !== p.o.length) throw httpErr(400, 'Rank every choice');
      }
      else if (p.type === 'number') { if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 1e12) throw httpErr(400, 'Enter a number'); }
      else if (p.type === 'text') { v = txt(v, 280); if (!v) throw httpErr(400, 'Write an answer'); }
      else if (!int(v, p.c.length)) throw httpErr(400, 'Pick a choice');
      const c = p.c.slice(), vals = (p.vals || []).slice();
      // ranking scores points: first place gets the most
      const add = (a, sign) => [].concat(a).forEach((i, k) => { c[i] += sign * (p.type === 'rank' ? p.o.length - k : 1); });
      if (open) {
        if (old !== null) { const i = vals.indexOf(old); if (i > -1) vals.splice(i, 1); }
        if (vals.length >= (p.type === 'text' ? 500 : 5000)) throw httpErr(409, 'This poll is full');
        vals.push(v);
      } else { if (old !== null) add(old, -1); add(v, 1); }
      const up = { c, vals, n: p.n + (old === null ? 1 : 0) };
      t.set(aref, { pid: id, uid, v, at: Date.now(), ...(Number.isInteger(p.correct) ? { ok: v === p.correct, name } : {}) });
      // running counters kept on the poll itself, so showing them costs no extra reads (days follow Lagos time)
      const day = Math.floor((Date.now() + 36e5) / 864e5), secs = Math.min(3600, Math.max(0, Math.round(Number(b.secs) || 0)));
      const counters = { day, dayN: p.day === day ? (p.dayN || 0) + 1 : 1, ...(Number.isInteger(p.correct) && secs ? { secs: (p.secs || 0) + secs, timed: (p.timed || 0) + 1 } : {}) };
      t.update(col().doc(id), counters); Object.assign(p, counters); t.update(ref, up);
      return view(id, { ...p, ...up }, uid, v);
    });
  });

  // quiz leaderboard: earliest correct answers first; only people who agreed are named
  route('board', 20, async (b, uid) => {
    const id = idOf(b.id), [s, a, hid] = await Promise.all([col().doc(id).get(), ans().doc(`${id}_${uid}`).get(), hiddenFor(uid)]);
    const p = s.exists ? s.data() : null;
    if (!p || !visible(p, uid, hid) || !Number.isInteger(p.correct)) throw httpErr(404, 'Quiz not found');
    if (p.gid && !p.gpub) await member(p.gid, uid);
    if (!a.exists && p.by !== uid && !(p.ends && Date.now() > p.ends)) throw httpErr(403, 'Answer the quiz first');
    const rows = (await ans().where('pid', '==', id).where('ok', '==', true).limit(500).get()).docs.map(d => d.data()).sort((x, y) => x.at - y.at);
    const me = rows.findIndex(r => r.uid === uid);
    return { players: p.n, right: p.c[p.correct], rank: me + 1,
      top: rows.map((r, i) => ({ rank: i + 1, name: r.name, you: r.uid === uid })).filter(r => (r.name || r.you) && !hid.has(rows[r.rank - 1].uid)).slice(0, 10) };
  });

  // turnout for a members-only group poll: how many of the group have voted
  route('turnout', 20, async (b, uid) => {
    const id = idOf(b.id), s = await col().doc(id).get(), p = s.exists ? s.data() : null;
    if (!p || !p.gid || p.gpub) return { members: 0 };
    return { members: (await member(p.gid, uid)).data().members.length };
  });

  // daily running totals for the trend graph; only for people who can already see the results, and from 30 votes
  route('trend', 20, async (b, uid) => {
    const id = idOf(b.id), [s, a, hid] = await Promise.all([col().doc(id).get(), ans().doc(`${id}_${uid}`).get(), hiddenFor(uid)]);
    if (!s.exists || !visible(s.data(), uid, hid)) throw httpErr(404, 'This poll is not available');
    const p = s.data();
    if (p.gid && !p.gpub) await member(p.gid, uid);
    if (p.type !== 'choice' || !view(id, p, uid, a.exists ? a.data().v : null).c || p.n < 30) return { days: [] };
    const rows = (await ans().where('pid', '==', id).limit(5000).get()).docs.map(d => d.data()).sort((x, y) => x.at - y.at);
    const c = p.o.map(() => 0), days = new Map();
    rows.forEach(r => { c[r.v]++; days.set(Math.floor(r.at / 864e5), c.slice()); });
    return { days: [...days].map(([d, c]) => ({ d, c })) };
  });

  const owned = async (id, uid) => { const s = await col().doc(idOf(id)).get(); if (!s.exists || s.data().by !== uid) throw httpErr(403, 'Only the creator can do that'); return s; };
  // export carries no names or user ids
  route('export', 6, async (b, uid) => {
    const s = await owned(b.id, uid), p = s.data(), a = await ans().where('pid', '==', s.id).limit(5000).get();
    return { q: p.q, rows: a.docs.map(d => ({ at: d.data().at, a: [].concat(d.data().v).map(v => p.type === 'number' || p.type === 'text' ? v : p.type === 'rating' ? v + 1 : p.o[v]).join(p.type === 'rank' ? ' > ' : '; ') })) };
  });
  const wipe = async refs => { for (let i = 0; i < refs.length; i += 400) { const w = fsdb().batch(); refs.slice(i, i + 400).forEach(r => w.delete(r)); await w.commit(); } };
  const remove = async s => {
    await Promise.all([s.data().cover || '', ...(s.data().pics || [])].map(u => picId(u, s.data().by)).filter(Boolean).map(id => cloudinary.uploader.destroy(id).catch(e => console.warn('poll picture', e.message))));
    return wipe([...(await ans().where('pid', '==', s.id).get()).docs.map(d => d.ref), s.ref]); };
  route('delete', 10, async (b, uid) => { await remove(await owned(b.id, uid)); return { ok: true }; });
  route('report', 10, async (b, uid) => {
    if (String(b.id).startsWith('g.')) {
      const { g, ref, x } = await openGroupPoll(String(b.id), uid);
      await ref.update({ reports: FV().arrayUnion(uid) });
      // same moderation record as a report made inside the group
      await fsdb().collection('groupReports').doc(`${g.id}_${ref.id}`).set({ g: g.id, m: ref.id, by: x.by, name: x.name, text: x.poll.q, kind: x.poll.pic ? 'photo' : '', url: (x.poll.pic && x.poll.pic.url) || '', reports: FV().arrayUnion(uid) }, { merge: true });
      return { ok: true };
    }
    await col().doc(idOf(b.id)).update({ reports: FV().arrayUnion(uid) }); return { ok: true }; });

  // account deletion: the person's polls and answers (old totals stay as anonymous counts)
  return { purge: async uid => {
    recent.at = 0;
    for (const s of (await col().where('by', '==', uid).get()).docs) await remove(s);
    await wipe((await ans().where('uid', '==', uid).get()).docs.map(d => d.ref));
  } };
};