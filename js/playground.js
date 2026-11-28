// Playground: a simulated Linux shell on a fake filesystem, a Docker CLI simulator and a chmod calculator.
// Everything runs in the browser; nothing touches a real machine.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TOOLS = [['linux', 'Linux terminal'], ['docker', 'Docker simulator'], ['chmod', 'chmod calculator']];

export function renderPlayground(view, tool = 'linux') {
  if (!TOOLS.some(t => t[0] === tool)) tool = 'linux';
  view.innerHTML = `<div class="page"><h1 style="font-size:30px">Playground</h1>
    <p class="note">Practise on a pretend server that lives entirely in your browser. Break anything you like; reload the page to start fresh.</p>
    <div class="ptabs">${TOOLS.map(([id, t]) => `<a class="btn ${id === tool ? 'on' : ''}" href="#/playground/${id}">${t}</a>`).join('')}</div>
    <div id="tool"></div></div>`;
  ({ linux, docker, chmod: chmodCalc })[tool](view.querySelector('#tool'));
}

/* ---------- shared terminal widget ---------- */
function terminal(el, { prompt, run, intro, tips, complete }) {
  el.innerHTML = `<div class="tool"><div class="card ctl"><label>TRY THESE</label>
      <div style="display:flex;flex-direction:column;gap:6px">${tips.map(([t, c]) => `<button class="btn" data-c="${esc(c)}" style="justify-content:flex-start;text-align:left;flex-wrap:wrap"><code style="white-space:normal">${esc(c)}</code><span class="note" style="margin-left:auto;padding-left:8px">${esc(t)}</span></button>`).join('')}</div>
      <p class="note">Type <code>help</code> for all commands. ↑/↓ = history, Tab = complete, <code>clear</code> clears the screen.</p></div>
    <div class="card out"><div class="term" style="background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:12px 14px;height:480px;overflow:auto;font:13px/1.55 'IBM Plex Mono';cursor:text">
      <pre class="tout" style="margin:0;white-space:pre-wrap;word-break:break-word;font:inherit"></pre>
      <div style="display:flex;gap:8px"><span class="tp" style="color:var(--acc);white-space:nowrap"></span><input class="tin" aria-label="terminal input" spellcheck="false" autocomplete="off" style="flex:1;background:transparent;border:0;outline:0;color:var(--text);font:inherit;padding:0"></div></div></div></div>`;
  const out = el.querySelector('.tout'), inp = el.querySelector('.tin'), box = el.querySelector('.term'), tp = el.querySelector('.tp');
  const hist = []; let hi = 0;
  const print = (s, cls) => { const span = document.createElement('span'); if (cls) span.style.color = `var(--${cls})`; span.textContent = s + '\n'; out.appendChild(span); };
  const setPrompt = () => { tp.textContent = prompt(); };
  const exec = line => {
    print(prompt() + ' ' + line, 'muted');
    if (line.trim()) { hist.push(line); hi = hist.length; }
    if (line.trim() === 'clear') { out.textContent = ''; setPrompt(); return; }
    const r = run(line.trim()) || {};
    if (r.out) print(String(r.out).replace(/\n$/, ''));
    if (r.err) print(r.err.replace(/\n$/, ''), 'bad');
    if (r.note) print('ⓘ ' + r.note, 'acc2');
    setPrompt(); box.scrollTop = box.scrollHeight;
  };
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { exec(inp.value); inp.value = ''; }
    else if (e.key === 'ArrowUp') { if (hi > 0) inp.value = hist[--hi]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { if (hi < hist.length - 1) inp.value = hist[++hi]; else { hi = hist.length; inp.value = ''; } e.preventDefault(); }
    else if (e.key === 'Tab') { e.preventDefault(); const c = complete && complete(inp.value); if (c) inp.value = c; }
  });
  box.addEventListener('click', () => { if (!getSelection().toString()) inp.focus(); });
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { exec(b.dataset.c); inp.focus(); });
  print(intro, 'muted'); setPrompt();
}
const words = s => (s.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(w => w.replace(/^(["'])(.*)\1$/, '$2'));

/* ---------- fake Linux machine ---------- */
const USERS = { root: { uid: 0, groups: ['root'] }, asha: { uid: 1001, groups: ['asha', 'sudo', 'deploy'] }, ravi: { uid: 1002, groups: ['ravi', 'deploy'] }, api: { uid: 998, groups: ['api'] }, 'www-data': { uid: 33, groups: ['www-data'] } };
const ACCESS_LOG = [['203.0.113.7', '12', 'GET /health', 200, 15], ['198.51.100.4', '13', 'POST /orders', 201, 220], ['203.0.113.7', '15', 'GET /orders/9f3', 500, 87], ['192.0.2.44', '16', 'GET /orders', 200, 1840], ['198.51.100.4', '19', 'POST /payments', 500, 91], ['203.0.113.9', '21', 'GET /health', 200, 15]]
  .map(([ip, s, req, st, b]) => `${ip} - - [28/Nov/2026:10:01:${s} +0000] "${req} HTTP/1.1" ${st} ${b}`).join('\n');
const F = (owner, group, mode, content) => ({ t: 'f', owner, group, mode, content });
const D = (owner, group, mode, kids) => ({ t: 'd', owner, group, mode, kids });
const freshFS = () => D('root', 'root', '755', {
  etc: D('root', 'root', '755', {
    hostname: F('root', 'root', '644', 'web-01'),
    'os-release': F('root', 'root', '644', 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION_CODENAME=noble'),
    passwd: F('root', 'root', '644', 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33::/var/www:/usr/sbin/nologin\napi:x:998:998::/srv/app:/usr/sbin/nologin\nasha:x:1001:1001:Asha Rao:/home/asha:/bin/bash\nravi:x:1002:1002:Ravi K:/home/ravi:/bin/bash'),
    shadow: F('root', 'shadow', '640', 'root:*:19700:0:99999:7:::\nasha:$y$j9T$…:19700:0:99999:7:::'),
    group: F('root', 'root', '644', 'root:x:0:\nadm:x:4:\nsudo:x:27:asha\ndeploy:x:1050:asha,ravi\napi:x:998:'),
  }),
  home: D('root', 'root', '755', {
    asha: D('asha', 'asha', '750', { 'notes.txt': F('asha', 'asha', '644', 'TODO\n- rotate the DB password\n- make /srv/app/.env 640 root:api\n- write api.service'), '.bashrc': F('asha', 'asha', '644', 'alias ll="ls -la"\nexport EDITOR=nano') }),
    ravi: D('ravi', 'ravi', '700', { 'plans.txt': F('ravi', 'ravi', '600', 'surprise party for Asha on Friday') }),
  }),
  root: D('root', 'root', '700', {}),
  srv: D('root', 'root', '755', { app: D('root', 'deploy', '2775', {
    '.env': F('asha', 'deploy', '644', 'DATABASE_URL=postgresql://orders:S3cret@localhost:5432/orders\nPAYMENT_API_KEY=pk_live_9x2…'),
    'main.py': F('asha', 'deploy', '664', 'from fastapi import FastAPI\napp = FastAPI()\n\n@app.get("/health")\ndef health():\n    return {"status": "ok"}'),
    'deploy.sh': F('asha', 'deploy', '775', '#!/usr/bin/env bash\nset -euo pipefail\necho "deploying…"'),
  }) }),
  var: D('root', 'root', '755', { log: D('root', 'root', '755', {
    syslog: F('root', 'adm', '640', 'Nov 28 10:00:01 web-01 systemd[1]: Started api.service - Orders API.\nNov 28 10:01:15 web-01 api[4188]: ERROR payment 9f3 failed: DB timeout after 5 s\nNov 28 10:02:00 web-01 CRON[5120]: (root) CMD (/usr/local/bin/backup.sh)'),
    nginx: D('root', 'adm', '755', { 'access.log': F('www-data', 'adm', '640', ACCESS_LOG) }),
  }) }),
  tmp: D('root', 'root', '1777', { 'build.lock': F('ravi', 'ravi', '644', 'locked by ravi') }),
});
const freshProcs = () => [
  { pid: 1, user: 'root', cmd: '/sbin/init (systemd)', term: 'pid1' },
  { pid: 612, user: 'root', cmd: 'sshd: /usr/sbin/sshd -D', term: 'ok' },
  { pid: 812, user: 'postgres', cmd: 'postgres -D /var/lib/postgresql/16/main', term: 'ok' },
  { pid: 4120, user: 'asha', cmd: '-bash', term: 'ok' },
  { pid: 4188, user: 'api', cmd: 'uvicorn app:app --host 127.0.0.1 --port 8000', term: 'graceful' },
  { pid: 4301, user: 'asha', cmd: 'python stuck_job.py', term: 'ignore' },
];

function linux(el) {
  let fs = freshFS(), procs = freshProcs(), cwd = '/home/asha', me = 'asha';
  const HOME = { asha: '/home/asha', ravi: '/home/ravi', root: '/root' };
  const norm = p => { const st = []; for (const x of (p.startsWith('/') ? p : cwd + '/' + p).split('/')) { if (!x || x === '.') continue; if (x === '..') st.pop(); else st.push(x); } return '/' + st.join('/'); };
  const resolve = p => norm((p || '.').replace(/^~(?=\/|$)/, HOME[me] || '/'));
  const get = path => { let n = fs; for (const x of path.split('/').filter(Boolean)) { if (n.t !== 'd' || !n.kids[x]) return null; n = n.kids[x]; } return n; };
  const parentOf = path => { const i = path.lastIndexOf('/'); return [path.slice(0, i) || '/', path.slice(i + 1)]; };
  const triplet = (n, who) => { const u = USERS[who] || { groups: [] }; const m = n.mode.slice(-3); return n.owner === who ? m[0] : u.groups.includes(n.group) ? m[1] : m[2]; };
  const can = (n, bit, who = me) => who === 'root' || (+triplet(n, who) & bit) !== 0;
  const canWalk = (path, who = me) => { let n = fs; for (const x of path.split('/').filter(Boolean).slice(0, -1)) { n = n.kids && n.kids[x]; if (!n || !can(n, 1, who)) return false; } return true; };
  const rwx = n => { const m = n.mode.slice(-3), s = n.mode.length === 4 ? n.mode[0] : '0'; let str = [...m].map(c => { const v = +c; return (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (v & 1 ? 'x' : '-'); }).join(''); if (s === '2') str = str.slice(0, 5) + (str[5] === 'x' ? 's' : 'S') + str.slice(6); if (s === '1') str = str.slice(0, 8) + (str[8] === 'x' ? 't' : 'T'); return (n.t === 'd' ? 'd' : '-') + str; };
  const deny = (cmd, p) => ({ err: `${cmd}: ${p}: Permission denied`, note: `You are ${me} (groups: ${USERS[me].groups.join(',')}). Check ls -l on the file and every directory on its path, or use sudo if this is admin work.` });
  const readFile = (cmd, p) => { const path = resolve(p); const n = get(path); if (!n) return { err: `${cmd}: ${p}: No such file or directory` }; if (!canWalk(path)) return deny(cmd, p); if (n.t === 'd') return { err: `${cmd}: ${p}: Is a directory` }; if (!can(n, 4)) return deny(cmd, p); return { text: n.content }; };
  const writeFile = (cmd, p, text, append) => {
    const path = resolve(p); const [dir, name] = parentOf(path); const dn = get(dir); if (!dn || dn.t !== 'd') return { err: `${cmd}: ${p}: No such file or directory` };
    const n = dn.kids[name];
    if (n) { if (n.t === 'd') return { err: `${cmd}: ${p}: Is a directory` }; if (!canWalk(path) || !can(n, 2)) return deny(cmd, p); n.content = append && n.content ? n.content + '\n' + text : text; return {}; }
    if (!canWalk(path) || !can(dn, 2) || !can(dn, 1)) return deny(cmd, p);
    dn.kids[name] = F(me, dn.mode.length === 4 && dn.mode[0] === '2' ? dn.group : USERS[me].groups[0], '644', text); return {};
  };
  const fileArg = (args, cmd) => { const file = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '-n'); return file ? readFile(cmd, file) : null; };
  const FILTERS = {
    grep: (args, input) => { let inv = false, cnt = false, ci = false; const a = args.filter(x => { if (/^-[vci]+$/.test(x)) { inv ||= x.includes('v'); cnt ||= x.includes('c'); ci ||= x.includes('i'); return false; } return true; }); if (a[0] === undefined) return { err: 'usage: grep [-vci] PATTERN [FILE]' }; let text = input; if (a[1]) { const r = readFile('grep', a[1]); if (r.err) return r; text = r.text; } const re = new RegExp(a[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ci ? 'i' : ''); const lines = (text || '').split('\n').filter(l => l && re.test(l) !== inv); return { out: cnt ? String(lines.length) : lines.join('\n') }; },
    wc: (args, input) => { const r = fileArg(args, 'wc'); if (r && r.err) return r; const text = r ? r.text : input; const lines = text ? text.split('\n').filter((l, i, arr) => l || i < arr.length - 1).length : 0; return { out: args.includes('-l') ? String(lines) : `${lines} ${text.split(/\s+/).filter(Boolean).length} ${text.length}` }; },
    head: (args, input) => { const n = +(args[args.indexOf('-n') + 1]) || 10; const r = fileArg(args, 'head'); if (r && r.err) return r; return { out: (r ? r.text : input).split('\n').slice(0, n).join('\n') }; },
    tail: (args, input) => { const n = +(args[args.indexOf('-n') + 1]) || 10; const r = fileArg(args, 'tail'); if (r && r.err) return r; return { out: (r ? r.text : input).split('\n').slice(-n).join('\n') }; },
    sort: (args, input) => { const lines = input.split('\n').filter(Boolean); if (args.some(a => a.includes('n'))) lines.sort((a, b) => parseFloat(a) - parseFloat(b)); else lines.sort(); if (args.some(a => a.includes('r'))) lines.reverse(); return { out: lines.join('\n') }; },
    uniq: (args, input) => { const res = []; for (const l of input.split('\n').filter(Boolean)) { const last = res[res.length - 1]; if (last && last[1] === l) last[0]++; else res.push([1, l]); } return { out: res.map(([c, l]) => args.includes('-c') ? `${String(c).padStart(7)} ${l}` : l).join('\n') }; },
    awk: (args, input) => { const m = args.join(' ').match(/\{\s*print\s+\$(\d+)\s*\}/); if (!m) return { err: 'this awk only supports: awk \'{print $N}\' [FILE]' }; const last = args[args.length - 1]; let text = input; if (last && !/[{}]/.test(last)) { const r = readFile('awk', last); if (r.err) return r; text = r.text; } return { out: text.split('\n').filter(Boolean).map(l => l.split(/\s+/)[+m[1] - 1] || '').join('\n') }; },
  };
  const HELP = 'Files:     pwd · cd · ls [-l] [-a] [-d] · cat · head · tail · touch · mkdir · rm [-r] · echo TEXT [> FILE | >> FILE]\nText:      grep [-vci] · wc [-l] · sort [-rn] · uniq [-c] · awk \'{print $N}\'   (pipes work: a | b | c)\nAccess:    whoami · id [USER] · groups · chmod MODE FILE · chown USER[:GROUP] FILE · chgrp · sudo CMD · su - USER · exit\nProcesses: ps aux · pgrep [-a] NAME · kill [-TERM|-9|-HUP] PID\nOther:     uname -a · hostname · reset · clear';
  const cmd1 = (argv, input) => {
    const [c, ...a] = argv;
    switch (c) {
      case 'help': return { out: HELP };
      case 'pwd': return { out: cwd };
      case 'whoami': return { out: me };
      case 'hostname': return { out: 'web-01' };
      case 'uname': return { out: a.includes('-a') ? 'Linux web-01 6.8.0-49-generic #49-Ubuntu SMP x86_64 GNU/Linux' : 'Linux' };
      case 'id': { const u = a[0] || me; const x = USERS[u]; if (!x) return { err: `id: '${u}': no such user` }; return { out: `uid=${x.uid}(${u}) gid=${x.uid}(${x.groups[0]}) groups=${x.groups.join(',')}` }; }
      case 'groups': return { out: USERS[me].groups.join(' ') };
      case 'echo': return { out: a.join(' ') };
      case 'cd': { const path = resolve(a[0] || '~'); const n = get(path); if (!n) return { err: `cd: ${a[0]}: No such file or directory` }; if (n.t !== 'd') return { err: `cd: ${a[0]}: Not a directory` }; if (!canWalk(path + '/x')) return deny('cd', a[0]); cwd = path; return {}; }
      case 'ls': case 'll': {
        const long = c === 'll' || a.some(x => /^-\w*l/.test(x)), all = c === 'll' || a.some(x => /^-\w*a/.test(x)), self = a.some(x => /^-\w*d/.test(x)); const target = a.find(x => !x.startsWith('-')) || '.';
        const path = resolve(target); const n = get(path); if (!n) return { err: `ls: cannot access '${target}': No such file or directory` };
        if (!canWalk(path)) return deny('ls', target);
        const row = (name, x) => long ? `${rwx(x)} 1 ${x.owner.padEnd(8)} ${x.group.padEnd(8)} ${String(x.t === 'd' ? 4096 : x.content.length).padStart(5)} Nov 28 10:04 ${name}` : name + (x.t === 'd' ? '/' : '');
        if (n.t === 'f' || self) return { out: row(target, n) };
        if (!can(n, 4)) return deny('ls', `cannot open directory '${target}'`);
        const names = Object.keys(n.kids).filter(k => all || !k.startsWith('.')).sort();
        const rows = names.map(k => row(k, n.kids[k])); if (long && all) rows.unshift(row('.', n));
        return { out: rows.join(long ? '\n' : '  ') || (long ? 'total 0' : '') };
      }
      case 'cat': { if (!a.length) return { out: input }; const parts = []; for (const p of a) { const r = readFile('cat', p); if (r.err) return { out: parts.join('\n'), err: r.err, note: r.note }; parts.push(r.text); } return { out: parts.join('\n') }; }
      case 'touch': { if (!a[0]) return { err: 'touch: missing file operand' }; if (get(resolve(a[0]))) return {}; return writeFile('touch', a[0], '', false); }
      case 'mkdir': { const name = a.find(x => !x.startsWith('-')); if (!name) return { err: 'mkdir: missing operand' }; const path = resolve(name); if (get(path)) return { err: `mkdir: cannot create directory '${name}': File exists` }; const [dir, base] = parentOf(path); const dn = get(dir); if (!dn) return { err: `mkdir: cannot create directory '${name}': No such file or directory` }; if (!canWalk(path) || !can(dn, 2)) return deny('mkdir', `cannot create directory '${name}'`); dn.kids[base] = D(me, USERS[me].groups[0], '755', {}); return {}; }
      case 'rm': {
        const name = a.find(x => !x.startsWith('-')); if (!name) return { err: 'rm: missing operand' }; const path = resolve(name); const n = get(path);
        if (path === '/') return { err: 'rm: it is dangerous to operate recursively on \'/\'', note: 'Good thing you tried that here and not on a real server.' };
        if (!n) return { err: `rm: cannot remove '${name}': No such file or directory` }; if (n.t === 'd' && !a.some(x => /^-\w*r/.test(x))) return { err: `rm: cannot remove '${name}': Is a directory` };
        const [dir, base] = parentOf(path); const dn = get(dir); if (!canWalk(path) || !can(dn, 2)) return deny('rm', `cannot remove '${name}'`);
        if (dn.mode.length === 4 && dn.mode[0] === '1' && me !== 'root' && n.owner !== me && dn.owner !== me) return { err: `rm: cannot remove '${name}': Operation not permitted`, note: 'Sticky bit (the t in drwxrwxrwt): in /tmp only a file’s owner may delete it.' };
        const note = n.t === 'f' && !can(n, 2) ? 'You deleted a file you could not write: deleting needs w on the directory, not on the file.' : ''; delete dn.kids[base]; return { note };
      }
      case 'chmod': {
        const [mode, name] = a.filter(x => x !== '-R'); if (!mode || !name) return { err: 'usage: chmod MODE FILE   e.g. chmod 640 .env  or  chmod o-r .env' };
        const n = get(resolve(name)); if (!n) return { err: `chmod: cannot access '${name}': No such file or directory` };
        if (me !== 'root' && n.owner !== me) return { err: `chmod: changing permissions of '${name}': Operation not permitted`, note: `Only the owner (${n.owner}) or root can chmod it.` };
        if (/^[0-7]{3,4}$/.test(mode)) n.mode = mode.length === 4 ? mode.replace(/^0/, '') : (n.mode.length === 4 ? n.mode[0] + mode : mode);
        else {
          const m = mode.match(/^([ugoa]*)([+\-=])([rwxs]*)$/); if (!m) return { err: `chmod: invalid mode: '${mode}'` };
          const dg = n.mode.slice(-3).split('').map(Number), who = (m[1] || 'a').replace('a', 'ugo'), bits = [...m[3]].reduce((s, ch) => s | ({ r: 4, w: 2, x: 1, s: 0 })[ch], 0);
          ['u', 'g', 'o'].forEach((w, i) => { if (who.includes(w)) dg[i] = m[2] === '+' ? dg[i] | bits : m[2] === '-' ? dg[i] & ~bits : bits; });
          let sp = n.mode.length === 4 ? n.mode[0] : ''; if (m[3].includes('s') && who.includes('g')) sp = m[2] === '-' ? '' : '2';
          n.mode = sp + dg.join('');
        }
        return { note: `${name} is now ${rwx(n)} (${n.mode})` };
      }
      case 'chown': case 'chgrp': {
        const [spec, name] = a.filter(x => x !== '-R'); if (!spec || !name) return { err: `usage: ${c} ${c === 'chown' ? 'USER[:GROUP]' : 'GROUP'} FILE` };
        const n = get(resolve(name)); if (!n) return { err: `${c}: cannot access '${name}': No such file or directory` };
        const [u, g] = c === 'chgrp' ? [null, spec] : spec.split(':');
        if (u && !USERS[u]) return { err: `chown: invalid user: '${u}'` };
        if (me !== 'root' && u && u !== n.owner) return { err: `chown: changing ownership of '${name}': Operation not permitted`, note: 'Only root can give a file to another user. Try: sudo chown …' };
        if (me !== 'root' && g && !USERS[me].groups.includes(g)) return { err: `${c}: changing group of '${name}': Operation not permitted`, note: `You can only switch to a group you belong to (${USERS[me].groups.join(', ')}).` };
        if (u) n.owner = u; if (g) n.group = g; return { note: `${name} → ${n.owner}:${n.group}` };
      }
      case 'ps': return { out: 'USER        PID STAT COMMAND\n' + procs.map(p => `${p.user.padEnd(9)} ${String(p.pid).padStart(5)} S    ${p.cmd}`).join('\n') };
      case 'pgrep': { const pat = a.filter(x => !x.startsWith('-'))[0] || ''; return { out: procs.filter(p => p.cmd.includes(pat)).map(p => a.includes('-a') ? `${p.pid} ${p.cmd}` : p.pid).join('\n') }; }
      case 'kill': {
        let sig = 'TERM'; const rest = [];
        for (const x of a) { if (/^-(9|KILL|SIGKILL)$/i.test(x)) sig = 'KILL'; else if (/^-(15|TERM|SIGTERM)$/i.test(x)) sig = 'TERM'; else if (/^-(1|HUP|SIGHUP)$/i.test(x)) sig = 'HUP'; else if (x === '-l') return { out: ' 1) SIGHUP   2) SIGINT   9) SIGKILL  15) SIGTERM  19) SIGSTOP' }; else rest.push(x); }
        const pid = +rest[0]; const p = procs.find(x => x.pid === pid); if (!p) return { err: `kill: (${rest[0] || '?'}) - No such process` };
        if (me !== 'root' && p.user !== me) return { err: `kill: (${pid}) - Operation not permitted`, note: `PID ${pid} belongs to ${p.user}. Only its owner or root may signal it (try sudo kill ${pid}).` };
        if (p.term === 'pid1') return { note: 'PID 1 ignores signals it has no handler for. (On a real machine, please don’t.)' };
        if (sig === 'HUP') return { note: `${p.cmd.split(' ')[0]} got SIGHUP; many daemons reload their config on HUP.` };
        if (sig === 'TERM' && p.term === 'ignore') return { note: `PID ${pid} ignored SIGTERM and is still running (check ps). It is stuck with no handler; kill -9 ${pid} is the last resort.` };
        procs = procs.filter(x => x !== p);
        return { note: sig === 'KILL' ? `PID ${pid} was SIGKILLed instantly: no cleanup ran.${p.term === 'graceful' ? ' Its in-flight requests were dropped! Plain kill (SIGTERM) would have let it finish them.' : ''}` : `PID ${pid} received SIGTERM${p.term === 'graceful' ? ', finished its in-flight requests and exited cleanly (code 0).' : ' and exited.'}` };
      }
      case 'reset': fs = freshFS(); procs = freshProcs(); cwd = '/home/asha'; me = 'asha'; return { note: 'Machine reset to its initial state.' };
      case 'su': {
        const u = a.filter(x => x !== '-')[0] || 'root';
        if (!USERS[u]) return { err: `su: user ${u} does not exist` };
        if (u === 'api' || u === 'www-data') return { err: 'This account is currently not available.', note: 'Service accounts use /usr/sbin/nologin on purpose: nobody logs in as them.' };
        if (me === 'root') { me = u; cwd = HOME[u] || '/'; return {}; }
        if (u === me) return {};
        return { err: 'su: Authentication failure', note: u === 'root' ? 'The root password is locked. Use sudo for admin commands.' : `You do not know ${u}’s password (good). An admin could use: sudo su - ${u}` };
      }
      case 'exit': case 'logout': if (me !== 'asha') { me = 'asha'; cwd = '/home/asha'; return {}; } return { note: 'This is your own login session; nothing to exit.' };
      default: return { err: `${c}: command not found`, note: 'Type help to see what this machine knows.' };
    }
  };
  const run = line => {
    if (!line) return {};
    let sudo = false;
    if (/^sudo\s/.test(line)) {
      if (!USERS[me].groups.includes('sudo') && me !== 'root') return { err: `${me} is not in the sudoers file. This incident will be reported.` };
      sudo = true; line = line.replace(/^sudo\s+/, '');
      if (/^(su|-i)\b/.test(line)) { const u = words(line).filter(x => !['su', '-', '-i'].includes(x))[0] || 'root'; if (!USERS[u]) return { err: `su: user ${u} does not exist` }; me = u; cwd = HOME[u] || '/'; return { note: u === 'root' ? 'You are root now: nothing is checked any more. Type exit when done.' : '' }; }
    }
    const prev = me; if (sudo) me = 'root';
    try {
      let redirect = null; const m = line.match(/\s(>>?)\s*(\S+)\s*$/); if (m) { redirect = [m[1], m[2]]; line = line.slice(0, m.index); }
      const stages = line.split(/\s\|\s/); let input = '', res = {};
      for (const [i, st] of stages.entries()) {
        let argv = words(st); let stSudo = false;
        if (i > 0 && argv[0] === 'sudo') { argv = argv.slice(1); stSudo = true; }
        if (i > 0 && !FILTERS[argv[0]] && argv[0] !== 'cat' && argv[0] !== 'tee') return { err: `this shell can pipe into grep, wc, head, tail, sort, uniq, awk and tee (not ${argv[0]})` };
        if (argv[0] === 'tee') { const p2 = me; if (stSudo) me = 'root'; const w = writeFile('tee', argv.slice(1).filter(x => x !== '-a')[0] || '/dev/null', input, argv.includes('-a')); me = p2; if (w.err) return w; res = { out: input, note: stSudo ? 'tee ran as root and wrote the file: this is the correct way to write root-owned files with sudo.' : '' }; continue; }
        res = FILTERS[argv[0]] ? FILTERS[argv[0]](argv.slice(1), input) : cmd1(argv, input);
        if (res.err) return res; input = res.out || '';
      }
      if (redirect) {
        me = prev; // the redirection is performed by YOUR shell, before sudo runs
        const w = writeFile('bash', redirect[1], res.out || '', redirect[0] === '>>');
        if (w.err) return { ...w, note: sudo ? 'sudo elevated the command, but the > redirection is done by your own (unprivileged) shell. Use: echo … | sudo tee FILE' : w.note };
        return { note: res.note };
      }
      return res;
    } finally { if (sudo) me = prev; }
  };
  const complete = v => { const parts = v.split(' '); const last = parts.pop(); const dirPart = last.includes('/') ? last.slice(0, last.lastIndexOf('/') + 1) : ''; const n = get(resolve(dirPart || '.')); if (!n || n.t !== 'd') return null; const opts = Object.keys(n.kids).filter(k => k.startsWith(last.slice(dirPart.length))); if (opts.length !== 1) return null; return [...parts, dirPart + opts[0] + (n.kids[opts[0]].t === 'd' ? '/' : '')].join(' '); };
  terminal(el, {
    prompt: () => `${me}@web-01:${HOME[me] && cwd.startsWith(HOME[me]) ? '~' + cwd.slice(HOME[me].length) : cwd}${me === 'root' ? '#' : '$'}`,
    run, complete,
    intro: 'Ubuntu 24.04 (simulated) on web-01. You are asha, a member of the sudo and deploy groups.\nMission: the secrets file /srv/app/.env is readable by every account. Find it, fix it, then explore.',
    tips: [['find the leak', 'ls -la /srv/app'], ['you own it', 'cat /srv/app/.env'], ['lock it down', 'chmod 640 /srv/app/.env'], ['give it to api', 'chown root:api /srv/app/.env'], ['as admin', 'sudo chown root:api /srv/app/.env'], ['private home?', 'ls /home/ravi'], ['count 500s', 'grep " 500 " /var/log/nginx/access.log | wc -l'], ['with sudo', 'sudo grep " 500 " /var/log/nginx/access.log | wc -l'], ['by status', "sudo awk '{print $9}' /var/log/nginx/access.log | sort | uniq -c | sort -rn"], ['processes', 'ps aux'], ['stop politely', 'sudo kill 4188'], ['stuck job', 'kill 4301'], ['sudo + >', 'sudo echo vm.swappiness=10 > /etc/sysctl.conf'], ['the fix', 'echo vm.swappiness=10 | sudo tee /etc/sysctl.conf']],
  });
}

/* ---------- Docker CLI simulator ---------- */
const IMAGES = {
  'nginx:1.27': { size: '192MB', port: 80, user: 'root', pid1: 'nginx: master process', logs: ['/docker-entrypoint.sh: Configuration complete; ready for start up', 'nginx/1.27.3: start worker processes'] },
  'postgres:16': { size: '438MB', port: 5432, user: 'postgres', pid1: 'postgres', need: 'POSTGRES_PASSWORD', fail: 'Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the superuser.', logs: ['PostgreSQL init process complete; ready for start up.', 'LOG:  database system is ready to accept connections'] },
  'redis:7': { size: '117MB', port: 6379, user: 'redis', pid1: 'redis-server *:6379', logs: ['* Ready to accept connections tcp'] },
  'ghcr.io/acme/orders-api:1.5': { size: '165MB', port: 8000, user: 'app', pid1: 'uvicorn app.main:app --host 0.0.0.0', need: 'DATABASE_URL', fail: 'ConfigError: DATABASE_URL is required (set it in the environment)', logs: ['INFO:     Started server process [1]', 'INFO:     Uvicorn running on http://0.0.0.0:8000'] },
  'acme/legacy-worker:0.9': { size: '1.1GB', user: 'root', pid1: '/bin/sh -c python worker.py', ignore: true, logs: ['worker started (shell-form CMD: sh is PID 1)'] },
  'alpine:3.20': { size: '7.8MB', oneshot: true },
  'ubuntu:24.04': { size: '78MB', oneshot: true },
  'hello-world:latest': { size: '13kB', oneshot: true, out: 'Hello from Docker!\nThis message shows that your installation appears to be working correctly.' },
};
const imageRef = n => { if (!n) return null; if (IMAGES[n]) return n; const [repo, tag] = n.split(':'); return Object.keys(IMAGES).find(k => { const [kr, kt] = k.split(':'); return (kr === repo || kr.split('/').pop() === repo) && (!tag || kt === tag); }) || null; };

function docker(el) {
  const st = { images: new Set(['nginx:1.27', 'alpine:3.20']), ctrs: [], vols: new Set(), nets: new Set(['bridge', 'host', 'none']), n: 0 };
  const hex = () => Array.from({ length: 12 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
  const NAMES = ['brave_turing', 'quiet_lovelace', 'eager_hopper', 'calm_ritchie', 'bold_torvalds', 'happy_hamilton'];
  const find = ref => ref && st.ctrs.find(c => c.name === ref || c.id.startsWith(ref));
  const ago = t => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} seconds` : `${Math.round(s / 60)} minutes`; };
  const status = c => c.state === 'running' ? `Up ${ago(c.t)}` : c.state === 'restarting' ? 'Restarting (1) 2 seconds ago' : `Exited (${c.exit}) ${ago(c.t)} ago`;
  const hostPort = p => { const x = p.split(':'); return x.length >= 2 ? x[x.length - 2] : null; };
  const parseRun = args => {
    const o = { env: {}, ports: [], vols: [], rm: false, d: false, name: null, restart: 'no', net: 'bridge' }; let i = 0;
    for (; i < args.length; i++) {
      const x = args[i];
      if (['-d', '--detach'].includes(x)) o.d = true; else if (x === '--rm') o.rm = true;
      else if (['-it', '-ti', '-i', '-t', '--init', '--read-only'].includes(x)) { /* accepted */ }
      else if (x === '--name') o.name = args[++i]; else if (['-p', '--publish'].includes(x)) o.ports.push(args[++i]);
      else if (['-e', '--env'].includes(x)) { const [k, ...v] = (args[++i] || '').split('='); o.env[k] = v.join('='); }
      else if (['-v', '--volume'].includes(x)) o.vols.push(args[++i]); else if (x === '--restart') o.restart = args[++i]; else if (x === '--network') o.net = args[++i];
      else if (['--user', '-u', '--memory', '--cpus', '--env-file', '--tmpfs'].includes(x)) i++;
      else if (x.startsWith('-')) return { err: `unknown flag: ${x}` }; else break;
    }
    o.image = args[i]; o.cmd = args.slice(i + 1); return o;
  };
  const run = line => {
    const argv = words(line); if (!argv.length) return {};
    if (argv[0] === 'help') return { out: 'docker run [-d] [--rm] [--name N] [-p HOST:CTR] [-e K=V] [-v VOL:/path] [--restart POLICY] [--network NET] IMAGE [CMD]\ndocker ps [-a] · images · pull IMAGE · logs NAME · exec NAME CMD (env, ps, id, hostname) · inspect NAME\ndocker stop NAME · kill NAME · start NAME · restart NAME · rm [-f] NAME · rmi IMAGE\ndocker volume ls | create NAME | rm NAME · network ls | create NAME · system df · system prune · reset\nImages: nginx:1.27  postgres:16  redis:7  ghcr.io/acme/orders-api:1.5  acme/legacy-worker:0.9  alpine:3.20  ubuntu:24.04  hello-world' };
    if (argv[0] === 'reset') { st.images = new Set(['nginx:1.27', 'alpine:3.20']); st.ctrs = []; st.vols.clear(); return { note: 'Docker state reset.' }; }
    if (argv[0] !== 'docker') return { err: `${argv[0]}: command not found`, note: 'Every command here starts with docker. Type help.' };
    const [sub, ...a] = argv.slice(1); const target = a.filter(x => !x.startsWith('-'))[0];
    switch (sub) {
      case undefined: return { out: 'Usage: docker [OPTIONS] COMMAND   (type help)' };
      case 'version': return { out: 'Client: Docker Engine - Community 27.3 (simulated)\nServer: Docker Engine - Community 27.3 (simulated)' };
      case 'images': return { out: 'REPOSITORY                     TAG       SIZE\n' + [...st.images].map(k => { const [r, t] = k.split(':'); return `${r.padEnd(30)} ${t.padEnd(9)} ${IMAGES[k].size}`; }).join('\n') };
      case 'pull': { const img = imageRef(a[0]); if (!img) return { err: `Error response from daemon: pull access denied for ${a[0]}, repository does not exist or may require 'docker login'` }; const had = st.images.has(img); st.images.add(img); return { out: had ? `${img}: Image is up to date` : `${img.split(':')[1]}: Pulling from ${img.split(':')[0]}\n${hex()}: Pull complete\nDigest: sha256:${hex()}${hex()}\nStatus: Downloaded newer image for ${img}`, note: a[0] && !a[0].includes(':') ? 'No tag given, so Docker used :latest (here mapped to a pinned tag). In real projects always pin a tag.' : '' }; }
      case 'run': {
        const o = parseRun(a); if (o.err) return { err: o.err }; if (!o.image) return { err: '"docker run" requires at least 1 argument: the image.' };
        const img = imageRef(o.image); if (!img) return { err: `Unable to find image '${o.image}' locally\ndocker: Error response from daemon: pull access denied for ${o.image}.`, note: 'Use one of the images listed in help.' };
        const spec = IMAGES[img]; let pre = '';
        if (!st.images.has(img)) { st.images.add(img); pre = `Unable to find image '${img}' locally\n${img.split(':')[1]}: Pulling from ${img.split(':')[0]}\nStatus: Downloaded newer image for ${img}\n`; }
        if (o.name && find(o.name)) return { out: pre, err: `docker: Error response from daemon: Conflict. The container name "/${o.name}" is already in use.`, note: 'Container names are unique. Remove the old one (docker rm -f NAME) or choose another name.' };
        for (const p of o.ports) { const hp = hostPort(p); if (hp && st.ctrs.some(c => c.state === 'running' && c.ports.some(q => hostPort(q) === hp))) return { out: pre, err: `docker: Error response from daemon: Bind for 0.0.0.0:${hp} failed: port is already allocated.`, note: 'Another container already publishes that host port. Pick another HOST port, e.g. -p 8081:80.' }; }
        let warn = ''; for (const p of o.ports) { const cp = +p.split(':').pop(); if (spec.port && cp !== spec.port) warn += ` ${img} listens on ${spec.port} inside; -p ${p} forwards to ${cp}, where nothing listens.`; if (p.split(':').length === 2 && [5432, 6379].includes(cp)) warn += ` -p ${p} publishes the database on ALL host interfaces; prefer -p 127.0.0.1:${p} or no -p at all.`; }
        o.vols.forEach(v => { const src = v.split(':')[0]; if (!/^[./]/.test(src)) st.vols.add(src); });
        const c = { id: hex(), name: o.name || NAMES[st.n % NAMES.length] + (st.n >= NAMES.length ? '_' + st.n : ''), image: img, ports: o.ports, env: o.env, vols: o.vols, restart: o.restart, net: o.net, t: Date.now(), logs: [], state: 'running', exit: 0, restarts: 0, rm: o.rm };
        st.n++;
        if (spec.oneshot) {
          const cmd = o.cmd.join(' '); const shell = !cmd || cmd === 'sh' || cmd === 'bash'; const out = spec.out || (cmd.startsWith('echo ') ? cmd.slice(5) : shell ? '' : `(${cmd} ran inside ${img})`);
          c.logs = [out]; c.state = 'exited'; if (!o.rm) st.ctrs.push(c);
          return { out: pre + out, note: shell && !spec.out ? 'In a real terminal -it gives you an interactive shell; the container exits when that shell ends.' : o.rm ? 'The main process finished, the container exited (0) and --rm removed it.' : 'The main process finished, so the container exited (0). It still exists: docker ps -a. Use --rm for throwaway runs.' };
        }
        if (spec.need && !o.env[spec.need]) {
          c.logs = [spec.fail]; c.exit = 1; c.state = o.restart === 'no' ? 'exited' : 'restarting'; c.restarts = o.restart === 'no' ? 0 : 6; if (!o.rm) st.ctrs.push(c);
          return { out: pre + (o.d ? c.id : spec.fail), note: o.d ? `It started and exited at once with code 1${c.state === 'restarting' ? ', and the restart policy keeps restarting it (crash loop)' : ''}. Look at docker ps -a and docker logs ${c.name}.` : 'The container exited with code 1.' };
        }
        c.logs = [...spec.logs]; st.ctrs.push(c);
        return { out: pre + (o.d ? c.id : spec.logs.join('\n')), note: ((o.d ? `Running in the background as ${c.name}.` : 'Attached to its output (use -d to run it in the background).') + (o.ports.length ? ` Published: ${o.ports.join(', ')}.` : spec.port ? ' No -p: reachable only from containers on the same network.' : '') + warn).trim() };
      }
      case 'ps': { const all = a.includes('-a') || a.includes('--all'); const list = st.ctrs.filter(c => all || c.state !== 'exited'); return { out: 'CONTAINER ID   IMAGE                          STATUS                        PORTS                    NAMES\n' + list.map(c => `${c.id}   ${c.image.padEnd(30)} ${status(c).padEnd(29)} ${(c.state === 'running' ? c.ports.map(p => { const x = p.split(':'); return `${x.length > 2 ? x[0] : '0.0.0.0'}:${x[x.length - 2]}->${x[x.length - 1]}/tcp`; }).join(',') : '').padEnd(24)} ${c.name}`).join('\n'), note: !all && st.ctrs.some(c => c.state === 'exited') ? 'Exited containers are hidden; add -a to see them.' : '' }; }
      case 'logs': { const c = find(target); if (!c) return { err: `Error response from daemon: No such container: ${target || ''}` }; return { out: (c.state === 'restarting' ? Array(3).fill(c.logs.join('\n')).join('\n') : c.logs.join('\n')) || '(no output)' }; }
      case 'stop': case 'kill': {
        const c = find(target); if (!c) return { err: `Error response from daemon: No such container: ${target || ''}` }; if (c.state === 'exited') return { out: c.name, note: 'It was already stopped.' };
        const spec = IMAGES[c.image]; c.t = Date.now(); c.state = 'exited';
        if (sub === 'kill') { c.exit = 137; c.logs.push('(killed: SIGKILL)'); } else if (spec.ignore) { c.exit = 137; c.logs.push('(SIGTERM never reached the app; SIGKILL after 10 s)'); } else { c.exit = 0; c.logs.push('received SIGTERM, shutting down gracefully'); }
        const gone = c.rm ? (st.ctrs = st.ctrs.filter(x => x !== c), ' --rm removed it.') : '';
        return { out: c.name, note: (sub === 'kill' ? 'SIGKILL: exit code 137, no cleanup.' : spec.ignore ? 'That took 10 seconds: sh was PID 1 (shell-form CMD) and never forwarded SIGTERM, so Docker sent SIGKILL. Exit 137. The fix is exec-form CMD ["python", "worker.py"].' : 'SIGTERM → the app shut down cleanly in 0.4 s. Exit 0.') + gone };
      }
      case 'start': case 'restart': {
        const c = find(target); if (!c) return { err: `Error response from daemon: No such container: ${target || ''}` }; const spec = IMAGES[c.image];
        if (spec.oneshot) { c.t = Date.now(); return { out: c.name, note: 'It ran its command again and exited.' }; }
        if (spec.need && !c.env[spec.need]) { c.exit = 1; c.t = Date.now(); c.logs.push(spec.fail); return { out: c.name, err: spec.fail, note: 'Restarting reuses the same configuration. Environment variables are fixed when the container is created: docker rm it, then docker run again with -e.' }; }
        c.state = 'running'; c.t = Date.now(); c.logs.push(...spec.logs); return { out: c.name };
      }
      case 'rm': {
        const force = a.some(x => /^-\w*f/.test(x)); const names = a.filter(x => !x.startsWith('-')); if (!names.length) return { err: '"docker rm" requires at least 1 argument.' }; const done = [];
        for (const n of names) { const c = find(n); if (!c) return { out: done.join('\n'), err: `Error response from daemon: No such container: ${n}` }; if (c.state !== 'exited' && !force) return { out: done.join('\n'), err: `Error response from daemon: cannot remove container "/${c.name}": container is running: stop the container before removing or force remove`, note: 'docker stop it first, or use docker rm -f.' }; st.ctrs = st.ctrs.filter(x => x !== c); done.push(c.name); }
        return { out: done.join('\n'), note: st.vols.size ? 'Named volumes survive container removal: your data is still listed in docker volume ls.' : 'Anything written inside the container (not in a volume) is gone now.' };
      }
      case 'rmi': { const img = imageRef(target); if (!img || !st.images.has(img)) return { err: `Error response from daemon: No such image: ${target}` }; const user = st.ctrs.find(c => c.image === img); if (user && !a.includes('-f')) return { err: `Error response from daemon: conflict: unable to remove repository reference "${img}" (must force) - container ${user.id} is using its referenced image` }; st.images.delete(img); return { out: `Untagged: ${img}\nDeleted: sha256:${hex()}${hex()}` }; }
      case 'exec': {
        const c = find(target); if (!c) return { err: `Error response from daemon: No such container: ${target || ''}` }; if (c.state !== 'running') return { err: `Error response from daemon: container ${c.id} is not running` };
        const spec = IMAGES[c.image]; const cmd = a.slice(a.indexOf(target) + 1).join(' ');
        if (/^(env|printenv)\b/.test(cmd)) return { out: ['PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', `HOSTNAME=${c.id}`, ...Object.entries(c.env).map(([k, v]) => `${k}=${v}`)].join('\n') };
        if (/^ps\b/.test(cmd)) return { out: `PID   USER     COMMAND\n    1 ${spec.user.padEnd(8)} ${spec.pid1}\n   37 ${spec.user.padEnd(8)} ${cmd}`, note: 'Inside its own PID namespace the app is PID 1 and sees no host processes.' };
        if (/^(id|whoami)\b/.test(cmd)) { const root = spec.user === 'root'; return { out: root ? 'uid=0(root) gid=0(root) groups=0(root)' : `uid=${spec.user === 'app' ? 10001 : 999}(${spec.user}) gid=${spec.user === 'app' ? 10001 : 999}(${spec.user})`, note: root ? 'Runs as root, like many official images. Your own images should switch to a non-root USER.' : 'Runs as a non-root user: good.' }; }
        if (/^hostname\b/.test(cmd)) return { out: c.id, note: 'The UTS namespace gives each container its own hostname (its short ID by default).' };
        if (/^(sh|bash)$/.test(cmd)) return { note: `In a real terminal (docker exec -it ${c.name} sh) you would now be inside it. Try: docker exec ${c.name} env, ps, id` };
        return { out: cmd ? `(ran "${cmd}" inside ${c.name})` : '', err: cmd ? '' : '"docker exec" requires at least 2 arguments.' };
      }
      case 'inspect': { const c = find(target); if (!c) return { err: `Error: No such object: ${target || ''}` }; return { out: JSON.stringify([{ Id: c.id + hex() + hex(), Name: '/' + c.name, State: { Status: c.state, ExitCode: c.exit, OOMKilled: false }, RestartCount: c.restarts, Config: { Image: c.image, User: IMAGES[c.image].user === 'app' ? '10001' : '', Env: Object.entries(c.env).map(([k, v]) => `${k}=${v}`) }, HostConfig: { RestartPolicy: { Name: c.restart }, PortBindings: c.ports }, Mounts: c.vols.map(v => ({ Type: /^[./]/.test(v) ? 'bind' : 'volume', Source: v.split(':')[0], Destination: v.split(':')[1] })), NetworkSettings: { Networks: { [c.net]: { IPAddress: '172.17.0.' + (2 + st.ctrs.indexOf(c)) } } } }], null, 2), note: Object.keys(c.env).length ? 'Environment variables, secrets included, are visible to anyone who can run docker inspect. Prefer mounted secret files for credentials.' : '' }; }
      case 'volume': { if (a[0] === 'create' && a[1]) { st.vols.add(a[1]); return { out: a[1] }; } if (a[0] === 'rm' && a[1]) { if (!st.vols.delete(a[1])) return { err: `Error: No such volume: ${a[1]}` }; return { out: a[1], note: 'That volume and its data are gone for good.' }; } return { out: 'DRIVER    VOLUME NAME\n' + [...st.vols].map(v => `local     ${v}`).join('\n') }; }
      case 'network': { if (a[0] === 'create' && a[1]) { st.nets.add(a[1]); return { out: hex() + hex(), note: `User-defined networks give containers DNS by name. Start containers with --network ${a[1]}.` }; } return { out: 'NAME\n' + [...st.nets].join('\n') }; }
      case 'system': { if (a[0] === 'prune') { const n = st.ctrs.filter(c => c.state === 'exited').length; st.ctrs = st.ctrs.filter(c => c.state !== 'exited'); return { out: `Deleted Containers: ${n}\nTotal reclaimed space: ${(n * 12.4).toFixed(1)}MB`, note: 'Volumes were kept. (--volumes would delete unused ones: check what they hold first.)' }; } return { out: `TYPE        TOTAL   ACTIVE\nImages      ${st.images.size}       ${new Set(st.ctrs.map(c => c.image)).size}\nContainers  ${st.ctrs.length}       ${st.ctrs.filter(c => c.state === 'running').length}\nVolumes     ${st.vols.size}       ${st.vols.size}` }; }
      case 'compose': return { note: 'Compose is not simulated here; the Compose lessons have complete files in their Build it tab.' };
      default: return { err: `docker: '${sub}' is not a docker command.`, note: 'Type help.' };
    }
  };
  terminal(el, {
    prompt: () => 'you@laptop:~$', run,
    intro: 'Docker 27 (simulated). Nothing is downloaded and no real containers run.\nMission: serve nginx on port 8080, start Postgres correctly with a volume, and find out why the legacy worker takes 10 s to stop.',
    tips: [['web server', 'docker run -d --name web -p 8080:80 nginx'], ['what runs?', 'docker ps'], ['port clash', 'docker run -d --name web2 -p 8080:80 nginx'], ['forgot password', 'docker run -d --name db postgres:16'], ['where did it go?', 'docker ps -a'], ['why?', 'docker logs db'], ['remove it', 'docker rm db'], ['run it right', 'docker run -d --name db -e POSTGRES_PASSWORD=dev -v pgdata:/var/lib/postgresql/data postgres:16'], ['secrets?', 'docker inspect db'], ['slow stop', 'docker run -d --name worker acme/legacy-worker:0.9'], ['…try it', 'docker stop worker'], ['who am I?', 'docker exec web id'], ['throwaway', 'docker run --rm alpine echo hello']],
  });
}

/* ---------- chmod calculator ---------- */
function chmodCalc(el) {
  let m = [[1, 1, 0], [1, 0, 0], [1, 0, 0]];
  const PRESETS = [['600', 'private secret'], ['640', 'secret + group'], ['644', 'public file'], ['700', 'private dir or script'], ['750', 'private dir'], ['755', 'program / directory'], ['775', 'shared team dir'], ['777', 'never']];
  el.innerHTML = `<div class="tool"><div class="card ctl"><label>PERMISSIONS</label>
      <table class="rtable" style="width:100%"><tr><th></th><th>read</th><th>write</th><th>exec</th></tr>${['owner', 'group', 'others'].map((w, i) => `<tr><td><b>${w}</b></td>${[0, 1, 2].map(j => `<td style="text-align:center"><input type="checkbox" aria-label="${w} ${['read', 'write', 'execute'][j]}" data-i="${i}" data-j="${j}"></td>`).join('')}</tr>`).join('')}</table>
      <label>OR TYPE OCTAL</label><input id="oct" maxlength="3" inputmode="numeric" style="background:var(--panel2);color:var(--text);border:1px solid var(--line2);border-radius:7px;padding:8px;font:15px 'IBM Plex Mono'">
      <label>COMMON MODES</label><div style="display:flex;flex-wrap:wrap;gap:6px">${PRESETS.map(([o, t]) => `<button class="btn" data-o="${o}" title="${t}">${o}</button>`).join('')}</div>
      <label>APPLIES TO</label><select id="ty"><option value="f">a regular file</option><option value="d">a directory</option></select></div>
    <div class="card out"><div class="scores" id="sc"></div><div id="ex" style="font-size:14px;line-height:1.65"></div></div></div>`;
  const $ = s => el.querySelector(s);
  const oct = () => m.map(r => r[0] * 4 + r[1] * 2 + r[2]).join('');
  const sym = () => m.map(r => (r[0] ? 'r' : '-') + (r[1] ? 'w' : '-') + (r[2] ? 'x' : '-')).join('');
  const draw = () => {
    el.querySelectorAll('[data-i]').forEach(c => { c.checked = !!m[+c.dataset.i][+c.dataset.j]; });
    $('#oct').value = oct(); const dir = $('#ty').value === 'd'; const o = oct(), others = m[2], grp = m[1];
    const risk = others[1] ? ['world-writable', 'bad'] : others[0] && !dir ? ['anyone can read', 'warn'] : grp[1] ? ['group can modify', 'acc2'] : ['tight', 'good'];
    $('#sc').innerHTML = [['OCTAL', o, 'acc'], ['SYMBOLIC', (dir ? 'd' : '-') + sym(), 'acc2'], ['RISK', risk[0], risk[1]]].map(([k, v, c]) => `<div class="score"><small>${k}</small><b style="color:var(--${c});font-size:${k === 'RISK' ? 18 : 24}px">${v}</b></div>`).join('');
    const say = (who, r) => { const can = []; if (dir) { if (r[0]) can.push('list the names inside'); if (r[1]) can.push(r[2] ? 'create, rename and delete entries' : '(w without x is useless on a directory)'); if (r[2]) can.push('enter it and open files inside by name'); } else { if (r[0]) can.push('read it'); if (r[1]) can.push('modify it'); if (r[2]) can.push('run it as a program'); } return `<li><b>${who}</b> can ${can.length ? can.join(', ') : 'do nothing'}.</li>`; };
    const advice = o === '777' ? 'Almost never right: anyone on the machine can change this. Decide who needs access, then chown and use a tighter mode.' : others[1] ? 'Others can write: any account or compromised process can tamper with it.' : ['640', '600'].includes(o) && !dir ? 'Good for secrets. Let a service read it through its group: chown root:api FILE.' : ['750', '700'].includes(o) ? 'Good for private directories and scripts: others cannot even look inside.' : ['755', '644'].includes(o) ? 'The normal defaults: 755 for programs and directories, 644 for public files.' : others[0] && !dir ? 'Others can read: fine for public files, wrong for secrets.' : '';
    const part = s => s.replace(/-/g, '');
    $('#ex').innerHTML = `<ul>${say('The owner', m[0])}${say('Members of the file’s group', m[1])}${say('Everyone else', m[2])}</ul><p>${advice}</p><p>Commands: <code>chmod ${o} FILE</code> or <code>chmod u=${part(sym().slice(0, 3))},g=${part(sym().slice(3, 6))},o=${part(sym().slice(6))} FILE</code></p><p class="note">Only one triplet applies: the owner bits if you own the file, otherwise the group bits if you are in its group, otherwise the others bits. Root bypasses all of them.</p>`;
  };
  el.querySelectorAll('[data-i]').forEach(c => c.onchange = () => { m[+c.dataset.i][+c.dataset.j] = c.checked ? 1 : 0; draw(); });
  $('#oct').oninput = () => { const v = $('#oct').value; if (/^[0-7]{3}$/.test(v)) { m = [...v].map(ch => [+ch & 4 ? 1 : 0, +ch & 2 ? 1 : 0, +ch & 1 ? 1 : 0]); draw(); } };
  el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { $('#oct').value = b.dataset.o; $('#oct').oninput(); });
  $('#ty').onchange = draw; draw();
}
