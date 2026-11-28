// Module 08 · Docker Compose (detailed)
export default {
'compose-basics': {
  min: 13,
  learn: ['Explain what Compose adds over docker run', 'Read and write a compose.yaml with services, ports, volumes and networks', 'Use build and image together', 'Run the everyday commands: up, ps, logs, exec, down', 'Understand projects, default networks and naming', 'Know how Compose decides what to recreate'],
  met: ['Commands to start', 'Docs drift', 'Startup time', 'Recreated'],
  nodes: {
    file: { k: 'doc', x: 130, y: 230, l: 'compose.yaml', i: 'doc', sub: 'whole stack in one file', w: 200 },
    cli: { x: 130, y: 420, l: 'docker compose', i: 'code', sub: 'up · logs · down', w: 190 },
    proxy: { x: 470, y: 90, l: 'proxy', i: 'shield', sub: 'nginx :80', w: 160 },
    api: { x: 470, y: 230, l: 'api', i: 'server', sub: 'build: .', w: 160 },
    worker: { x: 470, y: 370, l: 'worker', i: 'gear', sub: 'same image', w: 160 },
    db: { k: 'db', x: 800, y: 230, l: 'db', i: 'grid', sub: 'postgres:16 · pgdata', w: 200, h: 76 },
    note: { k: 'text', x: 800, y: 420, w: 280, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Wiki of commands', h: 'A wiki page of seven docker run commands',
      p: ['Starting the stack locally means following a wiki page: create two networks, two volumes, then seven `docker run` commands with 15 flags each, in the right order. People copy them wrong, the wiki is out of date (the worker now needs `REDIS_URL`), and tearing everything down means remembering every name.', 'All of that information is configuration. It belongs in a file in the repository, reviewed and versioned with the code, and applied by one command.'],
      c: ['key', 'Compose turns a page of docker run commands into a declarative file and one command.'],
      show: ['cli', 'note'], o: { note: { t: 'docker network create … ×2\ndocker volume create … ×2\ndocker run … ×7 (in order)' } }, m: ['!11', '!always', '!~10 min', '—'] },
    { tag: 'CONCEPT', n: 'compose.yaml', h: 'compose.yaml: services, networks, volumes',
      p: ['A Compose file declares **services** (each becomes one or more containers), plus the **volumes** and **networks** they use. Each service has an `image` (pull) or a `build` (build from a Dockerfile, optionally also tagged with `image`), and the same settings you know from `docker run`: `ports`, `environment`, `env_file`, `volumes`, `command`, `restart`, `healthcheck`, `user`, resource limits.', 'The file is named `compose.yaml` (older `docker-compose.yml` still works), and the tool is the `docker compose` plugin (V2, with a space). The obsolete `version:` key is no longer needed.'],
      c: ['tip', 'Run `docker compose config` to see the fully resolved file, with variables and overrides applied.'],
      show: ['file', 'cli', 'proxy', 'api', 'worker', 'db', 'note'], o: { note: { t: 'services: proxy, api, worker, db\nvolumes: pgdata\n(networks: default created automatically)' } }, f: [['file', 'cli', 'acc2', 'reads']] },
    { tag: 'SOLUTION', n: 'Services', h: 'Writing the services',
      p: ['`db`: `image: postgres:16.4`, `environment: POSTGRES_PASSWORD…`, `volumes: - pgdata:/var/lib/postgresql/data`. `api`: `build: .`, `image: ghcr.io/acme/orders-api:dev`, `env_file: .env`, `environment: DATABASE_URL: postgresql://orders:…@db:5432/orders`. `worker`: the same image with `command: ["python", "-m", "app.worker"]`. `proxy`: `image: nginx:1.27`, `ports: - "80:80"`, a read-only config mount.', 'Notice what is missing: no `ports` on api, worker or db. They talk over the project network by service name. Only the proxy is published, exactly as in the networking lesson.'],
      c: ['key', 'Service names are DNS names. Only the edge service has `ports:`.'],
      o: { db: { s: 'good' }, api: { s: 'good', sub: 'build: . · DATABASE_URL=…@db' }, worker: { s: 'good', sub: 'command: python -m app.worker' }, proxy: { s: 'good', sub: 'ports: 80:80' } }, f: [['proxy', 'api', 'good', 'api:8000'], ['api', 'db', 'good', 'db:5432'], ['worker', 'db', 'good', 'db:5432']] },
    { tag: 'SOLUTION', n: 'up', h: 'docker compose up',
      p: ['`docker compose up -d` builds images that need building, creates the network and volumes, and starts every service. `--build` forces a rebuild; `--wait` waits until services are running and healthy. `docker compose ps` lists containers with status and health; `docker compose logs -f api worker` follows chosen services, with coloured prefixes.', 'A new developer now runs `git clone` and `docker compose up -d`. The wiki page shrinks to one line.'],
      c: ['tip', '`docker compose up -d --wait` is ideal in scripts and CI: it returns only when the stack is healthy.'],
      o: { note: { t: '$ docker compose up -d --wait\n✔ Network orders_default  ✔ Volume orders_pgdata\n✔ Container orders-db-1  Healthy  ✔ orders-api-1  Healthy' } }, f: [['file', 'cli', 'acc2'], ['cli', 'api', 'good', 'create'], ['cli', 'db', 'good', 'create'], ['proxy', 'api', 'good'], ['api', 'db', 'good']], d: ['+ Whole stack from one command', '+ Config versioned in git'], m: ['+1', '+never (in git)', '+40 s', '—'] },
    { tag: 'CONCEPT', n: 'Projects', h: 'Projects, names and the default network',
      p: ['Compose groups everything under a **project** name, by default the directory name (`orders`), or `-p name` / `name:` in the file. Containers are named `orders-api-1`, the network `orders_default`, volumes `orders_pgdata`. Two checkouts of the same repo in different folders therefore do not collide, and `docker compose ls` lists running projects.', 'Every service joins `orders_default` unless you define networks yourself; that is why `db` resolves without any network configuration. You can still declare `frontend` and `backend` networks and attach services selectively, as in Module 07.'],
      c: ['tip', 'Set `name: orders` at the top of compose.yaml so the project name does not depend on the folder.'],
      o: { note: { t: 'project orders → orders-api-1 · orders_default · orders_pgdata' } } },
    { tag: 'SOLUTION', n: 'exec & run', h: 'exec, run and one-off tasks',
      p: ['`docker compose exec api sh` opens a shell in the running api container; `docker compose exec db psql -U postgres orders` opens psql. `docker compose run --rm api alembic upgrade head` starts a **new** one-off container from the api service definition (same image, env, networks) to run a task, then removes it.', 'This is how you run migrations, seed scripts and management commands consistently on every machine.'],
      c: ['key', 'exec = into the running container. run --rm = a fresh one-off container with the same config.'],
      o: { note: { t: 'docker compose run --rm api alembic upgrade head' } }, f: [['cli', 'api', 'acc2', 'run --rm'], ['api', 'db', 'good', 'migrate']] },
    { tag: 'CONCEPT', n: 'Reconcile', h: 'How Compose decides what to recreate',
      p: ['`up` is declarative: Compose compares the desired configuration with existing containers and recreates only services whose config (or image) changed. Change an env var on `worker` and run `up -d`: only `worker` is recreated; db keeps running and its volume is untouched.', '`docker compose down` stops and removes containers and the default network. Volumes are kept unless you add `-v`, which deletes them (and the database with them). `stop` / `start` pause the stack without removing anything.'],
      c: ['warn', '`docker compose down -v` deletes named volumes. Never type it on a server by habit.'],
      o: { worker: { s: 'acc2', sub: 'recreated (env changed)' }, note: { t: 'up -d after editing worker env → only orders-worker-1 recreated' } }, m: ['1', 'never', '40 s', '+1 of 4'] },
    { tag: 'CASE', n: 'Limits', h: 'Case: where Compose fits',
      p: ['Compose shines for local development, CI test environments and small single-server production deployments (the capstones use it that way). It runs on one host: no automatic failover to another machine, no rolling updates across nodes, no autoscaling.', '`deploy.replicas` and `docker compose up --scale worker=3` run several containers on that one host. When you need many hosts, the same concepts map onto Kubernetes, covered in the last capstone.'],
      c: ['tip', 'One server and a handful of services: Compose is often all you need.'],
      o: { worker: { s: '', sub: '--scale worker=3' }, note: { t: 'Compose: one host · Kubernetes: many hosts, self-healing, rollouts' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: Compose basics',
      table: [['Command / key', 'Meaning'], ['services:', 'Each becomes container(s)'], ['image / build', 'Pull or build (both = build and tag)'], ['ports', 'Publish (edge only)'], ['volumes', 'Named volumes or bind mounts'], ['up -d --wait', 'Create/update, wait healthy'], ['ps / logs -f', 'Status / logs'], ['exec / run --rm', 'Into running / one-off container'], ['down (-v)', 'Remove containers (and volumes!)'], ['config', 'Resolved configuration']],
      c: ['tip', 'Next: a Compose setup tuned for development: hot reload, seed data and tools.'],
      show: ['file', 'cli', 'proxy', 'api', 'worker', 'db', 'note'], o: { worker: { s: 'good', sub: 'same image' }, note: { t: 'One file, one command, the whole stack.' } }, f: [['proxy', 'api', 'good'], ['api', 'db', 'good'], ['worker', 'db', 'good']], m: ['1', 'never', '40 s', '1 of 4'] },
  ],
  code: { title: 'COMPOSE.YAML', src: `name: orders

services:
  proxy:
    image: nginx:1.27
    ports:
      - "80:80"
    volumes:
      - ./deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on: [api]

  api:
    build: .
    image: ghcr.io/acme/orders-api:dev
    env_file: .env
    environment:
      DATABASE_URL: postgresql://orders:orders@db:5432/orders
    restart: unless-stopped

  worker:
    image: ghcr.io/acme/orders-api:dev
    command: ["python", "-m", "app.worker"]
    env_file: .env
    environment:
      DATABASE_URL: postgresql://orders:orders@db:5432/orders
    restart: unless-stopped

  db:
    image: postgres:16.4
    environment:
      POSTGRES_USER: orders
      POSTGRES_PASSWORD: orders
      POSTGRES_DB: orders
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:

# docker compose up -d --build
# docker compose ps
# docker compose logs -f api worker
# docker compose run --rm api alembic upgrade head
# docker compose down          (keeps pgdata)` },
  quiz: [
    ['How does the api service reach the db service?', ['localhost:5432', 'db:5432 on the project network', 'The host IP'], 1, 'Service names are DNS names.'],
    ['What does docker compose down -v also delete?', ['Images', 'Named volumes (your data)', 'The compose file'], 1, 'Be very careful with -v.'],
    ['You change only the worker’s environment and run up -d. What happens?', ['Everything restarts', 'Only worker is recreated', 'Nothing until down'], 1, 'Compose reconciles changes.'],
  ],
},

'compose-dev': {
  min: 13,
  learn: ['Set up hot reload with bind mounts or Compose watch', 'Keep dependencies inside the container while editing code on the host', 'Seed a development database automatically', 'Add dev-only tools (mail catcher, DB admin) cleanly', 'Run tests in the same environment as CI', 'Fix common dev pain: file permissions and slow mounts'],
  met: ['Edit → see change', 'Onboarding time', 'Works like CI', 'Local installs needed'],
  nodes: {
    dev: { k: 'user', x: 100, y: 230, l: 'Developer', sub: 'edits on host' },
    src: { k: 'db', x: 330, y: 230, l: './app', i: 'folder', sub: 'source on host', w: 180, h: 70 },
    api: { x: 600, y: 110, l: 'api (dev target)', i: 'server', sub: 'uvicorn --reload', w: 220 },
    db: { k: 'db', x: 600, y: 300, l: 'db', i: 'grid', sub: 'seeded on first start', w: 200, h: 70 },
    tools: { k: 'chips', x: 880, y: 210, w: 220, l: 'DEV TOOLS', c: ['mailpit :8025', 'adminer :8081'] },
    note: { k: 'text', x: 600, y: 440, w: 420, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Rebuild loop', h: 'Rebuild the image to see a one-line change',
      p: ['With the basic compose file, every code change means `docker compose up -d --build`: 15 seconds of rebuilding before the change is visible. Developers give up and run the app directly on their laptops again, with their own Python versions and a local Postgres, and the “works on my machine” bugs return.', 'A development setup needs a fast inner loop: save the file, see the change in a second, with the same dependencies as production.'],
      c: ['key', 'If the container dev loop is slower than the native one, people will stop using it.'],
      show: ['dev', 'api', 'db', 'note'], o: { api: { s: 'bad', sub: 'rebuild per change' }, note: { t: 'edit → docker compose up --build → 15 s → test' } }, f: [['dev', 'api', 'bad', 'rebuild 15 s']], m: ['!15 s', '2 h', 'mostly', 'Docker only'] },
    { tag: 'SOLUTION', n: 'Mount + reload', h: 'Bind-mount the source and run with reload',
      p: ['Mount just the source directory over the image’s copy: `volumes: - ./app:/app/app` and override the command with a reloading server: `command: uvicorn app.main:app --host 0.0.0.0 --reload`. Edits on the host are visible inside the container immediately, and uvicorn restarts in under a second.', 'Dependencies still come from the image (installed during build into the venv or site-packages), so everyone runs identical library versions. Only the code is live.'],
      c: ['tip', 'Mount the code folder, not the whole project root, so the image’s installed dependencies are not hidden.'],
      add: ['src'], o: { api: { s: 'good', sub: 'uvicorn --reload' }, note: { t: 'volumes: ./app:/app/app · command: … --reload' } }, f: [['dev', 'src', 'acc2', 'save'], ['src', 'api', 'good', 'bind mount → reload']], d: ['+ Changes visible in ~1 s', '+ Dependencies still from the image'], m: ['+1 s', '2 h', 'mostly', 'Docker only'] },
    { tag: 'SOLUTION', n: 'Compose watch', h: 'Compose watch: sync and rebuild rules',
      p: ['`develop.watch` in compose.yaml tells `docker compose watch` (or `up --watch`) what to do when files change: `action: sync` copies changed files into the container (fast, works well on macOS/Windows where bind mounts can be slow), `action: rebuild` rebuilds the image when, say, `requirements.txt` changes, and `sync+restart` syncs config files and restarts the service.', 'This gives the right reaction per file type: code syncs, dependency changes rebuild automatically. Nobody has to remember to rebuild after pulling a branch with new packages.'],
      c: ['key', 'Code → sync. Dependency manifest → rebuild. Config → sync+restart.'],
      o: { note: { t: 'develop.watch:\n  - {action: sync, path: ./app, target: /app/app}\n  - {action: rebuild, path: requirements.txt}' } } },
    { tag: 'SOLUTION', n: 'Dev target', h: 'A dev build target with dev tools',
      p: ['Use the multi-stage Dockerfile’s `dev` stage: `build: { context: ., target: dev }`. That stage adds pytest, debuggers and linters on top of the build stage, while production builds the slim runtime stage. One Dockerfile, two images, no dev tools in production.', 'For debugging, publish the debugger port in dev only (`5678` for debugpy) and attach from your editor; VS Code and JetBrains both support attaching to a process in a container.'],
      c: ['tip', 'Production stays the default target. Dev settings live in dev-only files (next lessons: overrides and profiles).'],
      o: { api: { l: 'api (dev target)', sub: 'pytest · debugpy :5678 · --reload' } } },
    { tag: 'SOLUTION', n: 'Seed data', h: 'A database that seeds itself',
      p: ['The official Postgres image runs any `*.sql` or `*.sh` files in `/docker-entrypoint-initdb.d/` the **first** time it initialises an empty data volume. Mount `./dev/seed:/docker-entrypoint-initdb.d:ro` with a schema and realistic sample data (users, products, a few hundred orders), and every new developer gets a useful database on first `up`.', 'Because it runs only on an empty volume, resetting is explicit: `docker compose down -v && docker compose up -d` gives a fresh seeded database. For app-managed schemas, run migrations plus a seed command via `docker compose run --rm api python -m app.seed`.'],
      c: ['warn', 'Init scripts do not run again on an existing volume. Changed the seed? Remove the dev volume.'],
      o: { db: { s: 'good', sub: 'seeded: 50 users · 400 orders' }, note: { t: './dev/seed:/docker-entrypoint-initdb.d:ro (first start only)' } }, f: [['src', 'api', 'good'], ['api', 'db', 'good']], d: ['+ Realistic data on first start'], m: ['1 s', '+10 min', 'mostly', 'Docker only'] },
    { tag: 'SOLUTION', n: 'Dev tools', h: 'Dev-only helper services',
      p: ['Add services that make development pleasant without installing anything: **Mailpit** catches every email the app sends and shows it in a web UI (`SMTP_HOST=mailpit`), **Adminer** or pgAdmin browse the database, a fake S3 (MinIO) or a mock payment server replaces external dependencies.', 'Put them under a `dev` profile (covered in the profiles lesson) so they never start in other environments.'],
      c: ['tip', 'Never send real emails from development. A mail catcher makes that impossible by design.'],
      add: ['tools'], o: { tools: { c: ['mailpit :8025', 'adminer :8081', 'minio :9001'] } }, f: [['api', 'tools', 'acc2', 'SMTP → mailpit']] },
    { tag: 'SOLUTION', n: 'Tests', h: 'Run tests exactly like CI',
      p: ['`docker compose run --rm api pytest -q` runs the test suite inside the same image, against the same Postgres version that production uses. CI runs the identical command, so “passes locally, fails in CI” becomes rare. Use a separate test database or a dedicated compose file for tests to avoid wiping dev data.', 'For integration tests, `docker compose up -d --wait` brings dependencies up healthy before tests start.'],
      c: ['key', 'Same command locally and in CI = same results.'],
      o: { note: { t: 'docker compose run --rm api pytest -q → 214 passed in 9.8s' } }, m: ['1 s', '10 min', '+identical', 'Docker only'] },
    { tag: 'CASE', n: 'Pain points', h: 'Case: permissions and slow mounts',
      p: ['On Linux, files created by the container in bind-mounted folders (coverage reports, migrations) may be owned by the container user. In dev, run as your own UID: `user: "${UID}:${GID}"` with those variables exported, or create the dev image user with a matching UID via build args.', 'On macOS and Windows, bind mounts cross a VM boundary and can be slow for huge trees. Keep `node_modules` or `.venv` inside the container (an anonymous volume over that path), use Compose watch `sync`, and on Windows keep the project inside the WSL filesystem.'],
      c: ['tip', 'Big dependency folders belong in the container or a volume, not in the bind mount.'],
      o: { note: { t: 'volumes: - ./web:/web  - /web/node_modules   (keep deps in container)' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: Compose for development',
      table: [['Need', 'Technique'], ['Fast loop', 'Bind-mount source + --reload'], ['Smart reactions', 'develop.watch: sync / rebuild / sync+restart'], ['Dev tools in image', 'build target: dev'], ['Data', 'initdb.d seed or seed command'], ['Helpers', 'Mailpit, Adminer, MinIO in a dev profile'], ['Tests', 'docker compose run --rm api pytest'], ['Permissions', 'user: UID:GID in dev'], ['Speed (Mac/Win)', 'Deps in container, watch sync, WSL']],
      c: ['tip', 'Next: making services start in the right order, and wait for each other properly.'],
      show: ['dev', 'src', 'api', 'db', 'tools', 'note'], o: { note: { t: 'Save → 1 s → see it, with production’s dependencies.' } }, f: [['dev', 'src', 'acc2'], ['src', 'api', 'good'], ['api', 'db', 'good'], ['api', 'tools', 'acc2']], m: ['1 s', '10 min', 'identical', 'Docker only'] },
  ],
  code: { title: 'COMPOSE.YAML (DEV)', src: `services:
  api:
    build:
      context: .
      target: dev
    command: ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--reload"]
    ports:
      - "127.0.0.1:8000:8000"
      - "127.0.0.1:5678:5678"          # debugpy
    environment:
      DATABASE_URL: postgresql://orders:orders@db:5432/orders
      SMTP_HOST: mailpit
    develop:
      watch:
        - action: sync
          path: ./app
          target: /app/app
        - action: rebuild
          path: requirements.txt

  db:
    image: postgres:16.4
    environment: { POSTGRES_USER: orders, POSTGRES_PASSWORD: orders, POSTGRES_DB: orders }
    volumes:
      - devdata:/var/lib/postgresql/data
      - ./dev/seed:/docker-entrypoint-initdb.d:ro

  mailpit:
    image: axllent/mailpit:v1.21
    ports: ["127.0.0.1:8025:8025"]
    profiles: [dev]

  adminer:
    image: adminer:4
    ports: ["127.0.0.1:8081:8080"]
    profiles: [dev]

volumes:
  devdata:

# docker compose --profile dev up -d
# docker compose watch
# docker compose run --rm api pytest -q
# docker compose down -v && docker compose up -d     # fresh seeded DB` },
  quiz: [
    ['Why mount ./app rather than the whole project over /app?', ['Faster', 'So installed dependencies in the image are not hidden', 'Required by uvicorn'], 1, 'A mount replaces the target directory.'],
    ['When do /docker-entrypoint-initdb.d scripts run?', ['Every start', 'Only when the data volume is empty (first init)', 'On docker compose down'], 1, 'Remove the volume to re-seed.'],
    ['Compose watch action for requirements.txt?', ['sync', 'rebuild', 'ignore'], 1, 'Dependencies need a new image.'],
  ],
},

'compose-deps': {
  min: 12,
  learn: ['Explain why start order is not readiness', 'Use depends_on with condition: service_healthy', 'Write health checks for Postgres and Redis', 'Run one-time setup with service_completed_successfully', 'Still retry connections in the app', 'Design startup so restarts and outages self-heal'],
  met: ['Startup failures', 'Manual restarts', 'Time to healthy', 'Self-heals'],
  nodes: {
    db: { k: 'db', x: 150, y: 230, l: 'db', i: 'grid', sub: 'postgres', w: 170, h: 70 },
    mig: { x: 440, y: 100, l: 'migrate', i: 'tool', sub: 'alembic upgrade head', w: 210 },
    api: { x: 440, y: 260, l: 'api', i: 'server', w: 160 },
    worker: { x: 440, y: 400, l: 'worker', i: 'gear', w: 160 },
    tl: { k: 'text', x: 800, y: 230, w: 320, l: 'TIMELINE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Race', h: 'The API starts before the database is ready',
      p: ['On `docker compose up` the API crashes about half the time with `connection refused` on port 5432. Postgres takes a few seconds to initialise, especially on first start with a fresh volume, and the API tries to connect immediately. With `restart: unless-stopped` it eventually comes up after a few crash loops; without it, developers run `up` twice and shrug.', 'Plain `depends_on: [db]` does not help much: it only means “start the db container first”, not “wait until Postgres accepts connections”.'],
      c: ['key', 'Started is not ready. A container can be running for seconds before its service accepts connections.'],
      show: ['db', 'api', 'worker', 'tl'], o: { api: { s: 'bad', sub: 'connection refused' }, tl: { t: '0.0s db started\n0.3s api started → connect db:5432 ✗\n4.1s postgres ready to accept connections' } }, f: [['api', 'db', 'bad', 'too early']], m: ['!~50%', '!often', '?', 'no'] },
    { tag: 'CONCEPT', n: 'Health first', h: 'Give the dependency a health check',
      p: ['To wait for readiness, Compose needs to know what “ready” means for the database. Postgres ships `pg_isready`: `healthcheck: test: ["CMD-SHELL", "pg_isready -U orders -d orders"], interval: 2s, timeout: 3s, retries: 20, start_period: 10s`. Redis: `["CMD", "redis-cli", "ping"]`. Your API: its `/health/ready` endpoint.', '`docker compose ps` now shows `(healthy)` next to `db` once Postgres really accepts connections.'],
      c: ['tip', 'Use short intervals for dependencies during startup (2 s), so dependants do not wait longer than necessary.'],
      o: { db: { s: 'good', sub: 'healthcheck: pg_isready' }, tl: { t: '0.0s db started (starting)\n4.1s db healthy' } } },
    { tag: 'SOLUTION', n: 'service_healthy', h: 'depends_on with condition: service_healthy',
      p: ['Long-form `depends_on` adds conditions: `depends_on: db: condition: service_healthy`. Compose now starts `api` only after `db` reports healthy. The worker gets the same. `docker compose up` succeeds first time, every time.', 'Add `restart: true` under the dependency to have Compose restart dependants when the dependency is restarted by a compose operation, which keeps connection pools fresh.'],
      c: ['key', '`condition: service_healthy` turns “start order” into “ready order”.'],
      o: { api: { s: 'good', sub: 'started after db healthy' }, worker: { s: 'good' }, tl: { t: '0.0s db started\n4.1s db healthy\n4.2s api, worker started → connected ✓' } }, f: [['db', 'api', 'good', 'healthy → start'], ['db', 'worker', 'good', 'healthy → start']], d: ['+ API waits for a ready database', '- No more crash loops on startup'], m: ['+0', '+none', '+6 s', 'no'] },
    { tag: 'SOLUTION', n: 'Migrations', h: 'One-time setup: service_completed_successfully',
      p: ['Migrations must run before the API serves traffic, and exactly once, not in every replica. Add a `migrate` service using the API image with `command: ["alembic", "upgrade", "head"]` and `restart: "no"`, depending on `db: service_healthy`. Then the API depends on `migrate: condition: service_completed_successfully`.', 'If the migration fails (non-zero exit), the API never starts, and `docker compose logs migrate` shows why. The order is now db healthy → migrate completes → api and worker start.'],
      c: ['tip', 'The same pattern works for creating buckets, loading fixtures or waiting for any one-time initialisation.'],
      add: ['mig'], o: { mig: { s: 'good', sub: 'exit 0' }, tl: { t: '4.1s db healthy\n4.2s migrate started\n6.0s migrate exited 0\n6.1s api, worker started' } }, f: [['db', 'mig', 'good', 'healthy'], ['mig', 'api', 'good', 'completed'], ['mig', 'worker', 'good', 'completed']], m: ['0', 'none', '+8 s', 'no'] },
    { tag: 'PROBLEM', n: 'Later outages', h: 'depends_on only helps at startup',
      p: ['At 14:00 the database container restarts after an update. `depends_on` does nothing now: it only orders startup. The API’s pool holds dead connections, requests fail, and if the app crashes on a failed connection at boot, a restart during the outage loops until the database is back.', 'In production (and on Kubernetes, which has no `depends_on`), dependencies come and go independently. Ordering is a convenience; resilience must live in the app.'],
      c: ['warn', 'Never rely on startup ordering for correctness. Dependencies fail at any time, not only at boot.'],
      o: { db: { s: 'bad', sub: 'restarting (14:00)' }, api: { s: 'bad', sub: 'stale connections' }, tl: { t: '14:00:00 db restarting\n14:00:01 api: server closed the connection unexpectedly' } }, f: [['api', 'db', 'bad', 'dead pool']], m: ['0', '!after outages', '8 s', '!no'] },
    { tag: 'SOLUTION', n: 'Retry', h: 'Retry with backoff in the application',
      p: ['Make the app tolerant: on startup, retry the database connection with exponential backoff and jitter (1 s, 2 s, 4 s… up to a limit) instead of crashing; configure the pool to validate connections (`pool_pre_ping=True` in SQLAlchemy) and recycle them; return 503 from readiness while the database is down so the proxy and orchestrator route around the instance.', 'Now the 14:00 restart produces a few seconds of 503s and then recovers on its own, with no human involved.'],
      c: ['key', 'Startup order for convenience, retries and readiness for resilience. You need both.'],
      o: { db: { s: 'good', sub: 'back 14:00:06' }, api: { s: 'good', sub: 'pool_pre_ping · retry' }, tl: { t: '14:00:00 db restarting\n14:00:01 api ready=false (503)\n14:00:06 api reconnected, ready=true' } }, f: [['api', 'db', 'good', 'reconnect']], d: ['+ App recovers from database restarts by itself'], m: ['0', '+none', '8 s', '+yes'] },
    { tag: 'CASE', n: 'Wait scripts', h: 'Case: wait-for scripts and when to use them',
      p: ['Before health conditions existed, people added `wait-for-it.sh db:5432 -- uvicorn …` to entrypoints. Those scripts only check that the port is open (Postgres opens the port before it is ready to serve queries during recovery) and hard-code topology into the image. Prefer health checks plus app-level retries.', 'A wait loop can still be useful in CI scripts outside Compose: `until docker compose exec -T db pg_isready; do sleep 1; done`.'],
      c: ['tip', '`docker compose up --wait` is usually a cleaner CI gate than custom wait loops.'],
      o: { tl: { t: 'until docker compose exec -T db pg_isready -U orders; do sleep 1; done' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: dependencies and startup order',
      table: [['Need', 'Use'], ['Start db first', 'depends_on: [db] (order only)'], ['Wait until ready', 'condition: service_healthy + healthcheck'], ['Run once first', 'condition: service_completed_successfully'], ['Postgres check', 'pg_isready -U user -d db'], ['Redis check', 'redis-cli ping'], ['Restart dependants', 'depends_on … restart: true'], ['Runtime outages', 'Retry with backoff, pool_pre_ping, readiness 503'], ['CI gate', 'docker compose up --wait']],
      c: ['tip', 'Next: one Compose setup for dev, CI and production with profiles, overrides and env files.'],
      show: ['db', 'mig', 'api', 'worker', 'tl'], o: { tl: { t: 'db healthy → migrate ✓ → api, worker · retries for later blips' } }, f: [['db', 'mig', 'good'], ['mig', 'api', 'good'], ['mig', 'worker', 'good'], ['api', 'db', 'good']], m: ['0', 'none', '8 s', 'yes'] },
  ],
  code: { title: 'COMPOSE.YAML', src: `services:
  db:
    image: postgres:16.4
    environment: { POSTGRES_USER: orders, POSTGRES_PASSWORD: orders, POSTGRES_DB: orders }
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U orders -d orders"]
      interval: 2s
      timeout: 3s
      retries: 20
      start_period: 10s

  redis:
    image: redis:7.4
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 2s
      retries: 10

  migrate:
    image: ghcr.io/acme/orders-api:1.5
    command: ["alembic", "upgrade", "head"]
    environment: { DATABASE_URL: postgresql://orders:orders@db:5432/orders }
    depends_on:
      db: { condition: service_healthy }
    restart: "no"

  api:
    image: ghcr.io/acme/orders-api:1.5
    environment:
      DATABASE_URL: postgresql://orders:orders@db:5432/orders
      REDIS_URL: redis://redis:6379/0
    depends_on:
      db: { condition: service_healthy, restart: true }
      redis: { condition: service_healthy }
      migrate: { condition: service_completed_successfully }
    restart: unless-stopped

volumes:
  pgdata:

# Python side: engine = create_engine(url, pool_pre_ping=True, pool_recycle=1800)
# docker compose up -d --wait` },
  quiz: [
    ['What does plain depends_on: [db] guarantee?', ['db accepts connections', 'db container is started first', 'db is healthy'], 1, 'Order only, not readiness.'],
    ['How do you run migrations once before the API starts?', ['RUN in the Dockerfile', 'A migrate service + condition: service_completed_successfully', 'Inside every API replica'], 1, 'One-time job, gated on success.'],
    ['Why still add retries in the app?', ['Compose requires it', 'depends_on only orders startup; dependencies fail later too', 'For faster builds'], 1, 'Resilience belongs in the app.'],
  ],
},

'compose-profiles': {
  min: 12,
  learn: ['Use .env and variable interpolation with defaults', 'Layer files with compose.override.yaml and -f', 'Use profiles for optional services', 'Use include and extends to share configuration', 'Structure one stack for dev, CI and production', 'Check the effective config before deploying'],
  met: ['Compose files', 'Duplicated YAML', 'Wrong-env mistakes', 'Services in prod'],
  nodes: {
    base: { k: 'doc', x: 160, y: 120, l: 'compose.yaml', i: 'doc', sub: 'shared base', w: 210 },
    ovr: { k: 'doc', x: 160, y: 260, l: 'compose.override.yaml', i: 'code', sub: 'dev (auto-loaded)', w: 240 },
    prod: { k: 'doc', x: 160, y: 400, l: 'compose.prod.yaml', i: 'server', sub: 'production', w: 220 },
    env: { k: 'doc', x: 480, y: 400, l: '.env', i: 'key', sub: 'TAG, ports, names', w: 160 },
    eff: { x: 520, y: 200, l: 'Effective config', i: 'layers', sub: 'docker compose config', w: 230 },
    svc: { k: 'chips', x: 860, y: 200, w: 260, l: 'SERVICES STARTED', c: ['proxy', 'api', 'worker', 'db'] },
    note: { k: 'text', x: 860, y: 400, w: 260, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Copy-paste', h: 'Three nearly identical compose files',
      p: ['The repository has `docker-compose.yml`, `docker-compose.ci.yml` and `docker-compose.prod.yml`, each 150 lines, 80% identical. A health check fixed in one is missing in the others. Last month someone ran the dev file on the production server: Adminer and the mail catcher started there with public ports, and the database used the dev password.', 'Compose has four tools to avoid this: variable interpolation, override files, profiles and includes. Together they describe one stack with small, explicit differences per environment.'],
      c: ['key', 'Describe the shared stack once; express each environment as a small difference.'],
      show: ['base', 'ovr', 'prod', 'note'], o: { base: { l: 'docker-compose.yml', s: 'bad', sub: '150 lines' }, ovr: { l: 'docker-compose.ci.yml', s: 'bad', sub: '150 lines' }, prod: { l: 'docker-compose.prod.yml', s: 'bad', sub: '150 lines' }, note: { t: '80% duplicated · drift · dev tools ran in prod' } }, m: ['!3 × 150 lines', '!~360 lines', '!1 / month', '!+2 dev tools'] },
    { tag: 'CONCEPT', n: 'Variables', h: 'Variables, defaults and the .env file',
      p: ['Compose substitutes `${VAR}` in the file from your shell environment and from a `.env` file next to the compose file (or `--env-file`). Defaults and checks are built in: `${TAG:-dev}` uses `dev` if unset, `${DB_PASSWORD:?set DB_PASSWORD}` fails with a message if missing.', 'Typical variables: image tag, published ports, replica counts, external hostnames. Note the two different “env files”: `.env` feeds **interpolation in the compose file**; a service’s `env_file:` passes variables **into the container**.'],
      c: ['warn', '`.env` (interpolation) and `env_file:` (container environment) are different mechanisms. Mixing them up is very common.'],
      add: ['env'], o: { env: { sub: 'TAG=1.5.0 · HTTP_PORT=80' }, note: { t: 'image: ghcr.io/acme/orders-api:${TAG:-dev}\nports: ["${HTTP_PORT:-8080}:80"]' } }, f: [['env', 'base', 'acc2', 'interpolate']] },
    { tag: 'SOLUTION', n: 'Overrides', h: 'Base file plus override files',
      p: ['Keep `compose.yaml` as the shared base: services, images, networks, volumes, health checks. `compose.override.yaml` is loaded **automatically** when present, so put developer conveniences there: bind mounts, `--reload`, debug ports, the dev build target. A plain `docker compose up` gives the dev experience.', 'Production uses an explicit list that skips the override: `docker compose -f compose.yaml -f compose.prod.yaml up -d`. Later files merge into earlier ones: maps merge key by key, and most lists (like `ports`) are appended, so keep publishable ports out of the base.'],
      c: ['tip', 'Set `COMPOSE_FILE=compose.yaml:compose.prod.yaml` in the server’s `.env` so nobody forgets the -f flags there.'],
      o: { base: { l: 'compose.yaml', s: 'good', sub: 'shared base' }, ovr: { l: 'compose.override.yaml', s: 'good', sub: 'dev (auto-loaded)' }, prod: { l: 'compose.prod.yaml', s: 'good', sub: 'production' } }, f: [['base', 'eff', 'acc2', 'base'], ['ovr', 'eff', 'acc2', 'dev: auto']], d: ['+ Shared config written once', '+ Dev extras isolated in the override'], m: ['+base + 2 small', '+~40 lines', '1 / month', '+2 dev tools'] },
    { tag: 'SOLUTION', n: 'Profiles', h: 'Profiles for optional services',
      p: ['A service with `profiles: [dev]` starts only when that profile is active: `docker compose --profile dev up` or `COMPOSE_PROFILES=dev`. Services without profiles always start. Use it for Mailpit and Adminer (`dev`), load-testing tools (`load`), and admin one-offs (`tools`).', 'On the production server, no profile is set, so dev tools never start there, even if someone uses the wrong file.'],
      c: ['key', 'Profiles make optional services opt-in instead of something to remember to remove.'],
      o: { svc: { c: ['proxy', 'api', 'worker', 'db', '(dev: mailpit, adminer)'] }, note: { t: 'profiles: [dev] → only with --profile dev' } }, d: ['- Dev tools can no longer start in production by accident'], m: ['base + 2 small', '~40 lines', '+0', '+0 dev tools'] },
    { tag: 'SOLUTION', n: 'Production file', h: 'What goes in compose.prod.yaml',
      p: ['Only production differences: the pinned image tag `${TAG:?}` instead of `build`, `restart: unless-stopped`, resource limits (`deploy.resources.limits`), log rotation options, secrets from files, the proxy’s 443 port and certificate volume, and `replicas` for the worker.', 'Then always render before applying: `docker compose -f compose.yaml -f compose.prod.yaml config` shows exactly what will run, with every variable resolved. Review that output in deploy pull requests.'],
      c: ['tip', '`docker compose config --quiet` exits non-zero on invalid files or missing required variables: put it in CI.'],
      o: { eff: { s: 'good', sub: 'compose.yaml + compose.prod.yaml' } }, f: [['base', 'eff', 'acc2'], ['prod', 'eff', 'good', 'prod: -f'], ['env', 'eff', 'acc2', 'TAG=1.5.0'], ['eff', 'svc', 'good', 'up -d']] },
    { tag: 'CONCEPT', n: 'include & extends', h: 'include and extends for sharing',
      p: ['`include:` pulls other compose files in as separate units, handy when a team owns a shared dependency stack (`include: - ../platform/observability.yaml`). Each included file resolves its own relative paths.', '`extends:` lets a service inherit another service’s definition: `worker: extends: { service: api }` plus a different `command`. YAML anchors and `x-` extension fields (`x-app: &app …` then `<<: *app`) do the same within one file.'],
      c: ['tip', 'x-fields + anchors are the simplest way to share env and logging config between api and worker.'],
      o: { note: { t: 'x-app: &app\n  image: …:${TAG}\n  env_file: app.env\nservices:\n  api: { <<: *app }\n  worker: { <<: *app, command: [python, -m, app.worker] }' } } },
    { tag: 'CASE', n: 'CI', h: 'Case: the CI configuration',
      p: ['CI uses the base plus a tiny `compose.ci.yaml`: build from the current commit, no bind mounts, a tmpfs database for speed, and a `tests` service under a `ci` profile that runs pytest. The pipeline step is `docker compose -f compose.yaml -f compose.ci.yaml --profile ci run --rm tests`.', 'Because it shares the base file with production, health checks and service names in CI are the real ones, so passing CI means much more.'],
      c: ['key', 'CI should differ from production only where it must.'],
      o: { svc: { c: ['api', 'db (tmpfs)', 'tests (ci profile)'] }, note: { t: 'docker compose -f compose.yaml -f compose.ci.yaml --profile ci run --rm tests' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: profiles, overrides and env files',
      table: [['Tool', 'Use for'], ['${VAR:-default} / ${VAR:?msg}', 'Values and required checks'], ['.env', 'Interpolation in the compose file'], ['env_file:', 'Variables inside a container'], ['compose.override.yaml', 'Dev settings, auto-loaded'], ['-f a -f b / COMPOSE_FILE', 'Explicit layering (prod, CI)'], ['profiles', 'Optional services (dev, tools, ci)'], ['include / extends / x- anchors', 'Share config'], ['docker compose config', 'Review the effective result']],
      c: ['tip', 'Module 08 complete. Next: running containers securely and reliably in production.'],
      show: ['base', 'ovr', 'prod', 'env', 'eff', 'svc', 'note'], o: { svc: { c: ['proxy', 'api', 'worker ×2', 'db'] }, note: { t: 'One base, small differences, rendered and reviewed.' } }, f: [['base', 'eff', 'acc2'], ['prod', 'eff', 'good'], ['env', 'eff', 'acc2'], ['eff', 'svc', 'good']], m: ['base + 2 small', '~40 lines', '0', '0 dev tools'] },
  ],
  code: { title: 'COMPOSE FILES', src: `# compose.yaml (shared base)
name: orders
x-app: &app
  image: ghcr.io/acme/orders-api:\${TAG:-dev}
  env_file: app.env
  depends_on:
    db: { condition: service_healthy }
services:
  api: { <<: *app }
  worker: { <<: *app, command: ["python", "-m", "app.worker"] }
  db:
    image: postgres:16.4
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U orders"], interval: 2s, retries: 20 }
  mailpit: { image: "axllent/mailpit:v1.21", profiles: [dev], ports: ["127.0.0.1:8025:8025"] }
volumes: { pgdata: {} }

# compose.override.yaml (dev, auto-loaded)
services:
  api:
    build: { context: ., target: dev }
    command: ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--reload"]
    ports: ["127.0.0.1:8000:8000"]
    volumes: ["./app:/app/app"]

# compose.prod.yaml
services:
  api:
    image: ghcr.io/acme/orders-api:\${TAG:?set TAG}
    restart: unless-stopped
    deploy: { resources: { limits: { memory: 512M, cpus: "1.0" } } }
    logging: { driver: local, options: { max-size: 10m, max-file: "5" } }
  worker:
    restart: unless-stopped
    deploy: { replicas: 2 }

# server .env:  COMPOSE_FILE=compose.yaml:compose.prod.yaml   TAG=1.5.0
# docker compose config --quiet && docker compose up -d --wait` },
  quiz: [
    ['What is compose.override.yaml?', ['A production file', 'Automatically merged on top of compose.yaml when present', 'A backup'], 1, 'Ideal for dev settings.'],
    ['A service with profiles: [dev] starts…', ['Always', 'Only when the dev profile is active', 'Only in production'], 1, 'Profiles are opt-in.'],
    ['${TAG:?set TAG} does what if TAG is unset?', ['Uses an empty tag', 'Fails with the message “set TAG”', 'Uses latest'], 1, 'Required-variable check.'],
  ],
},
};
