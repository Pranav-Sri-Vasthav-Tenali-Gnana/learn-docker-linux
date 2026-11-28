// Dockerfile Lab: choose build decisions and see estimated image size, rebuild times, a security score,
// specific warnings (with the lesson that explains each) and the Dockerfile they imply.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'harbor:lab';

const APPS = {
  python: { label: 'Python API (FastAPI)', bases: { full: ['python:3.12', 1020, 140], slim: ['python:3.12-slim-bookworm', 125, 28], alpine: ['python:3.12-alpine', 52, 4], distroless: ['gcr.io/distroless/python3-debian12', 60, 3] }, deps: 60, devDeps: 35, tools: 230, install: 240, alpineInstall: 620, compile: 0 },
  node: { label: 'Node API (Express)', bases: { full: ['node:22', 1100, 150], slim: ['node:22-slim', 220, 30], alpine: ['node:22-alpine', 160, 5], distroless: ['gcr.io/distroless/nodejs22-debian12', 175, 4] }, deps: 70, devDeps: 120, tools: 0, install: 90, alpineInstall: 120, compile: 8 },
  go: { label: 'Go service', bases: { full: ['golang:1.23', 850, 120], slim: ['debian:bookworm-slim', 75, 20], alpine: ['alpine:3.20', 8, 1], distroless: ['gcr.io/distroless/static-debian12:nonroot', 2, 0] }, deps: 15, devDeps: 0, tools: 0, install: 60, alpineInstall: 60, compile: 25 },
};
const OPTS = {
  app: ['Application', Object.entries(APPS).map(([k, v]) => [k, v.label])],
  base: ['Runtime base', [['full', 'Full image (e.g. python:3.12)'], ['slim', 'Slim Debian'], ['alpine', 'Alpine (musl)'], ['distroless', 'Distroless / static']]],
  pin: ['Base tag', [['latest', ':latest'], ['version', 'Specific version tag'], ['digest', 'Version + @sha256 digest']]],
  order: ['Instruction order', [['copyall', 'COPY . . then install deps'], ['depsfirst', 'Copy lockfile, install, then COPY code']]],
  multistage: ['Build stages', [['single', 'Single stage'], ['multi', 'Multi-stage (build → runtime)']]],
  ignore: ['.dockerignore', [['none', 'None'], ['basic', 'Ignores .git, .env, caches']]],
  cache: ['Package cache', [['none', 'Default'], ['clean', 'Cleaned in the same RUN'], ['mount', 'BuildKit cache mounts']]],
  user: ['Runtime user', [['root', 'root (default)'], ['nonroot', 'Non-root USER 10001']]],
  cmd: ['CMD form', [['shell', 'Shell form: CMD node server.js'], ['exec', 'Exec form: CMD ["node", "server.js"]']]],
  secrets: ['Private registry token', [['arg', 'ARG / --build-arg'], ['copy', 'COPY .npmrc / pip.conf'], ['mount', 'RUN --mount=type=secret'], ['none', 'Not needed']]],
  health: ['HEALTHCHECK', [['no', 'None'], ['yes', 'HEALTHCHECK on /health']]],
};
const MESSY = { app: 'python', base: 'full', pin: 'latest', order: 'copyall', multistage: 'single', ignore: 'none', cache: 'none', user: 'root', cmd: 'shell', secrets: 'arg', health: 'no' };
const BEST = { app: 'python', base: 'slim', pin: 'digest', order: 'depsfirst', multistage: 'multi', ignore: 'basic', cache: 'mount', user: 'nonroot', cmd: 'exec', secrets: 'mount', health: 'yes' };

function evaluate(c) {
  const A = APPS[c.app]; let [baseImg, baseMB, cves] = A.bases[c.base]; const W = [];
  const warn = (sev, text, lesson) => W.push({ sev, text, lesson });
  let size = baseMB + A.deps + 2;
  if (c.multistage === 'single') {
    if (c.app === 'go') { if (c.base !== 'full') warn(3, 'A single-stage Go build needs the Go toolchain in the image, so the runtime base choice is ignored: you ship golang:1.23 (≈850 MB). Use multi-stage and copy only the binary.', 'Multi-stage Builds'); [baseImg, baseMB, cves] = A.bases.full; size = baseMB + A.deps + 2; }
    else if (c.app === 'python' && c.base !== 'full') { size += A.tools; cves += 25; warn(2, 'Single stage: build-essential and -dev headers needed to compile wheels stay in the runtime image (+230 MB, more CVEs, a compiler for attackers).', 'Multi-stage Builds'); }
    if (c.app === 'node') { size += A.devDeps; warn(2, 'Single stage: devDependencies (TypeScript, test tools, bundlers) ship to production (+120 MB). Build in one stage, install --omit=dev in the runtime stage.', 'Multi-stage Builds'); }
  }
  if (c.base === 'alpine' && c.app === 'python') warn(2, 'Alpine uses musl libc: many Python wheels (numpy, pandas, cryptography…) must compile from source, making builds several times slower and sometimes behaving differently.', 'Smaller Images');
  if (c.base === 'full' && !(c.app === 'go' && c.multistage === 'single')) warn(2, `The full ${baseImg} image includes compilers and hundreds of packages you do not run: ~${baseMB} MB and many CVEs. Use the slim variant as the runtime base.`, 'Smaller Images');
  if (c.base === 'distroless') warn(0, 'Distroless has no shell: great for security, but `docker exec … sh` will not work. Debug with an ephemeral debug container sharing its namespaces.', 'Debugging Containers');
  if (c.ignore === 'none') { size += 150; warn(3, 'No .dockerignore: COPY . . sends .git, local virtualenvs/node_modules, test data and .env into the image (+150 MB) — including secrets from old commits.', 'Dockerfile Basics'); }
  if (c.cache === 'none' && c.app !== 'go') { size += c.app === 'python' ? 45 : 30; warn(1, 'Package manager caches (pip / npm / apt lists) end up in the layer. Clean them in the same RUN or use cache mounts.', 'Smaller Images'); }
  if (c.pin === 'latest') warn(2, ':latest is a moving tag: two builds of the same commit can get a different OS or language version. Pin a version (and ideally a digest) and let Renovate/Dependabot propose updates.', 'Images & Layers');
  if (c.pin === 'version') warn(0, 'Version tags can still be re-pushed. Adding @sha256 digest makes the base fully reproducible.', 'Images & Layers');
  if (c.user === 'root') warn(3, 'The app runs as root. An exploit gets root inside the container, one step closer to the host. Add a user and USER 10001.', 'Container Security');
  if (c.cmd === 'shell') warn(2, 'Shell-form CMD makes /bin/sh PID 1. It does not forward SIGTERM, so docker stop waits 10 s and SIGKILLs the app, dropping in-flight work.', 'Processes & Signals');
  if (c.cmd === 'shell' && c.base === 'distroless') warn(3, 'Shell-form CMD needs /bin/sh, which distroless images do not have: the container will fail to start. Use exec form.', 'Dockerfile Basics');
  if (c.secrets === 'arg') warn(3, 'Build args are recorded in image history: anyone who pulls the image can read the token with docker history. Use --secret and RUN --mount=type=secret.', 'Build Args & Build Secrets');
  if (c.secrets === 'copy') warn(3, 'COPY of a credentials file stores it in a layer forever, even if a later RUN deletes it. Use RUN --mount=type=secret.', 'Build Args & Build Secrets');
  if (c.health === 'no') warn(1, 'No HEALTHCHECK: Docker and Compose cannot tell “running” from “working”, and deploys cannot wait for readiness.', 'Health Checks');
  // timings (seconds)
  const inst = (c.base === 'alpine' ? A.alpineInstall : A.install) * (c.cache === 'mount' ? 0.25 : 1);
  const codeRebuild = Math.round((c.order === 'copyall' ? inst : 2) + A.compile * (c.cache === 'mount' ? 0.3 : 1) + 1);
  if (c.order === 'copyall') warn(2, `COPY . . before installing dependencies: every code change invalidates the cache and reinstalls everything (~${Math.round(inst)} s). Copy the lockfile first, install, then copy the code.`, 'Layer Caching');
  if (c.cache !== 'mount' && c.order === 'depsfirst') warn(0, 'Changing one dependency still re-downloads all of them. BuildKit cache mounts keep the package cache between builds.', 'Layer Caching');
  const depRebuild = Math.round(inst + A.compile + 2);
  const cold = Math.round(baseMB / 40 + inst + A.compile + 3);
  // security score
  let sec = 100;
  sec -= c.user === 'root' ? 25 : 0; sec -= { full: 15, slim: 5, alpine: 2, distroless: 0 }[c.base]; sec -= c.multistage === 'single' && c.app !== 'node' ? 10 : 0;
  sec -= c.ignore === 'none' ? 15 : 0; sec -= c.secrets === 'arg' || c.secrets === 'copy' ? 25 : 0; sec -= c.pin === 'latest' ? 5 : 0;
  sec = Math.max(0, sec);
  const stop = c.cmd === 'shell' ? 10 : 0.4;
  if (c.multistage === 'single' && c.app === 'go') size = baseMB + 17;
  if (c.multistage === 'multi' && c.app === 'go' && c.base === 'distroless') size = 2 + A.deps;
  return { size: Math.round(size), cves, sec, codeRebuild, depRebuild, cold, stop, W: W.sort((a, b) => b.sev - a.sev), baseImg };
}

function dockerfile(c, r) {
  const A = APPS[c.app]; const pinned = img => c.pin === 'latest' ? img.split(':')[0] + ':latest' : c.pin === 'digest' ? img + '@sha256:3c1f…' : img;
  const runtimeBase = pinned(A.bases[c.base][0]);
  const user = c.user === 'nonroot';
  const cmdLine = { python: ['uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8000'], node: ['node', 'dist/server.js'], go: ['/app/api'] }[c.app];
  const CMD = c.cmd === 'exec' ? `CMD [${cmdLine.map(x => `"${x}"`).join(', ')}]` : `CMD ${cmdLine.join(' ')}`;
  const dl = c.base === 'distroless' && c.multistage === 'multi';
  const pyBin = dl ? 'python3' : 'python', nodeBin = dl ? '/nodejs/bin/node' : 'node';
  const health = c.health === 'yes' ? { python: 'HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \\\n  CMD ["' + pyBin + '", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen(\'http://127.0.0.1:8000/health\', timeout=2).status == 200 else 1)"]', node: 'HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=3 \\\n  CMD ["' + nodeBin + '", "-e", "fetch(\'http://127.0.0.1:3000/health\').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]', go: 'HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD ["/app/api", "healthcheck"]' }[c.app] + '\n' : '';
  const secretLine = (cmd) => c.secrets === 'mount' ? `RUN --mount=type=secret,id=registry_token${c.cache === 'mount' ? ' \\\n    --mount=type=cache,target=' + { python: '/root/.cache/pip', node: '/root/.npm', go: '/root/go/pkg/mod' }[c.app] : ''} \\\n    ${cmd}` : c.cache === 'mount' ? `RUN --mount=type=cache,target=${{ python: '/root/.cache/pip', node: '/root/.npm', go: '/root/go/pkg/mod' }[c.app]} \\\n    ${cmd}` : `RUN ${cmd}`;
  const pre = c.secrets === 'arg' ? 'ARG REGISTRY_TOKEN            # ✗ visible in docker history\n' : c.secrets === 'copy' ? (c.app === 'node' ? 'COPY .npmrc .                 # ✗ token stored in a layer\n' : 'COPY pip.conf /etc/pip.conf   # ✗ token stored in a layer\n') : '';
  const tokenUse = c.secrets === 'arg' ? ' # uses $REGISTRY_TOKEN' : c.secrets === 'mount' ? ' # token read from /run/secrets/registry_token' : '';
  const runtimeKind = c.app === 'go' && c.multistage === 'single' ? 'slim' : c.base;
  const userLines = !user ? ''
    : runtimeKind === 'distroless' ? 'USER 65532                     # distroless built-in "nonroot" user\n'
    : c.app === 'node' ? 'USER node                      # built-in non-root user (uid 1000)\n'
    : runtimeKind === 'alpine' ? 'RUN adduser -D -H -u 10001 app\nUSER 10001\n'
    : 'RUN useradd --system --uid 10001 app\nUSER 10001\n';
  const head = `# syntax=docker/dockerfile:1\n# Generated by the Harbor Dockerfile Lab · est. ${r.size} MB · security ${r.sec}/100\n`;
  const clean = c.cache === 'clean';
  if (c.app === 'python') {
    const pipFlags = clean ? ' --no-cache-dir' : '';
    const deps = c.order === 'depsfirst' ? `COPY requirements.txt .\n${secretLine('pip install' + pipFlags + ' -r requirements.txt')}${tokenUse}\nCOPY app/ ./app/` : `COPY . .\n${secretLine('pip install' + pipFlags + ' -r requirements.txt')}${tokenUse}`;
    const aptRuntime = c.base === 'distroless' ? '' : c.base === 'alpine' ? 'RUN apk add --no-cache libpq\n' : `RUN apt-get update && apt-get install -y --no-install-recommends libpq5${clean || c.cache === 'mount' ? ' \\\n && rm -rf /var/lib/apt/lists/*' : ''}\n`;
    if (c.multistage === 'single') return head + `FROM ${runtimeBase}\nWORKDIR /app\nENV PYTHONUNBUFFERED=1\n${c.base === 'slim' ? `RUN apt-get update && apt-get install -y build-essential libpq-dev${clean || c.cache === 'mount' ? ' && rm -rf /var/lib/apt/lists/*' : ''}\n` : ''}${pre}${deps}\n${userLines}EXPOSE 8000\n${health}${CMD}`;
    const pipCmd = dl ? 'pip install --target=/deps -r requirements.txt' : 'pip wheel --wheel-dir /wheels -r requirements.txt';
    const buildDeps = c.order === 'depsfirst' ? `COPY requirements.txt .\n${secretLine(pipCmd)}${tokenUse}` : `COPY . .\n${secretLine(pipCmd)}${tokenUse}`;
    const runtimeInstall = dl ? 'COPY --from=build /deps /deps            # distroless has no pip: copy installed packages\nENV PYTHONPATH=/deps' : `COPY --from=build /wheels /wheels\nRUN pip install --no-cache-dir --no-index --find-links /wheels /wheels/* && rm -rf /wheels`;
    const pyCmd = dl && c.cmd === 'exec' ? 'CMD ["-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]   # entrypoint is python3' : CMD;
    return head + `FROM ${pinned(dl ? 'python:3.11-slim-bookworm' : 'python:3.12-slim-bookworm')} AS build${dl ? '   # same Python (3.11) as distroless debian12' : ''}\nRUN apt-get update && apt-get install -y --no-install-recommends build-essential libpq-dev\nWORKDIR /src\n${pre}${buildDeps}\n\nFROM ${runtimeBase} AS runtime\nENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1\n${aptRuntime}WORKDIR /app\n${runtimeInstall}\nCOPY ${c.order === 'depsfirst' ? 'app/ ./app/' : '--from=build /src/app ./app'}\n${userLines}EXPOSE 8000\n${health}${pyCmd}`;
  }
  if (c.app === 'node') {
    const npmClean = clean ? ' && npm cache clean --force' : '';
    const deps = c.order === 'depsfirst' ? `COPY package.json package-lock.json ./\n${secretLine('npm ci' + npmClean)}${tokenUse}\nCOPY . .` : `COPY . .\n${secretLine('npm ci' + npmClean)}${tokenUse}`;
    if (c.multistage === 'single') return head + `FROM ${runtimeBase}\nWORKDIR /app\nENV NODE_ENV=production\n${pre}${deps}\nRUN npm run build\n${userLines}EXPOSE 3000\n${health}${CMD}`;
    return head + `FROM ${pinned('node:22-slim')} AS build\nWORKDIR /src\n${pre}${deps}\nRUN npm run build\nRUN npm prune --omit=dev\n\nFROM ${runtimeBase} AS runtime\nWORKDIR /app\nENV NODE_ENV=production\nCOPY --from=build /src/node_modules ./node_modules\nCOPY --from=build /src/dist ./dist\n${userLines}EXPOSE 3000\n${health}${c.base === 'distroless' ? CMD.replace('"node", ', '') : CMD}`;
  }
  const goDeps = c.order === 'depsfirst' ? `COPY go.mod go.sum ./\n${secretLine('go mod download')}${tokenUse}\nCOPY . .` : `COPY . .\n${secretLine('go mod download')}${tokenUse}`;
  const build = `RUN ${c.cache === 'mount' ? '--mount=type=cache,target=/root/.cache/go-build ' : ''}CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /app/api ./cmd/api`;
  if (c.multistage === 'single') return head + `FROM ${pinned('golang:1.23')}\nWORKDIR /src\n${pre}${goDeps}\n${build}\n${userLines}EXPOSE 8080\n${health}${CMD}`;
  return head + `FROM ${pinned('golang:1.23')} AS build\nWORKDIR /src\n${pre}${goDeps}\n${build}\n\nFROM ${runtimeBase} AS runtime\n${c.base === 'distroless' ? '' : c.base === 'alpine' ? 'RUN apk add --no-cache ca-certificates\n' : 'RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*\n'}COPY --from=build /app/api /app/api\n${userLines}EXPOSE 8080\n${health}${CMD}`;
}

export function renderLab(view) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
  const cfg = { ...MESSY, ...(saved || {}) };
  view.innerHTML = `<div class="page"><h1 style="font-size:30px">Dockerfile Lab</h1>
    <p class="note">Make the decisions behind a Dockerfile and see what they cost: estimated image size, rebuild times, stop time, a security score, a review with the lesson that explains each finding, and the Dockerfile itself. Estimates are illustrative, based on typical images.</p>
    <div class="ptabs"><button class="btn" data-p="messy">Start from a messy Dockerfile</button><button class="btn" data-p="best">Show a strong setup</button></div>
    <div class="tool"><div class="card ctl"><div class="blocks">${Object.entries(OPTS).map(([k, [label, opts]]) => `<div class="blk"><b>${label}</b><select data-k="${k}" aria-label="${label}">${opts.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></div>`).join('')}</div></div>
    <div class="card out"><div class="scores" id="sc"></div><div id="warn"></div><div class="codeview" style="display:block;position:static"><h4>DOCKERFILE</h4><pre id="df"></pre></div></div></div></div>`;
  const sels = [...view.querySelectorAll('select[data-k]')];
  const sync = () => sels.forEach(s => { s.value = cfg[s.dataset.k]; });
  const tone = (v, good, bad) => v <= good ? 'good' : v >= bad ? 'bad' : 'warn';
  const fmtT = s => s >= 60 ? `${Math.floor(s / 60)} m ${s % 60} s` : `${s} s`;
  const draw = () => {
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* storage may be unavailable */ }
    const r = evaluate(cfg);
    view.querySelector('#sc').innerHTML = [
      ['IMAGE SIZE', r.size >= 1000 ? (r.size / 1000).toFixed(2) + ' GB' : r.size + ' MB', tone(r.size, 200, 600)],
      ['SECURITY', r.sec + '/100', r.sec >= 85 ? 'good' : r.sec >= 60 ? 'warn' : 'bad'],
      ['REBUILD (CODE EDIT)', fmtT(r.codeRebuild), tone(r.codeRebuild, 15, 60)],
      ['REBUILD (NEW DEP)', fmtT(r.depRebuild), tone(r.depRebuild, 60, 200)],
      ['COLD BUILD', fmtT(r.cold), tone(r.cold, 90, 300)],
      ['DOCKER STOP', r.stop + ' s', r.stop > 1 ? 'bad' : 'good'],
      ['BASE CVEs (TYPICAL)', '~' + r.cves, tone(r.cves, 10, 60)],
    ].map(([k, v, c]) => `<div class="score"><small>${k}</small><b style="color:var(--${c})">${v}</b></div>`).join('');
    view.querySelector('#warn').innerHTML = r.W.length ? `<p class="note"><b>Review (${r.W.filter(w => w.sev > 0).length} findings):</b></p><ul style="margin:0;padding-left:18px;line-height:1.6;font-size:14px">${r.W.map(w => `<li><b style="color:var(--${w.sev >= 3 ? 'bad' : w.sev === 2 ? 'warn' : w.sev === 1 ? 'acc2' : 'muted'})">${['Tip', 'Minor', 'Fix', 'Critical'][w.sev]}:</b> ${esc(w.text)} <span class="note">→ lesson: ${esc(w.lesson)}</span></li>`).join('')}</ul>` : '<p class="note"><b>Review:</b> strong Dockerfile. Next: scan it in CI, pin the digest with Renovate, and test the image itself.</p>';
    view.querySelector('#df').textContent = dockerfile(cfg, r);
  };
  sels.forEach(s => s.onchange = () => { cfg[s.dataset.k] = s.value; draw(); });
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { Object.assign(cfg, b.dataset.p === 'best' ? BEST : MESSY); sync(); draw(); });
  sync(); draw();
}
