// Module 10 · Capstones: Ship Real Apps (detailed)
export default {
'containerize-fastapi': {
  min: 18,
  learn: ['Containerise a FastAPI + Postgres app end to end', 'Write a production multi-stage Dockerfile with a non-root user and health check', 'Define dev and prod Compose setups', 'Run migrations as a one-off service', 'Add health, readiness and graceful shutdown', 'Verify the result with a checklist'],
  met: ['Image size', 'Setup time', 'Startup order', 'Checklist'],
  nodes: {
    repo: { k: 'doc', x: 120, y: 110, l: 'Repo', i: 'code', sub: 'app/ · alembic/ · tests/', w: 190 },
    df: { k: 'doc', x: 120, y: 260, l: 'Dockerfile', i: 'layers', sub: 'build → test → runtime', w: 200 },
    comp: { k: 'doc', x: 120, y: 410, l: 'compose.yaml', i: 'doc', sub: '+ override (dev)', w: 200 },
    db: { k: 'db', x: 470, y: 410, l: 'db', i: 'grid', sub: 'postgres:16 · pgdata', w: 200, h: 70 },
    mig: { x: 470, y: 260, l: 'migrate', i: 'tool', sub: 'alembic upgrade head', w: 200 },
    api: { x: 760, y: 260, l: 'api', i: 'server', sub: 'uvicorn · uid 10001', w: 200 },
    check: { k: 'chips', x: 800, y: 90, w: 300, l: 'CHECKLIST', c: ['multi-stage', 'non-root', 'healthcheck', 'migrations', 'graceful stop', '.dockerignore'] },
  },
  steps: [
    { tag: 'SETUP', n: 'The app', h: 'The project: an orders API that only runs on Asha’s laptop',
      p: ['The orders service is a FastAPI app with SQLAlchemy and Alembic migrations, talking to Postgres. Running it requires Python 3.12, a local Postgres 16, `libpq`, a virtualenv and six environment variables. The README is 40 steps long and two of them are wrong.', 'Goal of this capstone: anyone can clone the repo and run `docker compose up` for a working development environment with hot reload, and the same Dockerfile produces a small, secure production image. Every technique comes from earlier modules; here they fit together.'],
      c: ['key', 'Capstone goal: one Dockerfile, one Compose base, dev and prod variants, and a verification checklist.'],
      show: ['repo', 'check'], o: { check: { c: ['multi-stage ☐', 'non-root ☐', 'healthcheck ☐', 'migrations ☐', 'graceful stop ☐', '.dockerignore ☐'] } }, m: ['—', '!half a day', '—', '0 / 6'] },
    { tag: 'SOLUTION', n: 'Ignore & deps', h: 'Step 1: .dockerignore and pinned dependencies',
      p: ['Before writing the Dockerfile, control what goes into the build: a `.dockerignore` with `.git`, `.venv`, `__pycache__`, `.pytest_cache`, `.env`, `*.db` and `tests/output`. Pin dependencies with a lockfile (`requirements.txt` compiled by pip-tools or uv with exact versions and hashes), so builds are reproducible.', 'Split runtime and dev requirements (`requirements-dev.txt` with pytest, httpx, ruff) so test tools never reach the production image.'],
      c: ['tip', '`uv pip compile pyproject.toml -o requirements.txt --generate-hashes` produces a pinned, hash-checked lockfile.'],
      add: ['df'], o: { check: { c: ['multi-stage ☐', 'non-root ☐', 'healthcheck ☐', 'migrations ☐', 'graceful stop ☐', '.dockerignore ✓'] } }, f: [['repo', 'df', 'acc2', 'context (filtered)']], m: ['—', 'half a day', '—', '+1 / 6'] },
    { tag: 'SOLUTION', n: 'Dockerfile', h: 'Step 2: a multi-stage Dockerfile',
      p: ['Stage `build` (python:3.12-slim + build-essential + libpq-dev) compiles wheels with a pip cache mount. Stage `test` installs runtime + dev requirements and runs `pytest`. Stage `dev` adds reload tooling. Stage `runtime` (python:3.12-slim + libpq5 only) installs the wheels, copies `app/` and `alembic/`, creates UID 10001, sets `PYTHONUNBUFFERED=1`, `EXPOSE 8000`, a `HEALTHCHECK` on `/health/ready`, and an exec-form `CMD` running uvicorn.', 'The runtime image is about 165 MB, runs as non-root, has no compiler and receives signals directly.'],
      c: ['key', 'Runtime stage last, so a plain `docker build` produces the production image.'],
      o: { df: { s: 'good', sub: 'build · test · dev · runtime' }, check: { c: ['multi-stage ✓', 'non-root ✓', 'healthcheck ✓', 'migrations ☐', 'graceful stop ☐', '.dockerignore ✓'] } }, d: ['+ 165 MB runtime image, UID 10001, health check built in'], m: ['+165 MB', 'half a day', '—', '+4 / 6'] },
    { tag: 'SOLUTION', n: 'App readiness', h: 'Step 3: health, readiness and graceful shutdown in the app',
      p: ['Add `/health/live` (process responds) and `/health/ready` (`SELECT 1` with a 2-second timeout, returns 503 on failure, includes `APP_VERSION`). Configure the engine with `pool_pre_ping=True` so connections are validated after database restarts.', 'Uvicorn handles SIGTERM by finishing in-flight requests; set `--timeout-graceful-shutdown 15` and give Compose `stop_grace_period: 20s` so Docker waits long enough before SIGKILL. Use FastAPI’s lifespan handler to close the database pool cleanly.'],
      c: ['tip', 'Test it: start a slow request, run `docker compose stop api`, and confirm the request completes.'],
      add: ['api'], o: { api: { s: 'good', sub: '/health/ready · graceful 15 s' }, check: { c: ['multi-stage ✓', 'non-root ✓', 'healthcheck ✓', 'migrations ☐', 'graceful stop ✓', '.dockerignore ✓'] } }, f: [['df', 'api', 'acc2', 'image']], m: ['165 MB', 'half a day', '—', '+5 / 6'] },
    { tag: 'SOLUTION', n: 'Compose base', h: 'Step 4: compose.yaml with db, migrate and api',
      p: ['`db`: postgres:16.4, named volume `pgdata`, `pg_isready` health check. `migrate`: same image as api, `command: ["alembic", "upgrade", "head"]`, depends on db healthy, `restart: "no"`. `api`: depends on db healthy and migrate completed successfully, `restart: unless-stopped`, `stop_grace_period: 20s`, environment from an `app.env` file.', 'Migrations now run exactly once per `up`, before the API starts, and a failed migration stops the rollout with its error in `docker compose logs migrate`.'],
      c: ['key', 'db healthy → migrate exits 0 → api starts. Encoded in the file, not in a README.'],
      add: ['comp', 'db', 'mig'], o: { check: { c: ['multi-stage ✓', 'non-root ✓', 'healthcheck ✓', 'migrations ✓', 'graceful stop ✓', '.dockerignore ✓'] } }, f: [['db', 'mig', 'good', 'healthy'], ['mig', 'api', 'good', 'completed'], ['api', 'db', 'good', 'db:5432']], d: ['+ Migrations as a gated one-off service'], m: ['165 MB', 'half a day', '+guaranteed', '+6 / 6'] },
    { tag: 'SOLUTION', n: 'Dev override', h: 'Step 5: the development override',
      p: ['`compose.override.yaml` (auto-loaded) builds the `dev` target, bind-mounts `./app`, runs uvicorn with `--reload`, publishes `127.0.0.1:8000`, mounts `./dev/seed` for sample data and adds Mailpit under the `dev` profile. A new developer runs `docker compose --profile dev up` and has a seeded, hot-reloading environment in about two minutes.', 'Tests run identically locally and in CI: `docker compose run --rm api pytest -q` against the real Postgres version.'],
      c: ['tip', 'Document the three commands in the README: up, run tests, reset database (down -v). That is all a newcomer needs.'],
      o: { api: { sub: 'dev: --reload · ./app mounted' } }, f: [['repo', 'api', 'acc2', 'bind mount'], ['api', 'db', 'good']], m: ['165 MB', '+2 min', 'guaranteed', '6 / 6'] },
    { tag: 'CASE', n: 'Verify', h: 'Step 6: verify like a reviewer',
      p: ['Run the checklist as commands, not opinions: `docker run --rm orders-api id` prints `uid=10001`; `docker image ls` shows ~165 MB; `docker history` shows no secrets; `trivy image` shows no fixable criticals; `docker compose up -d --wait` returns healthy; `time docker compose stop api` takes well under 20 s without SIGKILL; `docker compose down && docker compose up -d` keeps the data.', 'Put these checks into CI (Module 09) so they stay true.'],
      c: ['key', 'A checklist that runs in CI is documentation that cannot go stale.'],
      o: { check: { c: ['uid=10001 ✓', '165 MB ✓', 'no secrets ✓', '0 critical ✓', 'healthy ✓', 'data persists ✓'] } }, m: ['165 MB', '2 min', 'guaranteed', '6 / 6 verified'] },
    { tag: 'CASE', n: 'Pitfalls', h: 'Pitfalls hit along the way',
      p: ['Three bugs appeared while building this. The app bound to `127.0.0.1` by default, unreachable through the published port (fixed with `--host 0.0.0.0`). The first `migrate` run failed because `alembic.ini` was excluded by an over-eager `.dockerignore` (fixed by re-including it). Files created by the dev container in `./app` were owned by UID 10001 on Linux hosts (fixed with `user: "${UID}:${GID}"` in the override).', 'Each one is a lesson from an earlier module. Expect these in every containerisation, and fix them in the files, not by hand.'],
      c: ['tip', 'Keep a “gotchas” section in the README for the next service you containerise.'],
      o: { api: { sub: '--host 0.0.0.0 · alembic.ini re-included · dev UID mapped' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: containerised FastAPI + Postgres',
      table: [['Piece', 'Choice'], ['Context', '.dockerignore, pinned lockfile'], ['Image', 'Multi-stage, slim runtime, wheels, UID 10001'], ['Health', '/health/live + /health/ready, HEALTHCHECK'], ['Shutdown', 'Exec-form CMD, graceful timeout, stop_grace_period'], ['Data', 'Named volume pgdata'], ['Migrations', 'migrate service, service_completed_successfully'], ['Dev', 'Override: dev target, bind mount, reload, seed'], ['Verify', 'Checklist as commands in CI']],
      c: ['tip', 'Next capstone: put this stack on a real Linux server with HTTPS.'],
      show: ['repo', 'df', 'comp', 'db', 'mig', 'api', 'check'], o: { api: { s: 'good', sub: 'uvicorn · uid 10001' } }, f: [['repo', 'df', 'acc2'], ['df', 'api', 'acc2'], ['db', 'mig', 'good'], ['mig', 'api', 'good'], ['api', 'db', 'good']], m: ['165 MB', '2 min', 'guaranteed', '6 / 6 verified'] },
  ],
  code: { title: 'DOCKERFILE + COMPOSE.YAML', src: `# ---------- Dockerfile ----------
# syntax=docker/dockerfile:1
FROM python:3.12-slim-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends build-essential libpq-dev \\
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY requirements.txt requirements-dev.txt ./
RUN --mount=type=cache,target=/root/.cache/pip pip wheel --wheel-dir /wheels -r requirements.txt

FROM build AS test
RUN pip install -r requirements.txt -r requirements-dev.txt
COPY . .
RUN pytest -q

FROM python:3.12-slim-bookworm AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends libpq5 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir --no-index --find-links /wheels /wheels/* && rm -rf /wheels
COPY app/ ./app/
COPY alembic/ ./alembic/
COPY alembic.ini .
RUN useradd --system --uid 10001 app
USER 10001
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \\
  CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health/ready', timeout=2).status == 200 else 1)"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--timeout-graceful-shutdown", "15"]

# ---------- compose.yaml ----------
name: orders
x-app: &app
  image: ghcr.io/acme/orders-api:\${TAG:-dev}
  env_file: app.env
services:
  db:
    image: postgres:16.4
    environment: { POSTGRES_USER: orders, POSTGRES_PASSWORD_FILE: /run/secrets/db_password, POSTGRES_DB: orders }
    secrets: [db_password]
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U orders -d orders"], interval: 2s, retries: 30 }
  migrate:
    <<: *app
    command: ["alembic", "upgrade", "head"]
    depends_on: { db: { condition: service_healthy } }
    restart: "no"
  api:
    <<: *app
    depends_on:
      db: { condition: service_healthy }
      migrate: { condition: service_completed_successfully }
    restart: unless-stopped
    stop_grace_period: 20s
secrets:
  db_password: { file: ./secrets/db_password }
volumes: { pgdata: {} }` },
  quiz: [
    ['Why is the runtime stage last in the Dockerfile?', ['Alphabetical order', 'So a plain docker build produces the production image', 'Docker requires it'], 1, 'The last stage is the default target.'],
    ['How are migrations run exactly once before the API?', ['In the Dockerfile RUN', 'A migrate service the API depends on with service_completed_successfully', 'Manually by SSH'], 1, 'Gated one-off service.'],
    ['The app is unreachable through -p but healthy inside. First suspect?', ['Postgres', 'App bound to 127.0.0.1 instead of 0.0.0.0', 'Image size'], 1, 'Published traffic arrives on eth0.'],
  ],
},

'deploy-vps': {
  min: 18,
  learn: ['Provision and harden a fresh Linux VPS', 'Install Docker from the official repository', 'Deploy the Compose stack with a dedicated deploy user', 'Add HTTPS with a reverse proxy and automatic certificates', 'Set up backups, log limits and monitoring', 'Write a repeatable deploy script'],
  met: ['Open ports', 'HTTPS', 'Backups', 'Deploy steps'],
  nodes: {
    you: { k: 'user', x: 90, y: 230, l: 'You / CI', sub: 'ssh deploy@' },
    dns: { x: 300, y: 80, l: 'DNS', i: 'search', sub: 'shop.example.com → VPS', w: 200 },
    fw: { x: 300, y: 300, l: 'Firewall', i: 'filter', sub: '22 (VPN) · 80 · 443', w: 200 },
    caddy: { x: 560, y: 230, l: 'Caddy', i: 'shield', sub: 'TLS · reverse proxy', w: 180 },
    api: { x: 800, y: 120, l: 'api', i: 'server', sub: 'internal :8000', w: 150 },
    db: { k: 'db', x: 800, y: 330, l: 'db', i: 'grid', sub: 'internal · pgdata', w: 160, h: 70 },
    bk: { x: 560, y: 430, l: 'Backups', i: 'clock', sub: 'nightly → object storage', w: 220 },
  },
  steps: [
    { tag: 'SETUP', n: 'Fresh VPS', h: 'A new VPS with a root password and every port open',
      p: ['The team rents a 2 vCPU / 4 GB VPS for the orders service. It arrives with Ubuntu 24.04, root login by password, no firewall and a public IP that bots start scanning within minutes. The goal: by the end of the day it serves `https://shop.example.com` from the Compose stack of the previous capstone, with automatic certificates, backups and a one-command deploy.', 'This capstone applies the whole Linux track (users, SSH, firewall, systemd, logs) and the Docker track together.'],
      c: ['warn', 'Harden before you deploy. A fresh public server is attacked long before your app goes live.'],
      show: ['you', 'fw'], o: { fw: { s: 'bad', l: 'No firewall', sub: 'all ports · root password' } }, f: [['you', 'fw', 'bad', 'root + password']], m: ['!all', '!no', '!none', '!manual'] },
    { tag: 'SOLUTION', n: 'Harden', h: 'Step 1: users, SSH keys and updates',
      p: ['As root, once: `apt update && apt upgrade -y`, create a personal admin user in the `sudo` group with your SSH key, and a `deploy` user for automation that is in the `docker` group (remember: root-equivalent, so its key is restricted). Then disable password and root SSH login (`PasswordAuthentication no`, `PermitRootLogin no`), test a new session, and reload sshd.', 'Enable `unattended-upgrades` for security patches and set the timezone to UTC. From now on, nobody logs in as root.'],
      c: ['tip', 'Do this with cloud-init on day one next time: the server boots already hardened.'],
      o: { fw: { l: 'SSH hardened', s: 'acc2', sub: 'keys only · no root' } }, f: [['you', 'fw', 'acc2', 'ssh key']], d: ['+ Key-only SSH, no root login', '+ Automatic security updates'], m: ['all', 'no', 'none', 'manual'] },
    { tag: 'SOLUTION', n: 'Firewall', h: 'Step 2: firewall and cloud rules',
      p: ['`ufw default deny incoming`, `ufw limit 22/tcp` (or allow 22 only from your VPN), `ufw allow 80,443/tcp`, `ufw enable`. Mirror the same rules in the provider’s cloud firewall. Remember the Docker caveat: only the proxy will publish ports; nothing else gets `ports:`, so the bypass cannot expose the database.', 'Verify from your laptop: `nmap -Pn --open shop.example.com` should show 80 and 443 (plus 22 from allowed sources).'],
      c: ['key', 'Two firewall layers and only one published service.'],
      o: { fw: { l: 'Firewall', s: 'good', sub: '22 (VPN) · 80 · 443' } }, m: ['+80, 443 (+22 VPN)', 'no', 'none', 'manual'] },
    { tag: 'SOLUTION', n: 'Docker', h: 'Step 3: install Docker properly',
      p: ['Install from Docker’s signed apt repository (Module 02), not a random script: `docker-ce`, `docker-ce-cli`, `containerd.io`, `docker-buildx-plugin`, `docker-compose-plugin`. Enable at boot: `systemctl enable --now docker`.', 'Configure `/etc/docker/daemon.json` before running anything: `"log-driver": "local"` with size limits, and `"live-restore": true` so containers keep running while the daemon itself is upgraded.'],
      c: ['tip', 'Set log rotation before the first container starts; it applies only to containers created afterwards.'],
      o: { caddy: { l: 'Docker Engine', i: 'layers', sub: 'log rotation · live-restore' } } },
    { tag: 'SOLUTION', n: 'HTTPS', h: 'Step 4: reverse proxy with automatic HTTPS',
      p: ['Point the DNS A record for `shop.example.com` to the VPS. Add a `caddy` service to `compose.prod.yaml`, publishing 80 and 443, with a two-line `Caddyfile`: `shop.example.com { reverse_proxy api:8000 }`. Caddy obtains and renews Let’s Encrypt certificates automatically, redirects HTTP to HTTPS and sets sensible TLS defaults. Store its data in a volume so certificates survive restarts.', 'nginx + certbot or Traefik work too; the pattern is the same: one proxy terminates TLS and forwards to internal services by name.'],
      c: ['key', 'TLS terminates at the proxy; api and db stay on internal networks with no published ports.'],
      add: ['dns', 'caddy', 'api', 'db'], o: { caddy: { l: 'Caddy', i: 'shield', s: 'good', sub: 'TLS · reverse proxy' } }, f: [['you', 'dns', 'acc2', 'lookup'], ['you', 'fw', 'acc2', ':443'], ['fw', 'caddy', 'good', 'TLS'], ['caddy', 'api', 'good', 'api:8000'], ['api', 'db', 'good', 'db:5432']], d: ['+ Automatic HTTPS with renewal', '+ api and db not published'], m: ['80, 443 (+22 VPN)', '+yes, auto-renew', 'none', 'manual'] },
    { tag: 'SOLUTION', n: 'Deploy', h: 'Step 5: a repeatable deploy',
      p: ['Put the compose files and Caddyfile in `/srv/orders` owned by `deploy`; secrets in `/srv/orders/secrets/` with mode 600; a `.env` with `COMPOSE_FILE=compose.yaml:compose.prod.yaml` and `TAG`. The deploy script (from CI over SSH, with the restricted key): set the new `TAG`, `docker compose pull`, `docker compose up -d --wait`, check `/health/ready` reports the new version, roll back to the previous tag otherwise.', 'Wrap the stack in a systemd unit or rely on `restart: unless-stopped` plus Docker enabled at boot, so a reboot brings everything back. Test it: `sudo reboot`, then check the site.'],
      c: ['tip', 'Make deploy.sh idempotent and log each deploy (time, tag, digest) to a file and to the team channel.'],
      o: { api: { sub: 'TAG=sha-9f2c1e7 · healthy' } }, f: [['you', 'caddy', 'acc2', 'ssh deploy.sh'], ['caddy', 'api', 'good'], ['api', 'db', 'good']], m: ['80, 443 (+22 VPN)', 'yes, auto-renew', 'none', '+1 command'] },
    { tag: 'SOLUTION', n: 'Backups', h: 'Step 6: backups and monitoring',
      p: ['A systemd timer runs nightly: `docker compose exec -T db pg_dump -Fc` to a file, upload to object storage with versioning, prune local copies, ping a heartbeat URL. A weekly timer restores the latest dump into a throwaway container and checks row counts.', 'Add an external uptime check on `https://shop.example.com/health/ready`, certificate expiry monitoring, disk usage alerts at 80%, and either the small monitoring stack from Module 09 or a hosted agent. Without these, the first sign of trouble is a customer.'],
      c: ['key', 'A server is production-ready when it is backed up, monitored from outside, and survives a reboot.'],
      add: ['bk'], o: { bk: { s: 'good', sub: 'nightly ✓ · restore tested ✓' } }, f: [['db', 'bk', 'good', 'pg_dump'], ['caddy', 'api', 'good'], ['api', 'db', 'good']], d: ['+ Nightly off-site backups with restore tests', '+ External uptime and certificate monitoring'], m: ['80, 443 (+22 VPN)', 'yes, auto-renew', '+nightly, tested', '1 command'] },
    { tag: 'CASE', n: 'Limits', h: 'Case: what one server cannot do',
      p: ['This setup is simple, cheap and robust for a lot of real traffic. Its limits: a host failure is an outage until you rebuild (keep it rebuildable from cloud-init + compose files + backups: aim for under an hour); deploys briefly restart the API (next capstone fixes that); vertical scaling only.', 'Write the rebuild runbook and rehearse it once. That rehearsal is the real proof that the server is just cattle, not a pet.'],
      c: ['tip', 'If rebuilding from scratch takes under an hour and is documented, one server is often enough.'],
      o: { db: { sub: 'single host · rebuild runbook < 1 h' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: deploying to a VPS',
      table: [['Step', 'What'], ['Harden', 'Personal + deploy users, key-only SSH, no root, auto updates'], ['Firewall', 'ufw + cloud: 80/443, 22 restricted'], ['Docker', 'Official repo, log rotation, live-restore'], ['HTTPS', 'Caddy reverse proxy, automatic certificates'], ['Exposure', 'Only the proxy publishes ports'], ['Deploy', 'deploy.sh: pull, up --wait, verify, rollback'], ['Reboot-safe', 'Docker enabled + restart policies'], ['Operate', 'Nightly backups, restore tests, uptime + cert + disk alerts']],
      c: ['tip', 'Next: deploying a new version without dropping a single request.'],
      show: ['you', 'dns', 'fw', 'caddy', 'api', 'db', 'bk'], o: { fw: { s: 'good' } }, f: [['you', 'fw', 'acc2'], ['fw', 'caddy', 'good'], ['caddy', 'api', 'good'], ['api', 'db', 'good'], ['db', 'bk', 'good']], m: ['80, 443 (+22 VPN)', 'yes, auto-renew', 'nightly, tested', '1 command'] },
  ],
  code: { title: 'BASH + CADDYFILE + COMPOSE', src: `# --- as root, once ---
apt update && apt upgrade -y && apt install -y unattended-upgrades ufw
adduser --disabled-password --gecos "" asha && usermod -aG sudo asha
install -d -m 700 -o asha -g asha /home/asha/.ssh
install -m 600 -o asha -g asha /root/asha.pub /home/asha/.ssh/authorized_keys
printf "PasswordAuthentication no\\nPermitRootLogin no\\n" > /etc/ssh/sshd_config.d/10-hardening.conf
sshd -t && systemctl reload ssh            # test a new login before logging out!
ufw default deny incoming && ufw limit 22/tcp && ufw allow 80,443/tcp && ufw enable

# Docker from the official repo (see Module 02), then:
cat > /etc/docker/daemon.json <<'EOF'
{ "log-driver": "local", "log-opts": { "max-size": "10m", "max-file": "5" }, "live-restore": true }
EOF
systemctl enable --now docker && systemctl restart docker
useradd -m -s /bin/bash -G docker deploy

# --- /srv/orders/Caddyfile ---
shop.example.com {
    encode zstd gzip
    reverse_proxy api:8000
}

# --- /srv/orders/compose.prod.yaml (excerpt) ---
services:
  caddy:
    image: caddy:2.8
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
    restart: unless-stopped
  api:
    image: ghcr.io/acme/orders-api:\${TAG:?}
    restart: unless-stopped
volumes: { caddy_data: {} }

# --- deploy (from CI) ---
ssh deploy@shop.example.com "cd /srv/orders && ./deploy.sh sha-9f2c1e7"` },
  quiz: [
    ['Which service should publish ports on the VPS?', ['Every service', 'Only the reverse proxy (80/443)', 'Only the database'], 1, 'Everything else stays internal.'],
    ['Why set Docker log rotation before starting containers?', ['It is faster', 'Log options apply to containers created afterwards', 'Caddy needs it'], 1, 'Existing containers keep their old settings.'],
    ['What proves the server is production-ready?', ['It responds once', 'Backups restore, it survives a reboot, and it is monitored from outside', 'High CPU'], 1, 'Operability, not just a 200.'],
  ],
},

'zero-downtime-docker': {
  min: 17,
  learn: ['Explain why a plain restart drops requests', 'Make the app drain gracefully on SIGTERM', 'Run blue-green deploys behind a reverse proxy', 'Use health checks to gate traffic switches', 'Handle database migrations safely (expand/contract)', 'Roll back instantly'],
  met: ['Failed requests / deploy', 'Downtime', 'Rollback time', 'Migration safety'],
  nodes: {
    users: { k: 'user', x: 90, y: 230, l: 'Users', sub: '300 req/s' },
    proxy: { x: 320, y: 230, l: 'Caddy / nginx', i: 'route', sub: 'upstream: blue', w: 200 },
    blue: { x: 620, y: 120, l: 'api-blue', i: 'server', sub: 'v1.5 · live', w: 180 },
    green: { x: 620, y: 340, l: 'api-green', i: 'server', sub: 'v1.6 · starting', w: 180 },
    db: { k: 'db', x: 880, y: 230, l: 'db', i: 'grid', sub: 'schema v41', w: 160, h: 70 },
    note: { k: 'text', x: 320, y: 430, w: 380, l: 'TIMELINE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Deploy blip', h: 'Every deploy causes 12 seconds of errors',
      p: ['With the VPS setup, `docker compose up -d` stops the old API container and starts the new one. For about 12 seconds (stop, start, app boot, health check) the proxy has no backend and users get 502s. At 300 requests per second that is roughly 3,600 failed requests per deploy, including some payments. So the team deploys only at night, which means bigger, riskier releases.', 'Zero-downtime deployment means: start the new version alongside the old, switch traffic only when the new one is ready, let the old one finish its in-flight requests, and keep the old one available for instant rollback.'],
      c: ['key', 'Never stop the old version before the new one is ready to take traffic.'],
      show: ['users', 'proxy', 'blue', 'db', 'note'], o: { blue: { s: 'bad', sub: 'stopping…' }, proxy: { s: 'bad', sub: 'no upstream → 502' }, note: { t: '0s stop old · 3s start new · 12s healthy → 12 s of 502' } }, f: [['users', 'proxy', 'acc2'], ['proxy', 'blue', 'bad', '502']], m: ['!~3,600', '!12 s', '!rebuild (5 min)', '?'] },
    { tag: 'CONCEPT', n: 'Ingredients', h: 'The three ingredients',
      p: ['**Readiness**: the new version must say when it can serve (the `/health/ready` endpoint and HEALTHCHECK). **Graceful shutdown**: the old version must finish in-flight requests after it stops receiving new ones (SIGTERM handling and a grace period). **A switch**: something in front (the reverse proxy) must move traffic from old to new atomically.', 'On one host with Compose you build this yourself in a few lines; orchestrators like Kubernetes do it with rolling updates. The principles are identical.'],
      c: ['tip', 'All three are required. A perfect proxy switch still drops requests if the old app dies mid-request.'],
      o: { note: { t: 'ready (new) + drain (old) + atomic switch (proxy)' } }, f: [['users', 'proxy', 'acc2'], ['proxy', 'blue', 'good']] },
    { tag: 'SOLUTION', n: 'Drain', h: 'Step 1: graceful draining in the app',
      p: ['On SIGTERM, the API should: flip readiness to “not ready” (503) so load balancers stop sending new requests, keep serving requests already accepted, close idle keep-alive connections, wait for in-flight requests (up to ~15 s), close the DB pool, exit 0. Uvicorn’s `--timeout-graceful-shutdown` covers most of this; long-running endpoints and websockets need explicit handling.', 'Give Docker enough time: `stop_grace_period: 30s`, comfortably longer than the app’s drain timeout.'],
      c: ['key', 'Draining = stop accepting, finish what you have, then exit.'],
      o: { blue: { s: 'acc2', sub: 'SIGTERM → draining 37 requests' } }, d: ['+ Old version finishes in-flight requests'], m: ['~3,600', '12 s', 'rebuild (5 min)', '?'] },
    { tag: 'SOLUTION', n: 'Blue-green', h: 'Step 2: blue and green side by side',
      p: ['Define two services from the same template, `api-blue` and `api-green`, each running whatever tag is set for it. Only one is “live”: the proxy’s upstream points to it. To deploy, start the idle colour with the new tag (`docker compose up -d api-green`) while blue keeps serving all traffic.', 'Wait for green to be healthy: `docker compose up -d --wait api-green`, then run smoke tests directly against it on the internal network (`docker compose exec proxy wget -qO- http://api-green:8000/health/ready` and a couple of real read-only API calls).'],
      c: ['tip', 'Make sure the host has capacity for two copies during deploys (CPU and memory limits help you check).'],
      add: ['green'], o: { green: { s: 'acc2', sub: 'v1.6 · healthy · smoke ✓' }, note: { t: 'blue serves 100% · green v1.6 starting → healthy → smoke tested' } }, f: [['users', 'proxy', 'acc2'], ['proxy', 'blue', 'good', '100%'], ['green', 'db', 'acc2', 'warm-up']], m: ['~3,600', '12 s', 'rebuild (5 min)', '?'] },
    { tag: 'SOLUTION', n: 'Switch', h: 'Step 3: switch traffic atomically',
      p: ['Change the proxy upstream to `api-green:8000` and reload the proxy without dropping connections: `caddy reload` or `nginx -s reload` start new workers with the new config while old workers finish existing connections. Then stop blue with `docker compose stop -t 30 api-blue`: it drains and exits.', 'Measured with a load test running through the deploy: zero failed requests. Users never notice, so deploys can happen at 2 p.m. on a Tuesday.'],
      c: ['key', 'Proxy reload is graceful; container stop is graceful; ready gate is enforced. Zero errors.'],
      o: { proxy: { s: 'good', sub: 'upstream: green (reloaded)' }, blue: { s: '', sub: 'v1.5 · drained, stopped (kept)' }, green: { s: 'good', sub: 'v1.6 · live' }, note: { t: '0s green healthy · 1s proxy reload → green · 2–20s blue drains · 0 errors' } }, f: [['users', 'proxy', 'acc2'], ['proxy', 'green', 'good', '100%'], ['green', 'db', 'good']], d: ['+ Traffic switched with zero failed requests', '+ Deploys possible during the day'], m: ['+0', '+0 s', 'rebuild (5 min)', '?'] },
    { tag: 'SOLUTION', n: 'Rollback', h: 'Step 4: rollback is another switch',
      p: ['Blue is stopped but not removed, still on v1.5. If error rates rise after the switch, `docker compose start api-blue`, wait healthy, point the proxy back and reload: rollback in about ten seconds, no rebuild, no pull. Keep the old colour around until the next deploy replaces it.', 'Automate the decision: after switching, watch error rate and latency for five minutes; if they cross a threshold, switch back and alert.'],
      c: ['tip', 'An automatic rollback window turns many bad deploys into non-events.'],
      o: { blue: { s: 'acc2', sub: 'v1.5 · ready for rollback' } }, m: ['0', '0 s', '+10 s', '?'] },
    { tag: 'PROBLEM', n: 'Migrations', h: 'The hard part: database migrations',
      p: ['During the switch, blue (v1.5) and green (v1.6) run **at the same time** against the same database. If v1.6’s migration renames `orders.total` to `orders.amount`, blue starts failing the moment the migration runs, and rollback to v1.5 is impossible because its column no longer exists.', 'Zero-downtime code deploys require backward-compatible schema changes. This is a discipline, not a tool.'],
      c: ['warn', 'A destructive migration turns a safe blue-green deploy into an outage with no rollback.'],
      o: { blue: { s: 'bad', sub: 'v1.5: column "total" does not exist' }, db: { s: 'bad', sub: 'renamed total → amount' } }, f: [['blue', 'db', 'bad', 'SELECT total ✗'], ['green', 'db', 'good']], m: ['!errors on v1.5', '0 s', '!impossible', '!unsafe'] },
    { tag: 'SOLUTION', n: 'Expand/contract', h: 'Expand, migrate, contract',
      p: ['Split breaking changes across releases. **Expand**: add the new column `amount` (nullable), keep `total`; deploy code that writes both and reads `total`. **Migrate**: backfill `amount` from `total` in batches; deploy code that reads `amount`. **Contract**: once no running or rollback version uses `total`, drop it in a later release.', 'Every step is compatible with the version before and after it, so blue and green can always coexist and rollback always works. Run the expand migrations via the `migrate` one-off service before starting green.'],
      c: ['key', 'Every migration must work with both the old and the new code.'],
      o: { blue: { s: '', sub: 'v1.5 · reads total ✓' }, green: { s: 'good', sub: 'v1.6 · writes total + amount' }, db: { s: 'good', sub: 'v42: + amount (expand)' } }, f: [['blue', 'db', 'good', 'total ✓'], ['green', 'db', 'good', 'both columns']], d: ['+ Schema changes split into expand → migrate → contract'], m: ['0', '0 s', '10 s', '+safe'] },
    { tag: 'CASE', n: 'Workers & more', h: 'Case: workers, sessions and caches',
      p: ['Background workers drain differently: on SIGTERM they finish the current job, stop pulling new ones and exit; queued jobs wait for the new workers. Job payloads must be readable by both versions (add fields, do not rename). Server-side sessions live in Redis or the database, not in container memory, so switching colours does not log users out.', 'Static assets with content hashes (`app.3f9a.js`) let old and new frontends coexist during the switch.'],
      c: ['tip', 'Ask of every change: what happens while both versions are live?'],
      o: { note: { t: 'workers: finish job → exit · sessions in Redis · hashed assets · compatible job payloads' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: zero-downtime updates',
      table: [['Ingredient', 'How'], ['Readiness', '/health/ready + HEALTHCHECK gate'], ['Graceful stop', 'SIGTERM drain, stop_grace_period > drain'], ['Side by side', 'api-blue / api-green, start idle colour first'], ['Verify', 'Healthy + smoke tests before switch'], ['Switch', 'Proxy upstream change + graceful reload'], ['Rollback', 'Start old colour, switch back (~10 s)'], ['Schema', 'Expand → migrate → contract'], ['Workers', 'Finish current job; compatible payloads']],
      c: ['tip', 'Last capstone: when one server is no longer enough, Kubernetes.'],
      show: ['users', 'proxy', 'blue', 'green', 'db', 'note'], o: { note: { t: 'Start new → ready → switch → drain old → keep for rollback.' } }, f: [['users', 'proxy', 'acc2'], ['proxy', 'green', 'good'], ['green', 'db', 'good']], m: ['0', '0 s', '10 s', 'safe'] },
  ],
  code: { title: 'DEPLOY-BLUE-GREEN.SH', src: `#!/usr/bin/env bash
# Usage: ./deploy-blue-green.sh sha-9f2c1e7
set -euo pipefail
NEW_TAG=\${1:?usage: deploy-blue-green.sh <tag>}
cd /srv/orders
LIVE=$(cat .live-colour 2>/dev/null || echo blue)
IDLE=$([ "$LIVE" = blue ] && echo green || echo blue)

echo "live=$LIVE idle=$IDLE new=$NEW_TAG"

# 1. Expand-only migrations, compatible with the live version
TAG=$NEW_TAG docker compose run --rm migrate

# 2. Start the idle colour with the new tag and wait until healthy
export "TAG_$(echo "$IDLE" | tr a-z A-Z)=$NEW_TAG"
docker compose up -d --wait "api-$IDLE"

# 3. Smoke test it directly on the internal network
docker compose exec -T caddy wget -qO- "http://api-$IDLE:8000/health/ready" | grep -q '"status":"ok"'

# 4. Switch the proxy upstream and reload gracefully
sed -i "s/api-$LIVE:8000/api-$IDLE:8000/" Caddyfile
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile
echo "$IDLE" > .live-colour

# 5. Drain and stop the old colour (kept for rollback)
docker compose stop -t 30 "api-$LIVE"
echo "deployed $NEW_TAG on $IDLE; rollback: start api-$LIVE and switch back"

# compose.prod.yaml (excerpt)
# x-api: &api
#   env_file: app.env
#   stop_grace_period: 30s
#   restart: unless-stopped
# services:
#   api-blue:  { <<: *api, image: "ghcr.io/acme/orders-api:\${TAG_BLUE:-sha-81ab3d0}" }
#   api-green: { <<: *api, image: "ghcr.io/acme/orders-api:\${TAG_GREEN:-sha-81ab3d0}" }` },
  quiz: [
    ['Why do plain restarts cause errors?', ['Docker is slow', 'The old version stops before the new one is ready', 'DNS changes'], 1, 'Gap with no healthy backend.'],
    ['When should the proxy switch to green?', ['As soon as green starts', 'After green is healthy and smoke-tested', 'After blue is removed'], 1, 'Readiness gates the switch.'],
    ['Renaming a column in one release breaks…', ['Nothing', 'The old version still running during the switch, and rollback', 'Only the proxy'], 1, 'Use expand → migrate → contract.'],
  ],
},

'intro-kubernetes': {
  min: 18,
  learn: ['Recognise when one Compose host is no longer enough', 'Map Compose concepts to Kubernetes objects', 'Write a Deployment, Service, ConfigMap and Secret', 'Configure probes, resources and rolling updates', 'Expose apps with an Ingress', 'Decide honestly whether you need Kubernetes yet'],
  met: ['Hosts', 'Self-healing', 'Rollout', 'Ops complexity'],
  nodes: {
    ing: { x: 140, y: 230, l: 'Ingress', i: 'route', sub: 'shop.example.com', w: 180 },
    svc: { x: 400, y: 230, l: 'Service api', i: 'globe', sub: 'stable name + load balancing', w: 230 },
    dep: { x: 680, y: 90, l: 'Deployment api', i: 'layers', sub: 'replicas: 3 · rolling update', w: 250 },
    pods: { k: 'chips', x: 680, y: 260, w: 280, l: 'PODS', c: ['api-7f9c-a (node1)', 'api-7f9c-b (node2)', 'api-7f9c-c (node3)'] },
    cfg: { k: 'doc', x: 400, y: 420, l: 'ConfigMap + Secret', i: 'key', sub: 'env · files', w: 230 },
    db: { k: 'db', x: 900, y: 420, l: 'Managed Postgres', i: 'grid', sub: 'outside the cluster', w: 210, h: 70 },
    note: { k: 'text', x: 140, y: 420, w: 220, l: 'MAPPING', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Outgrowing', h: 'The single server starts to hurt',
      p: ['A year later, the orders platform has grown: twelve services, traffic peaks that need six API replicas, a team of fifteen deploying many times a day. The single VPS has been upgraded twice. A host failure last month caused a 50-minute outage while the rebuild runbook was followed. Blue-green scripts exist for each service, written slightly differently by different people.', 'These are the problems orchestrators exist for: running containers across many machines, replacing failed ones automatically, scaling, rolling out updates and wiring up networking and config in a standard way.'],
      c: ['key', 'Kubernetes solves multi-host scheduling, self-healing and standard rollouts, at a real operational cost.'],
      show: ['note'], o: { note: { t: '1 host · 12 services · host failure = 50 min outage · custom deploy scripts' } }, m: ['!1', '!manual rebuild', 'custom scripts', 'low'] },
    { tag: 'CONCEPT', n: 'Desired state', h: 'Desired state and controllers',
      p: ['Kubernetes is a cluster of **nodes** (machines running a container runtime and the kubelet agent) managed by a **control plane** (API server, scheduler, controllers, etcd). You declare desired state as YAML objects, `kubectl apply -f`, and controllers continuously reconcile reality towards it: if a pod dies or a node fails, a replacement is scheduled elsewhere.', 'That is the same declarative idea as `docker compose up`, extended to many machines and running forever, not just when you type the command.'],
      c: ['tip', 'Use a managed cluster (EKS, GKE, AKS, or smaller providers) so you do not operate the control plane yourself.'],
      o: { note: { t: 'You declare: 3 replicas of image X. Controllers keep it true across nodes.' } } },
    { tag: 'CONCEPT', n: 'Mapping', h: 'Compose concepts in Kubernetes',
      p: ['A Compose **service’s containers** become **Pods** (one or more tightly coupled containers sharing a network namespace), managed by a **Deployment** that keeps N replicas and performs rolling updates. The service’s **DNS name** becomes a **Service** object, a stable virtual IP and name that load-balances across matching pods. **ports:** on the edge becomes an **Ingress** (or Gateway) with TLS.', '**environment / env_file** become **ConfigMaps**; **secrets** become **Secrets**; **volumes** become **PersistentVolumeClaims**; **healthcheck** becomes **probes**; **deploy.resources** becomes **resources.requests/limits**; one-off `run --rm migrate` becomes a **Job**; timers become **CronJobs**.'],
      c: ['key', 'Same concepts, new names: Deployment + Service + Ingress + ConfigMap/Secret.'],
      show: ['ing', 'svc', 'dep', 'pods', 'cfg', 'note'], o: { note: { t: 'service → Deployment+Pods · name → Service · ports → Ingress · env → ConfigMap · secrets → Secret · healthcheck → probes' } }, f: [['ing', 'svc', 'acc2'], ['svc', 'pods', 'acc2'], ['dep', 'pods', 'acc2', 'manages']] },
    { tag: 'SOLUTION', n: 'Deployment', h: 'A Deployment for the API',
      p: ['The Deployment specifies `replicas: 3`, a pod template with the image **by digest**, `env` from a ConfigMap and Secret, `securityContext` (runAsNonRoot, readOnlyRootFilesystem, drop ALL capabilities), resources (`requests` used for scheduling, `limits` enforced), and three probes: **startupProbe** for slow boots, **readinessProbe** on `/health/ready` (gates traffic), **livenessProbe** on `/health/live` (restarts stuck containers).', 'Everything from the Docker modules transfers directly: the same image, the same health endpoints, the same non-root user and graceful shutdown (`terminationGracePeriodSeconds: 30`).'],
      c: ['tip', 'Readiness on dependencies, liveness only on the process itself, exactly as in the health checks lesson.'],
      o: { dep: { s: 'good' }, pods: { c: ['api-7f9c-a ready', 'api-7f9c-b ready', 'api-7f9c-c ready'] } }, f: [['dep', 'pods', 'good', 'replicas: 3'], ['cfg', 'pods', 'acc2', 'env']], d: ['+ Three replicas spread across nodes', '+ Probes, limits and security context declared'], m: ['+3 nodes', '+automatic', 'custom scripts', 'medium'] },
    { tag: 'SOLUTION', n: 'Service & Ingress', h: 'Service and Ingress',
      p: ['A Service `api` selects pods labelled `app: api` and gives them the DNS name `api` (fully `api.orders.svc.cluster.local`), routing only to **ready** pods. Other services call `http://api:8000` exactly as in Compose.', 'An Ingress maps `shop.example.com` to the Service, with TLS certificates from cert-manager. An ingress controller (ingress-nginx, Traefik, or the cloud’s load balancer) does what Caddy did on the VPS.'],
      c: ['key', 'Service = stable name over changing pods. Ingress = the public edge.'],
      o: { ing: { s: 'good', sub: 'shop.example.com · TLS (cert-manager)' }, svc: { s: 'good' } }, f: [['ing', 'svc', 'good', 'HTTPS'], ['svc', 'pods', 'good', 'ready pods only'], ['pods', 'db', 'acc2', 'DATABASE_URL']], m: ['3 nodes', 'automatic', 'custom scripts', 'medium'] },
    { tag: 'SOLUTION', n: 'Rolling update', h: 'Rolling updates and rollbacks built in',
      p: ['Change the image digest and `kubectl apply`. With `strategy: RollingUpdate, maxUnavailable: 0, maxSurge: 1`, Kubernetes starts one new pod, waits for its readiness probe, shifts traffic, terminates one old pod (SIGTERM, grace period), and repeats. This is the blue-green capstone, automated per pod.', '`kubectl rollout status deployment/api` follows it; `kubectl rollout undo deployment/api` rolls back. The expand/contract migration rule still applies: during the rollout, old and new pods run together.'],
      c: ['warn', 'Kubernetes automates the switch, not schema compatibility. Migrations still need discipline.'],
      o: { pods: { c: ['api-8a1d-a v1.6 ready', 'api-7f9c-b v1.5 terminating', 'api-7f9c-c v1.5'] }, dep: { sub: 'rolling: maxSurge 1 · maxUnavailable 0' } }, f: [['dep', 'pods', 'good', 'one at a time'], ['svc', 'pods', 'good']], d: ['+ Zero-downtime rollouts without custom scripts', '+ kubectl rollout undo'], m: ['3 nodes', 'automatic', '+built in', 'medium'] },
    { tag: 'CASE', n: 'State', h: 'Case: state, databases and jobs',
      p: ['Stateless services fit Kubernetes easily. Databases are harder: running Postgres in-cluster needs StatefulSets, persistent volumes, backups and operator knowledge. Many teams keep the database on a managed service (RDS, Cloud SQL) and run only stateless workloads in the cluster.', 'Migrations run as a Kubernetes **Job** (or a Helm hook) before the rollout; scheduled tasks as **CronJobs** with `concurrencyPolicy: Forbid`; the worker as another Deployment that scales on queue length.'],
      c: ['tip', 'Start by putting stateless services in the cluster; keep state managed until you have strong reasons.'],
      add: ['db'], o: { db: { s: 'good', sub: 'managed · backups by provider' } }, f: [['pods', 'db', 'acc2', 'TLS connection']] },
    { tag: 'CASE', n: 'Do you need it?', h: 'Case: do you actually need Kubernetes?',
      p: ['Kubernetes adds many concepts, YAML, upgrades every few months, networking and security layers, and tools (Helm or Kustomize, GitOps, monitoring). For a small team with a few services, a well-run Compose host (or two behind a load balancer), or a managed container platform (Cloud Run, ECS Fargate, Fly.io, Azure Container Apps), often delivers the same reliability with far less effort.', 'Signs you need it: many services and teams, multiple hosts for capacity or availability, frequent deploys needing standard rollouts, autoscaling, and people who can operate it. Your images, health checks, config and security practices carry over unchanged whenever you move.'],
      c: ['key', 'Choose the simplest platform that meets your availability needs. Good containers make any later move easy.'],
      o: { note: { t: '1–3 services → Compose / managed containers · many teams & hosts → Kubernetes' } }, m: ['3 nodes', 'automatic', 'built in', '!high (honest)'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: from Compose to Kubernetes',
      table: [['Compose', 'Kubernetes'], ['service containers', 'Pods via a Deployment (replicas)'], ['service name DNS', 'Service'], ['ports on proxy', 'Ingress / Gateway + cert-manager'], ['environment / env_file', 'ConfigMap'], ['secrets', 'Secret (or external secrets)'], ['volumes', 'PersistentVolumeClaim'], ['healthcheck', 'startup / readiness / liveness probes'], ['deploy.resources', 'resources.requests / limits'], ['run --rm migrate', 'Job'], ['blue-green script', 'RollingUpdate + rollout undo']],
      c: ['tip', 'Course complete! Practise in the Playground and the Dockerfile Lab, and revisit any lesson’s Build it tab.'],
      show: ['ing', 'svc', 'dep', 'pods', 'cfg', 'db', 'note'], o: { note: { t: 'Same images, same health checks, same practices: a bigger scheduler.' }, pods: { c: ['api-8a1d-a v1.6', 'api-8a1d-b v1.6', 'api-8a1d-c v1.6'] } }, f: [['ing', 'svc', 'good'], ['svc', 'pods', 'good'], ['dep', 'pods', 'acc2'], ['cfg', 'pods', 'acc2'], ['pods', 'db', 'acc2']], m: ['3 nodes', 'automatic', 'built in', 'high (honest)'] },
  ],
  code: { title: 'KUBERNETES YAML', src: `apiVersion: apps/v1
kind: Deployment
metadata: { name: api, labels: { app: api } }
spec:
  replicas: 3
  strategy: { type: RollingUpdate, rollingUpdate: { maxSurge: 1, maxUnavailable: 0 } }
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      terminationGracePeriodSeconds: 30
      securityContext: { runAsNonRoot: true, runAsUser: 10001, seccompProfile: { type: RuntimeDefault } }
      containers:
        - name: api
          image: ghcr.io/acme/orders-api@sha256:4b7e0c…
          ports: [{ containerPort: 8000 }]
          envFrom:
            - configMapRef: { name: api-config }
            - secretRef: { name: api-secrets }
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits: { memory: 512Mi }
          securityContext: { readOnlyRootFilesystem: true, allowPrivilegeEscalation: false, capabilities: { drop: [ALL] } }
          startupProbe:   { httpGet: { path: /health/live, port: 8000 }, failureThreshold: 30, periodSeconds: 2 }
          readinessProbe: { httpGet: { path: /health/ready, port: 8000 }, periodSeconds: 5 }
          livenessProbe:  { httpGet: { path: /health/live, port: 8000 }, periodSeconds: 10, failureThreshold: 3 }
          volumeMounts: [{ name: tmp, mountPath: /tmp }]
      volumes: [{ name: tmp, emptyDir: { sizeLimit: 64Mi } }]
---
apiVersion: v1
kind: Service
metadata: { name: api }
spec:
  selector: { app: api }
  ports: [{ port: 8000, targetPort: 8000 }]
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api
  annotations: { cert-manager.io/cluster-issuer: letsencrypt }
spec:
  ingressClassName: nginx
  tls: [{ hosts: [shop.example.com], secretName: shop-tls }]
  rules:
    - host: shop.example.com
      http: { paths: [{ path: /, pathType: Prefix, backend: { service: { name: api, port: { number: 8000 } } } }] }

# kubectl apply -f k8s/
# kubectl rollout status deployment/api
# kubectl rollout undo deployment/api` },
  quiz: [
    ['What replaces a Compose service’s DNS name in Kubernetes?', ['A Pod', 'A Service', 'An Ingress'], 1, 'Stable name over changing pods.'],
    ['Which probe should gate traffic during a rollout?', ['livenessProbe', 'readinessProbe', 'None'], 1, 'Only ready pods receive traffic.'],
    ['A small team runs 3 services on one host reliably. Kubernetes is…', ['Always required', 'Optional; simpler platforms may fit better', 'Impossible to use'], 1, 'Choose the simplest platform that meets your needs.'],
  ],
},
};
