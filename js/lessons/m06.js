// Module 06 · Building Images (detailed)
export default {
'dockerfile-basics': {
  min: 14,
  learn: ['Write a Dockerfile with FROM, WORKDIR, COPY, RUN, ENV, EXPOSE, USER and CMD', 'Understand the build context', 'Know exec form vs shell form', 'Choose between CMD and ENTRYPOINT', 'Build, tag and run your image', 'Lint Dockerfiles with hadolint'],
  met: ['Builds', 'Runs as', 'Signals handled', 'Image size'],
  nodes: {
    df: { k: 'doc', x: 130, y: 230, l: 'Dockerfile', i: 'doc', sub: 'recipe', w: 180 },
    ctx: { k: 'db', x: 130, y: 420, l: 'Build context', i: 'folder', sub: 'files sent to builder', w: 200, h: 70 },
    bk: { x: 420, y: 230, l: 'BuildKit', i: 'gear', sub: 'docker build', w: 180 },
    img: { x: 700, y: 230, l: 'orders-api:dev', i: 'layers', sub: 'image', w: 200 },
    ctr: { x: 700, y: 420, l: 'container', i: 'play', sub: 'docker run', w: 180 },
    file: { k: 'text', x: 420, y: 70, w: 520, l: 'DOCKERFILE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Copied file', h: 'A Dockerfile copied from a blog post',
      p: ['The team’s first Dockerfile came from a tutorial: `FROM python`, `COPY . .`, `RUN pip install -r requirements.txt`, `CMD python main.py`. It builds, and it runs, mostly. The image is 1.1 GB, runs as root, ignores `docker stop` for 10 seconds, and includes the `.git` folder and someone’s `.env` with production credentials.', 'Each line of a Dockerfile is a decision. In this lesson you will write one from scratch, understanding every instruction; the next lessons make it fast to rebuild, small and secure.'],
      c: ['warn', 'A Dockerfile that “works” can still leak secrets, run as root and ignore signals. Read every line.'],
      show: ['df', 'bk', 'img', 'file'], o: { img: { s: 'bad', sub: '1.1 GB · root · .env inside' }, file: { t: 'FROM python\nCOPY . .\nRUN pip install -r requirements.txt\nCMD python main.py' } }, f: [['df', 'bk', 'acc2', 'build'], ['bk', 'img', 'bad']], m: ['yes', '!root', '!no (10 s)', '!1.1 GB'] },
    { tag: 'CONCEPT', n: 'FROM', h: 'FROM: choose the base',
      p: ['Every image starts `FROM` another image. `python` alone means `python:latest`: the full Debian-based image with compilers and hundreds of packages, and a moving target. Choose a specific, smaller variant: `python:3.12-slim-bookworm` (Debian slim, about 45 MB compressed, has `apt` and glibc), or `python:3.12-alpine` (smaller, but musl libc, which can break wheels and change behaviour).', 'The base decides your OS packages, security update stream and libc. For most Python and Node apps, the `-slim` Debian variants are the best default.'],
      c: ['key', 'Pin a specific, slim base: language version + distro release. Never a bare name.'],
      o: { file: { t: 'FROM python:3.12-slim-bookworm' } } },
    { tag: 'CONCEPT', n: 'WORKDIR & COPY', h: 'WORKDIR, COPY and the build context',
      p: ['`WORKDIR /app` sets (and creates) the working directory for later instructions and for the running container, instead of scattering `cd`. `COPY requirements.txt .` copies from the **build context** into the image; `COPY . .` copies everything.', 'The build context is the directory you pass to `docker build` (the `.` in `docker build .`). The builder can only see files inside it, and a **.dockerignore** file excludes paths: `.git`, `.venv`, `node_modules`, `__pycache__`, `.env`, test output. Without it, every secret and gigabyte in the folder can end up in the image.'],
      c: ['warn', 'Always add a .dockerignore before the first `COPY . .`, and list `.env` in it.'],
      add: ['ctx'], o: { file: { t: 'FROM python:3.12-slim-bookworm\nWORKDIR /app\nCOPY requirements.txt .\n…\nCOPY . .' }, ctx: { sub: '.dockerignore: .git .venv .env __pycache__' } }, f: [['ctx', 'bk', 'acc2', 'context'], ['df', 'bk', 'acc2']] },
    { tag: 'CONCEPT', n: 'RUN', h: 'RUN: commands at build time',
      p: ['`RUN` executes a command while building and saves the resulting filesystem changes as a layer: `RUN pip install --no-cache-dir -r requirements.txt`. System packages follow the idiom from Module 02: `RUN apt-get update && apt-get install -y --no-install-recommends libpq5 && rm -rf /var/lib/apt/lists/*`.', 'RUN happens once, at build time; it does not run when the container starts. Things that must happen at start (waiting for a database, running migrations) belong in the command or an entrypoint script, not in RUN.'],
      c: ['tip', 'Chain related commands with && in one RUN and clean up in the same RUN, so caches never land in a layer.'],
      o: { file: { t: 'RUN apt-get update \\\n && apt-get install -y --no-install-recommends libpq5 \\\n && rm -rf /var/lib/apt/lists/*\nRUN pip install --no-cache-dir -r requirements.txt' } } },
    { tag: 'CONCEPT', n: 'ENV & EXPOSE', h: 'ENV, ARG and EXPOSE',
      p: ['`ENV` sets environment variables in the image and in running containers: `ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1` (no `.pyc` files, unbuffered logs so they appear immediately in `docker logs`). `ARG` defines build-time-only variables (`docker build --build-arg`), covered in the build args lesson.', '`EXPOSE 8000` documents which port the app listens on. It does **not** publish anything; you still need `-p`. It helps humans and tools (and `-P`, which publishes all exposed ports to random host ports).'],
      c: ['key', 'EXPOSE is documentation. Publishing happens at run time with -p.'],
      o: { file: { t: 'ENV PYTHONDONTWRITEBYTECODE=1 \\\n    PYTHONUNBUFFERED=1\nEXPOSE 8000' } } },
    { tag: 'SOLUTION', n: 'USER', h: 'USER: stop running as root',
      p: ['By default the container process runs as root (UID 0). If an attacker exploits the app, they are root inside the container, closer to the host kernel and able to modify the image’s files. Create a user and switch to it: `RUN useradd --system --uid 10001 --no-create-home app` then `USER app`.', 'Files copied in earlier are owned by root, which is good: the app can read its code but not rewrite it. If the app must write somewhere, create that directory and `chown` it to the user, or use a volume.'],
      c: ['key', 'Build as root, run as an unprivileged user. Place USER after installs and before CMD.'],
      o: { img: { s: '', sub: 'runs as uid 10001' }, file: { t: 'RUN useradd --system --uid 10001 --no-create-home app\nUSER app' } }, d: ['+ Process runs as UID 10001, not root'], m: ['yes', '+app (10001)', 'no (10 s)', '1.1 GB'] },
    { tag: 'CONCEPT', n: 'CMD vs ENTRYPOINT', h: 'CMD, ENTRYPOINT, exec form and shell form',
      p: ['`CMD` is the default command, replaced by anything you put after the image name in `docker run`. `ENTRYPOINT` is the fixed executable; `CMD` then supplies its default arguments. Use `CMD` alone for apps (`CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]`) and `ENTRYPOINT` for images that behave like a single tool (`ENTRYPOINT ["hadolint"]`) or need a startup script.', 'Always use **exec form** (a JSON array). Shell form (`CMD uvicorn app:app`) runs `/bin/sh -c "…"`, which makes `sh` PID 1; sh does not forward SIGTERM, so `docker stop` waits 10 seconds and SIGKILLs your app. That was the 10-second stop in the original file.'],
      c: ['warn', 'Shell-form CMD/ENTRYPOINT = signals never reach your app. Use JSON arrays.'],
      o: { file: { t: 'CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]' } }, d: ['+ Exec form: the app is PID 1 and receives SIGTERM'], m: ['yes', 'app (10001)', '+yes (0.4 s)', '1.1 GB'] },
    { tag: 'SOLUTION', n: 'Build & run', h: 'Build, tag and run',
      p: ['`docker build -t orders-api:dev .` sends the context, executes each instruction with BuildKit (the default builder) and tags the result. `--progress=plain` shows full output, `--no-cache` forces a fresh build, `-f docker/Dockerfile` uses a different file. Then run it: `docker run --rm -p 8000:8000 orders-api:dev`.', 'Check what you built: `docker image ls orders-api`, `docker history orders-api:dev`, `docker run --rm orders-api:dev id` (should print uid=10001). The image is now about 190 MB instead of 1.1 GB, mainly thanks to the slim base and .dockerignore.'],
      c: ['tip', 'Run `hadolint Dockerfile` (or its Docker image) in CI. It flags missing pins, shell-form CMD, apt without cleanup and more.'],
      add: ['ctr'], o: { img: { s: 'good', sub: '190 MB · uid 10001' }, ctr: { s: 'good', sub: 'uvicorn on :8000' } }, f: [['ctx', 'bk', 'acc2'], ['df', 'bk', 'acc2'], ['bk', 'img', 'good', 'build'], ['img', 'ctr', 'good', 'run']], m: ['yes', 'app (10001)', 'yes (0.4 s)', '+190 MB'] },
    { tag: 'CASE', n: 'Entrypoint script', h: 'Case: an entrypoint script for startup tasks',
      p: ['Sometimes a container must do something at start: wait for the database, render a config file from environment variables. A small `docker-entrypoint.sh` does the work and ends with `exec "$@"`, which **replaces** the script with the CMD so the app becomes PID 1 and receives signals.', '`ENTRYPOINT ["/app/docker-entrypoint.sh"]` plus `CMD ["uvicorn", …]`. Keep it short, use `set -euo pipefail`, and avoid running migrations from every replica at once (a separate one-off job is safer, covered in the capstone).'],
      c: ['key', 'Entrypoint scripts must end with exec "$@" or they become a signal-swallowing PID 1.'],
      o: { file: { t: '#!/bin/sh\nset -eu\n# …startup checks…\nexec "$@"' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: Dockerfile basics',
      table: [['Instruction', 'Use'], ['FROM', 'Pinned slim base: python:3.12-slim-bookworm'], ['WORKDIR', 'Set /app instead of cd'], ['COPY', 'From the build context (+ .dockerignore!)'], ['RUN', 'Build-time commands; clean up in the same RUN'], ['ENV', 'Runtime env defaults (PYTHONUNBUFFERED=1)'], ['EXPOSE', 'Documents the port; -p publishes'], ['USER', 'Non-root before CMD'], ['CMD', 'Exec form JSON array'], ['ENTRYPOINT', 'Fixed executable or script ending exec "$@"']],
      c: ['tip', 'Next: every code change rebuilds dependencies from scratch. Layer caching fixes that.'],
      o: { file: { t: 'Pinned, ignored, non-root, exec form.' } }, f: [['df', 'bk', 'acc2'], ['bk', 'img', 'good'], ['img', 'ctr', 'good']], m: ['yes', 'app (10001)', 'yes', '190 MB'] },
  ],
  code: { title: 'DOCKERFILE', src: `# syntax=docker/dockerfile:1
FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update \\
 && apt-get install -y --no-install-recommends libpq5 \\
 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN useradd --system --uid 10001 --no-create-home app
USER app

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]

# --- .dockerignore ---
# .git
# .venv
# __pycache__/
# *.pyc
# .env
# tests/output/

# --- build & run ---
# docker build -t orders-api:dev .
# docker run --rm -p 8000:8000 orders-api:dev
# docker run --rm orders-api:dev id      -> uid=10001(app)` },
  quiz: [
    ['Why prefer CMD ["uvicorn", …] over CMD uvicorn …?', ['Shorter', 'Exec form makes the app PID 1 so it gets signals', 'Shell form is deprecated'], 1, 'Shell form puts sh in between.'],
    ['What does EXPOSE 8000 do?', ['Publishes port 8000', 'Documents the port; -p still needed', 'Opens the firewall'], 1, 'It is metadata.'],
    ['Purpose of .dockerignore?', ['Speeds up the network', 'Excludes files (like .git, .env) from the build context', 'Ignores Dockerfile errors'], 1, 'Keeps secrets and junk out.'],
  ],
},

'layer-caching': {
  min: 13,
  learn: ['Explain how the build cache decides to reuse a layer', 'Order instructions from least to most frequently changing', 'Copy dependency manifests before source code', 'Use BuildKit cache mounts for package managers', 'Share cache in CI with --cache-from / cache-to', 'Know when caching hides problems'],
  met: ['Rebuild time', 'Layers rebuilt', 'CI minutes / day', 'Cache hits'],
  nodes: {
    s1: { x: 300, y: 70, l: 'FROM python:3.12-slim', i: 'layers', sub: 'cached', w: 360 },
    s2: { x: 300, y: 160, l: 'RUN apt-get install libpq5', i: 'layers', sub: 'cached', w: 360 },
    s3: { x: 300, y: 250, l: 'COPY . .', i: 'code', sub: '—', w: 360 },
    s4: { x: 300, y: 340, l: 'RUN pip install -r requirements.txt', i: 'layers', sub: '—', w: 360 },
    s5: { x: 300, y: 430, l: 'CMD …', i: 'play', sub: '—', w: 360 },
    edit: { k: 'user', x: 760, y: 120, l: 'Dev edits', sub: 'app/routes.py' },
    note: { k: 'text', x: 760, y: 330, w: 320, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Slow rebuilds', h: 'One-line change, four-minute rebuild',
      p: ['Asha changes a single line in `app/routes.py` and rebuilds. The build reinstalls all 80 Python packages from scratch: four minutes. CI does the same on every push, 60 times a day. The team starts batching changes to avoid builds, which makes each change riskier.', 'The Dockerfile copies the whole project before installing dependencies. Docker’s cache is invalidated at the `COPY`, so everything after it rebuilds every time.'],
      c: ['key', 'Build speed is a design property of the Dockerfile, determined by instruction order.'],
      show: ['s1', 's2', 's3', 's4', 's5', 'edit', 'note'], o: { s1: { s: 'good' }, s2: { s: 'good' }, s3: { s: 'bad', sub: 'changed → rebuild' }, s4: { s: 'bad', sub: 'rebuild (4 min)' }, s5: { s: 'bad', sub: 'rebuild' }, note: { t: 'routes.py changed → COPY . . invalidated → pip install reruns' } }, f: [['edit', 's3', 'bad', 'file changed']], m: ['!4 min 10 s', '!3 of 5', '!250', '2 / 5'] },
    { tag: 'CONCEPT', n: 'Cache rules', h: 'How the build cache decides',
      p: ['For each instruction, BuildKit computes a cache key from the parent layer plus the instruction. For `RUN`, the key is the command text: if the text and parent are unchanged, the layer is reused (it does **not** re-run the command, so `apt-get update` in a cached layer gives yesterday’s indexes). For `COPY` and `ADD`, the key includes a checksum of the copied files’ contents and metadata.', 'Once one instruction misses the cache, **every instruction after it** is rebuilt, because their parent changed. So the cache is a prefix: the longer the unchanged prefix, the faster the build.'],
      c: ['key', 'A cache miss cascades to every later instruction. Put volatile steps last.'],
      o: { note: { t: 'RUN key = parent + command text · COPY key = parent + file checksums' } }, f: [['s3', 's4', 'bad', 'cascade'], ['s4', 's5', 'bad', 'cascade']] },
    { tag: 'SOLUTION', n: 'Reorder', h: 'Copy the dependency manifest first',
      p: ['Split the copy: `COPY requirements.txt .` → `RUN pip install -r requirements.txt` → `COPY . .`. Dependencies change rarely; code changes constantly. Now a code edit only invalidates the final `COPY` and later steps; `pip install` stays cached.', 'The same pattern applies to every ecosystem: `package.json` + `package-lock.json` then `npm ci`; `go.mod` + `go.sum` then `go mod download`; `pom.xml` then `mvn dependency:go-offline`; `Gemfile.lock` then `bundle install`.'],
      c: ['tip', 'Copy lockfiles, not just manifests, so installs are reproducible and cache keys change only when versions change.'],
      o: { s3: { l: 'COPY requirements.txt .', i: 'doc', s: 'good', sub: 'cached' }, s4: { l: 'RUN pip install -r requirements.txt', s: 'good', sub: 'cached' }, s5: { l: 'COPY . .', i: 'code', s: 'acc2', sub: 'rebuild (0.3 s)' }, note: { t: 'Only the last COPY reruns on a code change' } }, f: [['edit', 's5', 'acc2', 'only this']], d: ['+ Code edits no longer reinstall packages', '+ Rebuild drops from 4 min to ~3 s'], m: ['+3 s', '+1 of 5', '+3', '+4 / 5'] },
    { tag: 'SOLUTION', n: 'Cache mounts', h: 'BuildKit cache mounts for package managers',
      p: ['When `requirements.txt` does change, pip still downloads everything again. A **cache mount** keeps pip’s download cache between builds without putting it in the image: `RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt`. Changing one package now downloads only that package.', 'It works for apt (`target=/var/cache/apt` with `sharing=locked`), npm (`/root/.npm`), Go (`/root/go/pkg/mod` and `/root/.cache/go-build`), Maven (`/root/.m2`) and Cargo. Requires the `# syntax=docker/dockerfile:1` line or a recent Docker version.'],
      c: ['key', 'Cache mounts speed up dependency changes without bloating the image.'],
      o: { s4: { sub: 'cache mount: 12 s instead of 4 min when deps change' }, note: { t: 'RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt' } }, m: ['3 s (12 s on dep change)', '1 of 5', '3', '4 / 5'] },
    { tag: 'PROBLEM', n: 'CI cold', h: 'CI runners start with an empty cache',
      p: ['Locally builds are fast now, but each CI job runs on a fresh machine with no cache, so every pipeline still takes four minutes. Layer caching only helps if the cache is there.', 'You could keep a long-lived build machine, but ephemeral runners are better for security and reproducibility. The answer is to export the cache somewhere and import it on the next run.'],
      c: ['warn', 'A fresh CI runner has no layers. Without an exported cache, every pipeline is a cold build.'],
      o: { s1: { s: 'bad', sub: 'miss (fresh runner)' }, s2: { s: 'bad', sub: 'miss' }, s3: { s: 'bad', sub: 'miss' }, s4: { s: 'bad', sub: 'miss' }, s5: { s: 'bad', sub: 'miss' }, note: { t: 'CI: every job starts cold → 4 min' } }, f: [], m: ['!4 min (CI)', '!5 of 5', '!250', '0 / 5'] },
    { tag: 'SOLUTION', n: 'Remote cache', h: 'Sharing cache: cache-to and cache-from',
      p: ['With buildx, export the cache to a registry or the CI provider’s cache: `docker buildx build --cache-to type=registry,ref=ghcr.io/acme/orders-api:buildcache,mode=max --cache-from type=registry,ref=ghcr.io/acme/orders-api:buildcache -t … --push .` GitHub Actions can use `type=gha` instead.', '`mode=max` also caches intermediate stages of multi-stage builds. The next job downloads cache metadata, sees most layers unchanged, and reuses them. CI builds drop to around 30 seconds.'],
      c: ['tip', 'Keep the cache under a separate tag (buildcache) so it never gets deployed.'],
      o: { s1: { s: 'good', sub: 'cache from registry' }, s2: { s: 'good', sub: 'cached' }, s3: { s: 'good', sub: 'cached' }, s4: { s: 'good', sub: 'cached' }, s5: { s: 'acc2', sub: 'rebuild' }, note: { t: '--cache-from/--cache-to type=registry,ref=…:buildcache,mode=max' } }, f: [['edit', 's5', 'acc2']], d: ['+ CI reuses layers across runs', '+ Pipeline time ~30 s'], m: ['+30 s (CI)', '+1 of 5', '+30', '+4 / 5'] },
    { tag: 'CASE', n: 'Stale cache', h: 'Case: when the cache gives you old things',
      p: ['The cache reuses a `RUN apt-get update && apt-get install …` layer for months, so the image never receives security updates, even though the Dockerfile is “rebuilt” daily. Similarly, `RUN git clone …` or `RUN curl …/latest.tar.gz` stays frozen at whatever it fetched first.', 'Rebuild with `--pull --no-cache` on a schedule (e.g. nightly or weekly) to pick up base image and package updates, and pin what you download by version and checksum so changes are explicit.'],
      c: ['warn', 'Fast builds can be stale builds. Schedule fresh `--pull --no-cache` builds.'],
      o: { s2: { s: 'bad', sub: 'cached for 94 days · 12 CVEs' }, note: { t: 'Weekly: docker build --pull --no-cache …' } } },
    { tag: 'CASE', n: 'Small context', h: 'Case: context size and COPY scope',
      p: ['Every build first sends the context. A 2 GB folder (datasets, `node_modules`, `.git`) makes every build slow before any instruction runs, and `COPY . .` can be invalidated by irrelevant files changing (logs, editor swap files). A tight `.dockerignore` fixes both.', 'Prefer copying only what the app needs (`COPY app/ ./app/`) over `COPY . .`, so README or test edits do not trigger rebuilds of runtime layers.'],
      c: ['tip', 'The first line of build output shows the context size. Keep it in kilobytes or a few megabytes.'],
      o: { note: { t: '=> [internal] load build context  transferring context: 1.8MB → 140kB' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: layer caching',
      table: [['Rule', 'Detail'], ['Cache is a prefix', 'First miss rebuilds everything after'], ['Order', 'Base → OS packages → deps manifest → install → code'], ['RUN key', 'Command text (not results)'], ['COPY key', 'File contents'], ['Cache mounts', 'RUN --mount=type=cache,target=…'], ['CI', 'buildx --cache-from / --cache-to'], ['Freshness', 'Scheduled --pull --no-cache builds'], ['Context', 'Tight .dockerignore, narrow COPY']],
      c: ['tip', 'Next: compilers and dev tools do not belong in the final image. Multi-stage builds.'],
      show: ['s1', 's2', 's3', 's4', 's5', 'edit', 'note'], o: { s2: { s: 'good', sub: 'cached (refreshed weekly)' }, note: { t: 'Volatile last, cache shared, refreshed on schedule.' } }, m: ['3 s / 30 s CI', '1 of 5', '30', '4 / 5'] },
  ],
  code: { title: 'DOCKERFILE + CI', src: `# syntax=docker/dockerfile:1
FROM python:3.12-slim-bookworm
WORKDIR /app

RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \\
    --mount=type=cache,target=/var/lib/apt,sharing=locked \\
    rm -f /etc/apt/apt.conf.d/docker-clean \\
 && apt-get update && apt-get install -y --no-install-recommends libpq5

COPY requirements.txt .                       # changes rarely
RUN --mount=type=cache,target=/root/.cache/pip \\
    pip install -r requirements.txt

COPY app/ ./app/                              # changes often: last
USER 10001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

# --- CI build with a shared registry cache ---
# docker buildx build \\
#   --cache-from type=registry,ref=ghcr.io/acme/orders-api:buildcache \\
#   --cache-to   type=registry,ref=ghcr.io/acme/orders-api:buildcache,mode=max \\
#   -t ghcr.io/acme/orders-api:$GIT_SHA --push .

# --- weekly fresh build ---
# docker build --pull --no-cache -t orders-api:weekly .` },
  quiz: [
    ['Why copy requirements.txt before the source code?', ['Required by pip', 'So code changes do not invalidate the dependency install layer', 'Smaller image'], 1, 'Volatile files go last.'],
    ['A RUN apt-get update layer is cached. What happens on rebuild?', ['apt-get update reruns', 'The old layer is reused; indexes may be stale', 'Build fails'], 1, 'RUN cache keys are the command text.'],
    ['Why export cache with --cache-to in CI?', ['To deploy the cache', 'Fresh runners start with no layers otherwise', 'To compress images'], 1, 'Import it next run with --cache-from.'],
  ],
},

'multi-stage': {
  min: 13,
  learn: ['Explain why build tools should not ship to production', 'Write a multi-stage Dockerfile with named stages', 'Copy artifacts between stages with COPY --from', 'Apply the pattern to Python, Node and Go', 'Use target stages for tests and development', 'Run stages in parallel with BuildKit'],
  met: ['Image size', 'Packages in image', 'CVEs reported', 'Build time'],
  nodes: {
    b: { x: 200, y: 160, l: 'Stage “build”', i: 'tool', sub: 'compilers · headers · dev deps', w: 260 },
    art: { k: 'doc', x: 500, y: 160, l: 'Artifacts', i: 'layers', sub: 'wheels / dist / binary', w: 200 },
    r: { x: 800, y: 160, l: 'Stage “runtime”', i: 'server', sub: 'slim base + artifacts', w: 240 },
    t: { x: 200, y: 360, l: 'Stage “test”', i: 'check', sub: 'pytest / npm test', w: 220 },
    note: { k: 'text', x: 650, y: 380, w: 400, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Compilers in prod', h: 'gcc, headers and 400 packages in production',
      p: ['The orders API needs `psycopg` built from source and a few packages with C extensions, so the Dockerfile installs `build-essential` and `libpq-dev`. The resulting image is 620 MB and contains gcc, make, header files and pip’s caches. The scanner reports 140 CVEs, most in packages the running app never uses.', 'Worse, an attacker who gets a shell inside the container finds a full compiler toolchain waiting for them. Everything needed to *build* the app is also shipped to *run* it.'],
      c: ['key', 'Build-time needs and run-time needs are different. One image should not carry both.'],
      show: ['b', 'note'], o: { b: { l: 'Single stage', s: 'bad', sub: 'gcc · libpq-dev · app · caches' }, note: { t: '620 MB · 410 packages · 140 CVEs' } }, m: ['!620 MB', '!410', '!140', '2 min'] },
    { tag: 'CONCEPT', n: 'Stages', h: 'Multiple FROM lines, one final image',
      p: ['A Dockerfile can have several `FROM` instructions; each starts a new **stage** with a fresh filesystem. Name them: `FROM python:3.12-slim AS build`. Only the **last** stage (or the one you pick with `--target`) becomes the image; earlier stages exist only during the build.', 'Later stages copy just what they need from earlier ones: `COPY --from=build /wheels /wheels`. Compilers, headers, source trees and caches stay behind in the build stage and never reach the final image.'],
      c: ['key', 'Build big, ship small: heavy stage to produce artifacts, slim stage to run them.'],
      show: ['b', 'art', 'r', 'note'], o: { b: { l: 'Stage “build”', s: '', sub: 'compilers · headers · dev deps' }, note: { t: 'FROM … AS build  →  FROM … AS runtime  +  COPY --from=build' } }, f: [['b', 'art', 'acc2', 'produce'], ['art', 'r', 'good', 'COPY --from=build']] },
    { tag: 'SOLUTION', n: 'Python', h: 'Python: build wheels, install them in a slim stage',
      p: ['In the `build` stage install `build-essential libpq-dev`, then `pip wheel --wheel-dir /wheels -r requirements.txt` compiles every dependency into a wheel. In the `runtime` stage, start again from `python:3.12-slim`, install only the runtime library `libpq5`, copy `/wheels`, and `pip install --no-index --find-links /wheels`.', 'An alternative is building a virtual environment in the first stage (`python -m venv /opt/venv`) and copying the whole `/opt/venv`, which works well as long as both stages use the same base and Python path.'],
      c: ['tip', 'Runtime libraries (libpq5) stay; development headers (libpq-dev) and compilers go.'],
      o: { art: { sub: '/wheels/*.whl (18 MB)' }, r: { s: 'good', sub: 'python:3.12-slim + libpq5 + wheels' }, note: { t: 'build: gcc + pip wheel · runtime: pip install --no-index /wheels' } }, f: [['b', 'art', 'acc2', 'pip wheel'], ['art', 'r', 'good', 'install wheels']], d: ['+ Compilers and headers left in the build stage', '+ Image down to 165 MB'], m: ['+165 MB', '+105', '+31', '2 min'] },
    { tag: 'SOLUTION', n: 'Node', h: 'Node: build assets, ship only dist and prod deps',
      p: ['For a Node/TypeScript service, the build stage runs `npm ci` (all deps including TypeScript and bundlers) and `npm run build`. A second stage runs `npm ci --omit=dev` for production dependencies only. The runtime stage (`node:22-slim`) copies `dist/` and the production `node_modules`.', 'For a static frontend, the runtime stage does not need Node at all: copy `dist/` into `nginx:1.27-alpine` (or a tiny static server) and you ship a 25 MB image instead of 1 GB of `node_modules`.'],
      c: ['tip', 'Frontend builds: the final stage is a web server serving files, not Node.'],
      o: { note: { t: 'FROM node:22 AS build → npm ci && npm run build\nFROM nginx:1.27-alpine → COPY --from=build /app/dist /usr/share/nginx/html' } } },
    { tag: 'SOLUTION', n: 'Go', h: 'Go: a static binary on a tiny base',
      p: ['Compiled languages benefit most. Build with `golang:1.23`, `CGO_ENABLED=0 go build -o /out/api ./cmd/api` produces a static binary. The runtime stage can be `gcr.io/distroless/static-debian12:nonroot` (no shell, no package manager, about 2 MB) or even `scratch` (empty) plus CA certificates.', 'The result is often 10–20 MB in total, with almost nothing for a scanner to flag or an attacker to use.'],
      c: ['key', 'For static binaries the runtime stage can be distroless or scratch: nothing but your program.'],
      o: { r: { sub: 'distroless/static:nonroot + 12 MB binary' }, note: { t: 'golang:1.23 (850 MB) → distroless static (14 MB)' } } },
    { tag: 'SOLUTION', n: 'Test stage', h: 'Stages for tests and development',
      p: ['Add a `test` stage that builds on the build stage, installs dev requirements and runs the tests: `FROM build AS test` → `RUN pytest -q`. CI runs `docker build --target test .`; if tests fail, the build fails, and the runtime image never includes pytest.', 'A `dev` stage with reload tools and debuggers can serve local development through Compose (`target: dev`), while production builds the default final stage. One Dockerfile, several purpose-built images.'],
      c: ['tip', 'Use `--target` to build a specific stage. The default is the last stage, so put runtime last.'],
      add: ['t'], o: { t: { s: 'good', sub: 'pytest: 214 passed' } }, f: [['b', 't', 'acc2', 'FROM build AS test'], ['b', 'art', 'acc2'], ['art', 'r', 'good']] },
    { tag: 'CONCEPT', n: 'Parallel', h: 'BuildKit builds independent stages in parallel',
      p: ['BuildKit builds a dependency graph of stages. Stages that do not depend on each other (say, a frontend asset build and a backend wheel build) run in parallel, and stages that the target does not need are skipped entirely. `docker build --target runtime` will not run the test stage unless runtime depends on it.', 'This also means the order of stages in the file is about readability; dependencies come from `FROM <stage>` and `COPY --from=<stage>`.'],
      c: ['tip', '`COPY --from` can also pull from any image: `COPY --from=ghcr.io/astral-sh/uv:0.5 /uv /bin/uv`.'],
      o: { note: { t: 'frontend-build ─┐\n                 ├→ runtime\nbackend-build ──┘   (run in parallel)' } } },
    { tag: 'CASE', n: 'Debugging', h: 'Case: debugging a minimal image',
      p: ['The distroless runtime has no shell, so `docker exec -it api sh` fails. That is a feature, but you still need to debug sometimes. Options: run a `debug` variant tag of the base (distroless ships `:debug` with busybox), attach a debug container sharing the namespaces (`docker run -it --pid container:api --net container:api busybox`), or use `docker debug` in recent Docker Desktop versions.', 'Do not add a shell back into production images “just in case”. Keep the runtime minimal and bring tools to it when needed.'],
      c: ['key', 'Minimal images: bring the toolbox to the container, do not ship it inside.'],
      o: { note: { t: 'docker run -it --rm --pid container:api --net container:api nicolaka/netshoot' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: multi-stage builds',
      table: [['Idea', 'How'], ['Named stage', 'FROM image AS build'], ['Copy artifacts', 'COPY --from=build /out /app'], ['Python', 'pip wheel in build, install wheels in slim'], ['Node', 'npm run build → nginx or node:slim + prod deps'], ['Go', 'CGO_ENABLED=0 → distroless/scratch'], ['Tests', 'FROM build AS test; --target test in CI'], ['Default', 'Last stage = final image'], ['Debug', 'Ephemeral debug container, not a shell in prod']],
      c: ['tip', 'Next: squeezing images further with base choice, .dockerignore and slim runtimes.'],
      show: ['b', 'art', 'r', 't', 'note'], o: { note: { t: '620 MB → 165 MB (Python) · 14 MB (Go)' } }, f: [['b', 'art', 'acc2'], ['art', 'r', 'good'], ['b', 't', 'acc2']], m: ['165 MB', '105', '31', '2 min'] },
  ],
  code: { title: 'DOCKERFILE', src: `# syntax=docker/dockerfile:1
FROM python:3.12-slim-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends build-essential libpq-dev \\
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \\
    pip wheel --wheel-dir /wheels -r requirements.txt

FROM build AS test
COPY requirements-dev.txt .
RUN pip install -r requirements.txt -r requirements-dev.txt
COPY . .
RUN pytest -q

FROM python:3.12-slim-bookworm AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends libpq5 \\
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir --no-index --find-links /wheels /wheels/* && rm -rf /wheels
COPY app/ ./app/
RUN useradd --system --uid 10001 app
USER app
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

# docker build --target test .            # CI: run tests
# docker build -t orders-api:1.5 .        # final runtime image` },
  quiz: [
    ['Which stage becomes the image by default?', ['The first', 'The last (unless --target)', 'The largest'], 1, 'Put the runtime stage last.'],
    ['What does COPY --from=build do?', ['Downloads from the internet', 'Copies files from another stage into this one', 'Copies the build context'], 1, 'Only chosen artifacts cross over.'],
    ['Why is libpq5 kept but libpq-dev dropped?', ['Licensing', 'The runtime needs the shared library, only the build needs headers', 'libpq-dev is larger'], 1, 'Runtime vs build-time dependencies.'],
  ],
},

'image-size': {
  min: 12,
  learn: ['Measure image size and find heavy layers', 'Compare base images: full, slim, alpine, distroless, scratch', 'Write an effective .dockerignore', 'Remove package manager caches correctly', 'Understand the trade-offs of very small images', 'Set a size budget and enforce it in CI'],
  met: ['Image size', 'Pull time (cold)', 'Startup on new node', 'Packages'],
  nodes: {
    full: { x: 160, y: 90, l: 'python:3.12', i: 'layers', sub: '1.0 GB · Debian full', w: 230 },
    slim: { x: 160, y: 200, l: 'python:3.12-slim', i: 'layers', sub: '125 MB', w: 230 },
    alp: { x: 160, y: 310, l: 'python:3.12-alpine', i: 'layers', sub: '50 MB · musl', w: 230 },
    dl: { x: 160, y: 420, l: 'distroless/python3', i: 'shield', sub: '~55 MB · no shell', w: 230 },
    img: { x: 560, y: 250, l: 'orders-api', i: 'server', sub: '—', w: 210 },
    plot: { k: 'plot', x: 870, y: 200, w: 230, h: 200, l: 'SIZE BY LAYER' },
    note: { k: 'text', x: 870, y: 440, w: 260, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Slow scale-up', h: 'New nodes take 90 seconds to start a container',
      p: ['During a traffic spike the platform adds two new servers. Each must pull the 1.2 GB image before starting anything: 90 seconds of waiting while the existing servers drown. CI also spends a minute pushing and pulling the image on each run, and storage costs in the registry keep climbing.', 'Size is not vanity. It affects scale-up time, deploy time, CI cost and attack surface. And most of those bytes are things the app never touches.'],
      c: ['key', 'Smaller images start faster on cold machines and expose less to attackers.'],
      show: ['full', 'img', 'plot', 'note'], o: { img: { s: 'bad', sub: '1.2 GB' }, plot: { pts: [[10, 85, 'base 1.0 GB', 'bad'], [35, 20, 'deps'], [60, 12, '.git + data'], [85, 3, 'code']] }, note: { t: 'Cold pull 1.2 GB ≈ 90 s on a new node' } }, f: [['full', 'img', 'bad', 'FROM']], m: ['!1.2 GB', '!90 s', '!95 s', '!430'] },
    { tag: 'SOLUTION', n: 'Measure', h: 'Measure first: history and dive',
      p: ['`docker image ls orders-api` shows the total; `docker history --no-trunc orders-api:1.4` lists each layer’s size and the instruction that created it. The `dive` tool goes further: it shows the files in each layer and highlights wasted space (files added and later deleted or overwritten).', 'Here three things dominate: the full `python:3.12` base (1 GB), a 140 MB `.git` directory plus test datasets copied by `COPY . .`, and 60 MB of pip and apt caches.'],
      c: ['tip', 'Optimise the biggest layer first. Shaving the code layer from 3 MB to 2 MB is irrelevant next to a 1 GB base.'],
      o: { note: { t: 'docker history: FROM 1.0 GB · COPY . . 150 MB · pip 61 MB (cache incl.)' } } },
    { tag: 'CONCEPT', n: 'Bases', h: 'Choosing a base image',
      p: ['**Full** images (`python:3.12`) include compilers and many libraries: convenient for building, wasteful for running. **Slim** (`-slim`, Debian minimal) keeps glibc and apt with far fewer packages: the best default runtime for most interpreted apps. **Alpine** uses musl libc and BusyBox: tiny, but binary wheels built for glibc may not install, DNS and threading behave slightly differently, and builds can become slower when packages must compile from source.', '**Distroless** images contain the runtime and its libraries only: no shell, no package manager. **scratch** is empty, perfect for static binaries. Smaller bases mean fewer CVEs, but less debugging convenience.'],
      c: ['key', 'Default: slim. Static binaries: distroless/scratch. Alpine only if you have tested it with your dependencies.'],
      show: ['full', 'slim', 'alp', 'dl', 'img', 'plot', 'note'], o: { note: { t: 'full 1.0 GB · slim 125 MB · alpine 50 MB · distroless ~55 MB' } } },
    { tag: 'SOLUTION', n: 'Slim base', h: 'Switch to slim plus multi-stage',
      p: ['Using the multi-stage Dockerfile from the previous lesson, the runtime stage is `python:3.12-slim-bookworm`, with only `libpq5` added. The base contribution falls from 1 GB to about 125 MB uncompressed.', 'Registries store and transfer **compressed** layers, so the pull is smaller still: the slim base is roughly 45 MB on the wire.'],
      c: ['tip', '`docker image ls` shows uncompressed size; the registry UI usually shows compressed size. Compare like with like.'],
      o: { slim: { s: 'good' }, full: { s: '' }, img: { s: 'acc2', sub: '330 MB' }, plot: { pts: [[10, 18, 'base 125 MB', 'hl'], [35, 20, 'deps'], [60, 12, '.git + data', 'bad'], [85, 3, 'code']] } }, f: [['slim', 'img', 'good', 'FROM']], d: ['+ Runtime base 1 GB → 125 MB'], m: ['+330 MB', '+30 s', '+32 s', '+180'] },
    { tag: 'SOLUTION', n: '.dockerignore', h: 'A real .dockerignore',
      p: ['Exclude everything the image does not need: `.git`, `.github`, `.venv`, `node_modules`, `__pycache__`, `*.pyc`, `tests/`, `docs/`, `data/`, `*.log`, `.env*`, `Dockerfile*`, `compose*.yaml`, editor folders. You can invert it: start with `*` (ignore everything) and re-include `!app/`, `!requirements.txt`.', 'This removes the 150 MB of repository history and test data and makes the build context tiny, which also speeds up every build.'],
      c: ['warn', 'Without .dockerignore, `COPY . .` copies `.env` and `.git`, including secrets that were “deleted” in earlier commits.'],
      o: { img: { sub: '180 MB' }, plot: { pts: [[10, 18, 'base 125 MB', 'hl'], [35, 20, 'deps'], [60, 1, '.git gone', 'hl'], [85, 3, 'code']] }, note: { t: '*\n!app/\n!requirements.txt' } }, d: ['+ .git, tests and data excluded'], m: ['+180 MB', '+16 s', '+18 s', '180'] },
    { tag: 'SOLUTION', n: 'Caches', h: 'Remove caches in the same layer',
      p: ['`pip install --no-cache-dir` (or a BuildKit cache mount) keeps pip’s cache out of the layer. For apt: `--no-install-recommends` and `rm -rf /var/lib/apt/lists/*` in the same `RUN`. For npm: `npm ci --omit=dev && npm cache clean --force`. For apk: `apk add --no-cache`.', 'Also avoid installing debugging tools (vim, curl, wget) in runtime images unless the app needs them; a health check can usually be a tiny script in the app’s language.'],
      c: ['tip', 'Cleanup in a later RUN does not help: layers only add. Same RUN, or a cache mount.'],
      o: { img: { s: 'good', sub: '165 MB' }, plot: { pts: [[10, 18, 'base', 'hl'], [35, 12, 'deps (no cache)', 'hl'], [60, 1, ''], [85, 3, 'code']] } }, m: ['+165 MB', '+14 s', '+16 s', '+105'] },
    { tag: 'CASE', n: 'Trade-offs', h: 'Case: when smaller is not better',
      p: ['A team switched to Alpine and the build time tripled: `numpy` and `pandas` have no musl wheels for their versions, so they compiled from source. Another team chose distroless and then had no way to run their usual `curl` health check, so they added a shell back, undoing the benefit.', 'Treat size as one goal among several: compatibility, build speed, debuggability and security updates. The slim + multi-stage combination captures most of the gains with very few surprises.'],
      c: ['key', 'Go from 1 GB to 150 MB easily; think hard before chasing the last 50 MB.'],
      add: ['alp', 'dl'], o: { alp: { s: 'bad', sub: 'numpy compiles from source: +6 min build' }, dl: { sub: 'no shell → health check needs another approach' } } },
    { tag: 'SOLUTION', n: 'Budget', h: 'Enforce a size budget in CI',
      p: ['Regressions creep in: someone adds `COPY . .` back, or a heavy dependency. Add a CI step that fails if the image exceeds a budget: `size=$(docker image inspect -f "{{.Size}}" "$IMAGE")` and compare it with, say, 250 MB.', 'Show the size in the pull request so reviewers notice changes, just like test coverage.'],
      c: ['tip', 'What gets measured in CI stays small.'],
      o: { note: { t: 'CI: image 165 MB ≤ budget 250 MB ✓' } }, m: ['165 MB', '14 s', '16 s', '105'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: smaller images',
      table: [['Technique', 'Typical saving'], ['Slim base instead of full', '~900 MB'], ['Multi-stage (no compilers)', '200–500 MB'], ['.dockerignore (.git, data)', '10–500 MB'], ['No package caches', '20–100 MB'], ['--no-install-recommends', '10–100 MB'], ['Distroless/scratch for binaries', 'down to 2–20 MB'], ['Measure', 'docker history, dive'], ['Guard', 'Size budget in CI']],
      c: ['tip', 'Next: configuring builds with arguments, and using secrets during builds without leaking them.'],
      show: ['full', 'slim', 'alp', 'dl', 'img', 'plot', 'note'], o: { alp: { s: '', sub: '50 MB · musl' }, dl: { sub: '~55 MB · no shell' }, note: { t: '1.2 GB → 165 MB without changing app code.' } }, m: ['165 MB', '14 s', '16 s', '105'] },
  ],
  code: { title: 'DOCKERIGNORE + BASH', src: `# .dockerignore (allow-list style)
*
!app/
!requirements.txt
!pyproject.toml

# Measure
docker image ls orders-api
docker history --no-trunc orders-api:1.5 | head -20
# dive orders-api:1.5

# Package caches: clean in the same layer
# RUN apt-get update && apt-get install -y --no-install-recommends libpq5 && rm -rf /var/lib/apt/lists/*
# RUN pip install --no-cache-dir -r requirements.txt
# RUN npm ci --omit=dev && npm cache clean --force
# RUN apk add --no-cache libpq

# CI size budget
IMAGE=orders-api:1.5
size=$(docker image inspect -f '{{.Size}}' "$IMAGE")
budget=$((250 * 1024 * 1024))
echo "image: $((size / 1024 / 1024)) MB"
[ "$size" -le "$budget" ] || { echo "image exceeds 250 MB budget"; exit 1; }` },
  quiz: [
    ['Best default runtime base for a Python web app?', ['python:3.12 (full)', 'python:3.12-slim', 'scratch'], 1, 'Slim: small with glibc and apt.'],
    ['Why can Alpine make Python builds slower?', ['Slow CPU', 'musl libc means many wheels must compile from source', 'Alpine has no pip'], 1, 'glibc wheels do not install on musl.'],
    ['Cleaning apt lists in a separate later RUN…', ['Saves space', 'Does not reduce image size', 'Breaks apt'], 1, 'Layers only add.'],
  ],
},

'build-args-secrets': {
  min: 13,
  learn: ['Use ARG for build-time configuration', 'Understand ARG vs ENV and scope across stages', 'See how secrets leak through ARG, ENV, COPY and history', 'Use BuildKit secret mounts (--secret) safely', 'Use SSH mounts for private git dependencies', 'Keep runtime secrets out of images entirely'],
  met: ['Secret in image', 'Visible in history', 'Configurable builds', 'Runtime secrets'],
  nodes: {
    ci: { x: 120, y: 230, l: 'CI / laptop', i: 'gear', sub: 'docker build', w: 180 },
    sec: { k: 'doc', x: 120, y: 420, l: 'Secret', i: 'key', sub: 'NPM_TOKEN / pip index token', w: 220 },
    bk: { x: 420, y: 230, l: 'BuildKit', i: 'layers', sub: 'builds layers', w: 180 },
    img: { k: 'db', x: 720, y: 230, l: 'Image', i: 'layers', sub: 'pushed to registry', w: 200, h: 80 },
    hist: { k: 'text', x: 720, y: 420, w: 360, l: 'docker history / inspect', t: '—' },
    rt: { x: 720, y: 80, l: 'Runtime', i: 'server', sub: 'env / secret files', w: 190 },
  },
  steps: [
    { tag: 'SETUP', n: 'Leaked token', h: 'A private package token, readable by anyone who pulls',
      p: ['The API depends on a private Python package from the company’s package index, which needs a token. Ravi passed it as a build argument: `ARG PIP_TOKEN` and `RUN pip install --index-url https://__token__:$PIP_TOKEN@pypi.acme.dev/simple …`. It works. The image is pushed to a registry that 40 contractors can pull.', 'Anyone with the image runs `docker history --no-trunc` and reads the token in plain text in the RUN line. Build args are recorded in image metadata. The token has write access to the package index.'],
      c: ['warn', 'Build args and ENV values are stored in the image. Never pass secrets through them.'],
      show: ['ci', 'sec', 'bk', 'img', 'hist'], o: { img: { s: 'bad', sub: 'contains token in metadata' }, hist: { t: 'RUN |1 PIP_TOKEN=pt_live_9x… /bin/sh -c pip install …' } }, f: [['sec', 'ci', 'acc2'], ['ci', 'bk', 'bad', '--build-arg PIP_TOKEN'], ['bk', 'img', 'bad', 'recorded']], m: ['!yes', '!yes', 'yes', '?'] },
    { tag: 'CONCEPT', n: 'ARG', h: 'ARG: build-time configuration',
      p: ['`ARG` declares a variable available only during the build, set with `--build-arg NAME=value`, with an optional default: `ARG PYTHON_VERSION=3.12`. It can even parameterise the base: `ARG PYTHON_VERSION=3.12` before `FROM python:${PYTHON_VERSION}-slim`. ARGs declared before FROM must be redeclared inside a stage to be used there; each stage has its own scope.', '`ENV` sets variables that persist into the running container. A common pattern copies a build arg into an env var for the app (`ARG APP_VERSION` + `ENV APP_VERSION=$APP_VERSION`) so `/health` can report its version. That is fine for versions and feature flags, never for secrets.'],
      c: ['key', 'ARG = build time only (but recorded). ENV = baked into the image and every container.'],
      o: { hist: { t: 'ARG PYTHON_VERSION=3.12\nFROM python:${PYTHON_VERSION}-slim\nARG APP_VERSION\nENV APP_VERSION=$APP_VERSION' } }, f: [['ci', 'bk', 'acc2', '--build-arg APP_VERSION=1.5.0']] },
    { tag: 'PROBLEM', n: 'Leak paths', h: 'All the ways secrets end up in images',
      p: ['**ARG/ENV**: visible in `docker history` and `docker inspect`. **COPY**: `COPY .npmrc .` or `COPY . .` with a `.env` in the context puts the file in a layer; deleting it in a later RUN does not remove it from that layer, and anyone can extract layers with `docker save`. **RUN output**: a script that echoes the token writes it to build logs, which CI may keep for months.', 'Multi-stage builds help only partially: a secret used in a build stage does not reach the final image, but intermediate stages can be cached and pushed with `--cache-to mode=max`, carrying the secret into the cache.'],
      c: ['warn', 'If a secret was ever in a pushed image or cache, treat it as leaked: rotate it.'],
      o: { hist: { t: 'ARG/ENV → history · COPY .npmrc → layer · echo $TOKEN → CI logs · cache-to → registry' } } },
    { tag: 'SOLUTION', n: 'Secret mounts', h: 'BuildKit secret mounts',
      p: ['BuildKit can mount a secret file into a single RUN without writing it to any layer or metadata: `RUN --mount=type=secret,id=pip_token PIP_TOKEN=$(cat /run/secrets/pip_token) pip install …`. Provide it at build time: `docker build --secret id=pip_token,env=PIP_TOKEN .` (from an environment variable) or `--secret id=pip_token,src=./token.txt` (from a file).', 'The secret exists only in a temporary tmpfs for the duration of that RUN. `docker history` shows the RUN instruction but no value, and the layer contains only the installed packages. You can also mount it straight at the path a tool expects: `--mount=type=secret,id=npmrc,target=/root/.npmrc`.'],
      c: ['key', 'Secrets for builds go through `--secret` and `RUN --mount=type=secret`. Nothing else.'],
      o: { img: { s: 'good', sub: 'packages only, no token' }, hist: { t: 'RUN /bin/sh -c PIP_TOKEN=$(cat /run/secrets/pip_token) pip install … (no value)' } }, f: [['sec', 'ci', 'acc2'], ['ci', 'bk', 'good', '--secret id=pip_token'], ['bk', 'img', 'good', 'no secret in layers']], d: ['+ Token used during the build only', '- Token no longer in history or layers'], m: ['+no', '+no', 'yes', '?'] },
    { tag: 'SOLUTION', n: 'SSH mounts', h: 'SSH mounts for private git repositories',
      p: ['For dependencies pulled from private git repositories, forward your SSH agent into one RUN: `RUN --mount=type=ssh pip install git+ssh://git@github.com/acme/lib.git` and build with `docker build --ssh default .`. The private key never enters the build; only the agent socket is available for that step.', 'Add the git host’s key to `known_hosts` in the image first (`ssh-keyscan github.com >> /etc/ssh/ssh_known_hosts` in the build stage), rather than disabling host key checks.'],
      c: ['tip', 'In CI, prefer short-lived tokens (OIDC, deploy tokens scoped read-only) over personal SSH keys.'],
      o: { hist: { t: 'RUN --mount=type=ssh pip install git+ssh://git@github.com/acme/lib.git' } } },
    { tag: 'SOLUTION', n: 'Rotate', h: 'Clean up after the leak',
      p: ['Fixing the Dockerfile does not un-leak the token. Rotate it immediately at the package index, then delete or overwrite affected image tags and build caches in the registry, and check the index’s audit log for unexpected use.', 'Add automated checks: secret scanners on the repository (gitleaks, trufflehog), and on images (`trivy image --scanners secret`). They catch tokens in layers, history and files before you push.'],
      c: ['key', 'Leaked = rotate. Then make the leak impossible to repeat with scanners in CI.'],
      o: { hist: { t: 'trivy image --scanners secret orders-api:1.5 → 0 secrets found' } }, m: ['no', 'no', 'yes', '?'] },
    { tag: 'CONCEPT', n: 'Runtime secrets', h: 'Runtime secrets do not belong in images at all',
      p: ['The database password, API keys and signing keys are needed when the container **runs**, and they differ between staging and production. They must not be in the image, even safely: supply them at run time as environment variables from a secret store, or better as files mounted read-only (Docker/Compose secrets, Kubernetes Secrets, a cloud secrets manager).', 'The same image then runs in every environment with different secrets, which is exactly the build-once-deploy-many model. Module 07 covers configuration and secrets at runtime.'],
      c: ['key', 'Image = code + dependencies. Secrets are injected per environment at run time.'],
      add: ['rt'], o: { rt: { s: 'good', sub: '/run/secrets/db_password (ro)' } }, f: [['bk', 'img', 'good'], ['img', 'rt', 'good', 'same image'], ['sec', 'rt', 'acc2', 'mounted at run time']], m: ['no', 'no', 'yes', '+mounted files'] },
    { tag: 'CASE', n: 'Labels', h: 'Case: useful build args and OCI labels',
      p: ['Build args shine for non-secret metadata. Pass the git commit and version: `--build-arg GIT_SHA=$(git rev-parse HEAD) --build-arg VERSION=1.5.0`, and record them as OCI labels: `LABEL org.opencontainers.image.revision=$GIT_SHA org.opencontainers.image.version=$VERSION org.opencontainers.image.source=https://github.com/acme/orders-api`.', 'Now `docker inspect` on any running container tells you exactly which commit it was built from, and registries display the source link.'],
      c: ['tip', 'Put frequently changing ARGs (like GIT_SHA) late in the Dockerfile; changing an ARG used early invalidates the cache from there on.'],
      o: { hist: { t: 'LABEL org.opencontainers.image.revision=9f2c1e7 org.opencontainers.image.version=1.5.0' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: build args and build secrets',
      table: [['Need', 'Use'], ['Build configuration', 'ARG + --build-arg (non-secret)'], ['App sees value', 'ENV (non-secret)'], ['Build-time secret', 'RUN --mount=type=secret + --secret id=…'], ['Private git', 'RUN --mount=type=ssh + --ssh default'], ['Runtime secret', 'Injected at run time, never in image'], ['Metadata', 'OCI labels from ARG'], ['Detect leaks', 'gitleaks, trivy --scanners secret'], ['After a leak', 'Rotate, purge images and caches']],
      c: ['tip', 'Module 06 complete. Next: where container data lives, and how containers talk to each other.'],
      o: { hist: { t: 'ARGs for metadata, mounts for secrets, runtime for credentials.' } }, f: [['ci', 'bk', 'good'], ['bk', 'img', 'good'], ['img', 'rt', 'good'], ['sec', 'rt', 'acc2']], m: ['no', 'no', 'yes', 'mounted files'] },
  ],
  code: { title: 'DOCKERFILE + BASH', src: `# syntax=docker/dockerfile:1
ARG PYTHON_VERSION=3.12
FROM python:\${PYTHON_VERSION}-slim-bookworm AS build
WORKDIR /src
COPY requirements.txt .
# Secret only exists during this RUN, never in a layer or history
RUN --mount=type=secret,id=pip_token \\
    --mount=type=cache,target=/root/.cache/pip \\
    PIP_TOKEN=$(cat /run/secrets/pip_token) \\
    pip wheel --wheel-dir /wheels \\
      --extra-index-url "https://__token__:$PIP_TOKEN@pypi.acme.dev/simple" \\
      -r requirements.txt

FROM python:\${PYTHON_VERSION}-slim-bookworm
WORKDIR /app
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir --no-index --find-links /wheels /wheels/* && rm -rf /wheels
COPY app/ ./app/
ARG VERSION=dev
ARG GIT_SHA=unknown
ENV APP_VERSION=$VERSION
LABEL org.opencontainers.image.version=$VERSION \\
      org.opencontainers.image.revision=$GIT_SHA
USER 10001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

# --- build ---
# export PIP_TOKEN=...            # from your CI secret store
# docker build --secret id=pip_token,env=PIP_TOKEN \\
#   --build-arg VERSION=1.5.0 --build-arg GIT_SHA=$(git rev-parse --short HEAD) \\
#   -t orders-api:1.5.0 .
# docker history --no-trunc orders-api:1.5.0 | grep -i token   # nothing
# trivy image --scanners secret orders-api:1.5.0` },
  quiz: [
    ['Is a value passed with --build-arg secret?', ['Yes, ARGs are hidden', 'No, it can appear in image history/metadata', 'Only in multi-stage builds'], 1, 'Use --secret instead.'],
    ['RUN --mount=type=secret makes the secret available…', ['In every layer', 'Only during that RUN, in a temporary mount', 'As an ENV variable in the image'], 1, 'Nothing is written to the image.'],
    ['Where should the production database password come from?', ['ENV in the Dockerfile', 'Injected at run time (env or mounted secret file)', 'A COPY of .env'], 1, 'Images are shared across environments.'],
  ],
},
};
