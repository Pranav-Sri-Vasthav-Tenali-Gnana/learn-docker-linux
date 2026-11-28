// Module 07 · Data & Networking (detailed)
export default {
'volumes': {
  min: 13,
  learn: ['Explain why container writable layers are not for data', 'Use named volumes for databases and state', 'Use bind mounts for development and host config', 'Use tmpfs for scratch data', 'Handle ownership and permissions of mounted data', 'Back up and restore volumes'],
  met: ['Data after rm', 'Storage type', 'Backup', 'Write perf'],
  nodes: {
    pg: { x: 140, y: 230, l: 'postgres container', i: 'grid', sub: '/var/lib/postgresql/data', w: 240 },
    rw: { x: 470, y: 90, l: 'Container layer', i: 'doc', sub: 'deleted with container', w: 220 },
    vol: { k: 'db', x: 470, y: 260, l: 'Named volume pgdata', i: 'db', sub: '/var/lib/docker/volumes/pgdata', w: 270, h: 76 },
    bind: { k: 'db', x: 470, y: 420, l: 'Bind mount', i: 'folder', sub: './src → /app', w: 220, h: 70 },
    bk: { x: 820, y: 260, l: 'Backup', i: 'clock', sub: 'pg_dump / tar', w: 180 },
    note: { k: 'text', x: 820, y: 430, w: 280, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Data gone', h: '“I upgraded Postgres and all the orders vanished”',
      p: ['A developer runs Postgres for staging with `docker run -d --name db postgres:16`. Weeks of test orders accumulate. To upgrade to a newer patch version, they run `docker rm -f db` and start a new container from `postgres:16.4`. The database is empty.', 'The data lived in the container’s writable layer, which is deleted together with the container. Containers are designed to be replaced; anything that must outlive one has to live somewhere else.'],
      c: ['warn', 'Never keep state in a container’s writable layer. Removing the container removes the data.'],
      show: ['pg', 'rw', 'note'], o: { rw: { s: 'bad', sub: 'orders data · gone after rm' }, note: { t: 'docker rm -f db → writable layer deleted → 0 orders' } }, f: [['pg', 'rw', 'bad', 'writes data']], m: ['!lost', '!container layer', '!none', 'slow (CoW)'] },
    { tag: 'CONCEPT', n: 'Mount types', h: 'Three ways to put data outside the container layer',
      p: ['**Volumes** are storage managed by Docker (`docker volume create pgdata`), stored under `/var/lib/docker/volumes/` and mounted into containers by name. **Bind mounts** map an existing host path into the container (`-v /srv/config:/etc/app:ro` or `-v "$PWD":/app`). **tmpfs** mounts live only in memory and vanish on stop: good for scratch files and secrets.', 'All three bypass the copy-on-write layer, so writes are also faster, which matters for databases. Syntax: the short `-v source:target[:ro]` or the explicit `--mount type=volume,source=pgdata,target=/var/lib/postgresql/data`.'],
      c: ['key', 'Volume = Docker-managed data. Bind mount = a host path you choose. tmpfs = memory only.'],
      add: ['vol', 'bind'], o: { rw: { s: '', sub: 'deleted with container' }, note: { t: '-v pgdata:/var/lib/postgresql/data · -v ./src:/app · --tmpfs /tmp' } }, f: [] },
    { tag: 'SOLUTION', n: 'Named volume', h: 'A named volume for the database',
      p: ['`docker run -d --name db -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=… postgres:16.4`. If the volume does not exist, Docker creates it; if it is empty, Docker copies in whatever the image had at that path (which is why the database initialises correctly). Remove and recreate the container as often as you like: the data stays in `pgdata`.', 'Upgrading a patch version is now `docker rm -f db` and `docker run … postgres:16.5` with the same volume. (Major versions still need `pg_upgrade` or dump/restore; the volume does not change how Postgres stores data.)'],
      c: ['tip', 'Check where the image expects data: its documentation or `docker inspect -f "{{.Config.Volumes}}" postgres:16`.'],
      o: { vol: { s: 'good', sub: 'pgdata · survives rm' }, note: { t: 'docker rm -f db && docker run … -v pgdata:… postgres:16.5 → data still there' } }, f: [['pg', 'vol', 'good', 'writes data']], d: ['+ Data survives container removal and upgrades'], m: ['+kept', '+named volume', 'none', '+native'] },
    { tag: 'SOLUTION', n: 'Bind mounts', h: 'Bind mounts for development and host config',
      p: ['During development, mount your source code into the container so edits on the host appear instantly: `docker run -v "$PWD/app":/app/app orders-api:dev` with a reload-enabled server. In production, bind mounts are useful for host-managed config or certificates, mounted read-only: `-v /etc/orders/config.yml:/app/config.yml:ro`.', 'Bind mounts hide whatever was at the target path in the image, so mounting over `/app` can hide installed dependencies. Mount only the source directory, not the whole app folder.'],
      c: ['warn', 'A bind mount replaces the image’s directory at that path. Mount narrowly.'],
      o: { bind: { s: 'good', sub: './app → /app/app (dev reload)' } }, f: [['pg', 'vol', 'good'], ['bind', 'pg', 'acc2', 'host files']] },
    { tag: 'PROBLEM', n: 'Permissions', h: 'Permission denied on mounted directories',
      p: ['The API container runs as UID 10001 and writes uploads to a bind-mounted `./uploads`. The host folder is owned by Asha (UID 1000), so the container gets “Permission denied”. Running the container as root “fixes” it and then the host directory fills with root-owned files Asha cannot delete.', 'Remember Module 02: the kernel compares numbers. The container’s UID 10001 is UID 10001 on the host too (without user namespace remapping).'],
      c: ['key', 'Mounted files keep host ownership. Make UIDs match on purpose.'],
      o: { bind: { s: 'bad', sub: './uploads owned by 1000; container is 10001' }, note: { t: 'PermissionError: [Errno 13] /app/uploads/9f.png' } } },
    { tag: 'SOLUTION', n: 'Fix ownership', h: 'Fixing ownership cleanly',
      p: ['Options, in order of preference: use a **named volume** instead (Docker initialises it from the image, where you `chown`ed the directory to the app user); `chown 10001:10001 ./uploads` on the host for bind mounts; or in development run the container as your own UID with `--user "$(id -u):$(id -g)"` so files stay yours.', 'For read-only data, none of this matters: mount with `:ro` and let the container only read. Rootless Docker and user-namespace remapping are system-wide alternatives that map container root to an unprivileged host UID.'],
      c: ['tip', 'In the Dockerfile: `RUN mkdir -p /app/uploads && chown app:app /app/uploads` so new named volumes inherit that owner.'],
      o: { bind: { s: 'good', sub: 'named volume uploads (owner app)' }, note: { t: '-v uploads:/app/uploads  (initialised from image, owned by app)' } }, m: ['kept', 'named volume', 'none', 'native'] },
    { tag: 'SOLUTION', n: 'Backups', h: 'Backing up and restoring volumes',
      p: ['For databases, back up with the database’s own tool while it runs: `docker exec db pg_dump -U postgres -Fc orders > orders.dump`. A raw file copy of a live database directory may be inconsistent.', 'For other volumes, use a throwaway container to tar the data: `docker run --rm -v uploads:/data:ro -v "$PWD":/backup alpine tar czf /backup/uploads.tgz -C /data .` and restore the reverse way. Schedule it (Module 03), store copies off the host, and test restores.'],
      c: ['key', 'A volume protects data from container removal, not from disk failure or mistakes. Back it up.'],
      add: ['bk'], o: { bk: { s: 'good', sub: 'nightly pg_dump + tar → object storage' } }, f: [['vol', 'bk', 'good', 'pg_dump']], d: ['+ Nightly backups off the host'], m: ['kept', 'named volume', '+nightly', 'native'] },
    { tag: 'CASE', n: 'tmpfs & read-only', h: 'Case: read-only containers with tmpfs',
      p: ['A hardened container runs with `--read-only`: the root filesystem cannot be modified, so an attacker cannot drop tools or alter code. Most apps still need somewhere to write temp files: add `--tmpfs /tmp:size=64m` and volumes for real data.', 'This forces you to know exactly where your app writes, which is useful knowledge for debugging and security reviews.'],
      c: ['tip', 'Start with --read-only in staging; the errors tell you which paths need a tmpfs or volume.'],
      o: { note: { t: 'docker run --read-only --tmpfs /tmp:size=64m -v uploads:/app/uploads …' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: volumes and bind mounts',
      table: [['Type', 'Use for', 'Syntax'], ['Named volume', 'Databases, uploads, state', '-v pgdata:/var/lib/postgresql/data'], ['Bind mount', 'Dev source, host config (ro)', '-v ./app:/app/app, -v /etc/x:/x:ro'], ['tmpfs', 'Scratch, temp, secrets', '--tmpfs /tmp'], ['Ownership', 'UIDs must match', 'chown in image / --user'], ['Backup', 'DB tools or tar via helper', 'pg_dump, tar czf'], ['Inspect', 'Where is it?', 'docker volume inspect pgdata'], ['Careful', 'Deleting', 'docker volume rm / prune']],
      c: ['tip', 'Next: how containers find and talk to each other.'],
      o: { note: { t: 'State in volumes, code in images, config mounted ro, backups tested.' } }, f: [['pg', 'vol', 'good'], ['vol', 'bk', 'good']], m: ['kept', 'named volume', 'nightly', 'native'] },
  ],
  code: { title: 'BASH', src: `docker volume create pgdata
docker run -d --name db \\
  -v pgdata:/var/lib/postgresql/data \\
  -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=orders \\
  postgres:16.4
docker rm -f db                                   # data survives
docker run -d --name db -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=dev postgres:16.5
docker volume inspect pgdata

# Development bind mount with reload
docker run --rm -p 8000:8000 -v "$PWD/app":/app/app orders-api:dev \\
  uvicorn app.main:app --host 0.0.0.0 --reload

# Read-only config, read-only root, tmpfs
docker run -d --read-only --tmpfs /tmp:size=64m \\
  -v /etc/orders/config.yml:/app/config.yml:ro \\
  -v uploads:/app/uploads orders-api:1.5

# Backups
docker exec db pg_dump -U postgres -Fc orders > orders-$(date +%F).dump
docker run --rm -v uploads:/data:ro -v "$PWD":/backup alpine \\
  tar czf /backup/uploads-$(date +%F).tgz -C /data .
# Restore
docker run --rm -v uploads:/data -v "$PWD":/backup alpine \\
  sh -c "cd /data && tar xzf /backup/uploads-2026-11-28.tgz"` },
  quiz: [
    ['What happens to data in a container’s writable layer on docker rm?', ['Moved to a volume', 'Deleted with the container', 'Kept in the image'], 1, 'Use volumes for data.'],
    ['Best storage for a production Postgres container?', ['Container layer', 'Named volume', 'tmpfs'], 1, 'Managed, persistent, fast.'],
    ['A container as UID 10001 cannot write a bind mount owned by 1000. Good fix?', ['Run as root', 'chown the directory to 10001 or use a named volume', 'chmod 777'], 1, 'Match UIDs deliberately.'],
  ],
},

'container-networking': {
  min: 14,
  learn: ['Explain Docker’s default bridge and user-defined networks', 'Use container names as DNS names', 'Understand published ports vs internal ports', 'Isolate tiers with multiple networks', 'Know host and none network modes', 'Debug container networking with standard tools'],
  met: ['API → DB', 'Public ports', 'Name resolution', 'Isolation'],
  nodes: {
    user: { k: 'user', x: 90, y: 110, l: 'Users', sub: 'internet' },
    proxy: { x: 320, y: 110, l: 'proxy', i: 'shield', sub: ':80/:443 published', w: 180 },
    api: { x: 580, y: 110, l: 'api', i: 'server', sub: ':8000 internal', w: 160 },
    db: { k: 'db', x: 840, y: 110, l: 'db', i: 'grid', sub: ':5432 internal', w: 150, h: 70 },
    fe: { k: 'chips', x: 450, y: 300, w: 300, l: 'NETWORK frontend', c: ['proxy', 'api'] },
    be: { k: 'chips', x: 750, y: 300, w: 240, l: 'NETWORK backend', c: ['api', 'db'] },
    note: { k: 'text', x: 450, y: 440, w: 560, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'localhost?', h: 'The API container can’t reach “localhost:5432”',
      p: ['Postgres runs in one container with `-p 5432:5432`, the API in another. The API’s `DATABASE_URL` says `localhost:5432`, as it did on the laptop, and fails with “connection refused”. Someone replaces localhost with the host’s IP address, which works until the laptop changes networks, and now the database port is also exposed to the whole café Wi-Fi.', 'Each container has its own network namespace, so `localhost` inside the API container is the API container itself. Containers need a shared network and a way to find each other by name.'],
      c: ['key', 'Inside a container, localhost means that container. Other containers are other hosts.'],
      show: ['api', 'db', 'note'], o: { api: { s: 'bad', sub: 'DATABASE_URL=localhost:5432' }, note: { t: 'connection refused: localhost is the api container itself' } }, f: [['api', 'db', 'bad', 'localhost ✗']], m: ['!refused', '!5432 public', 'none', 'none'] },
    { tag: 'CONCEPT', n: 'Bridges', h: 'Bridge networks: a virtual switch per network',
      p: ['Docker creates a Linux bridge (a virtual switch) for each bridge network and connects each container to it with a virtual Ethernet pair; each container gets a private IP such as `172.18.0.3`. Containers on the same network can talk on any port directly. The host routes traffic out via NAT so containers can reach the internet.', 'The **default** bridge (`docker0`) that containers join when you specify nothing is legacy: no automatic DNS between containers. **User-defined** bridge networks (`docker network create app-net`) add an embedded DNS server, so containers can reach each other by name. Compose creates one for every project automatically.'],
      c: ['key', 'Always use a user-defined network. You get name-based DNS and isolation from unrelated containers.'],
      add: ['be'], o: { be: { l: 'NETWORK app-net', c: ['api 172.18.0.3', 'db 172.18.0.2'] }, note: { t: 'docker network create app-net → bridge + embedded DNS at 127.0.0.11' } }, f: [] },
    { tag: 'SOLUTION', n: 'DNS by name', h: 'Reach containers by name',
      p: ['Create the network and attach both containers: `docker network create app-net`, `docker run -d --name db --network app-net postgres:16`, `docker run -d --name api --network app-net -e DATABASE_URL=postgresql://orders:…@db:5432/orders orders-api:1.5`. The hostname `db` resolves to the database container’s current IP via Docker’s DNS.', 'IPs change when containers are recreated; names do not. Add `--network-alias postgres` for extra names. And notice the database no longer needs `-p` at all: containers on the network reach its port directly.'],
      c: ['tip', 'The service name in the URL (`@db:5432`) is the container name or Compose service name.'],
      o: { api: { s: 'good', sub: 'DATABASE_URL=…@db:5432' }, db: { s: 'good', sub: ':5432 internal only' }, note: { t: 'api → db:5432 via DNS (127.0.0.11) · no published port' } }, f: [['api', 'db', 'good', 'db:5432']], d: ['+ Containers find each other by name', '- Database port no longer published'], m: ['+connected', '+none', '+by name', 'one network'] },
    { tag: 'CONCEPT', n: 'Published vs internal', h: 'Published ports are for traffic from outside',
      p: ['Ports between containers on a network need no publishing. `-p` (Compose `ports:`) is only for traffic coming from **outside** Docker: your browser, the internet, the host. `EXPOSE`/`expose:` merely document internal ports.', 'In a well-designed stack only the entry point, usually a reverse proxy, publishes ports (80 and 443). Every other service is reachable only from inside its networks, which also sidesteps the “Docker bypasses ufw” problem from Module 04.'],
      c: ['key', 'Publish only the edge. Everything else talks over internal networks.'],
      add: ['user', 'proxy'], o: { note: { t: 'Published: proxy 80/443 · Internal: api 8000, db 5432' } }, f: [['user', 'proxy', 'acc2', ':443'], ['proxy', 'api', 'good', 'api:8000'], ['api', 'db', 'good', 'db:5432']], m: ['connected', '+80/443 only', 'by name', 'one network'] },
    { tag: 'SOLUTION', n: 'Tiers', h: 'Isolate tiers with multiple networks',
      p: ['On a single network, the proxy could also connect straight to the database. Split the stack: a `frontend` network with proxy and API, a `backend` network with API and database. The API joins both (`docker network connect backend api`); the proxy cannot even resolve `db`.', 'Mark a network `--internal` to give it no route to the outside world: containers on it cannot make outbound internet connections, which limits what a compromised database container could do.'],
      c: ['tip', 'A container on two networks acts as the only bridge between tiers, like a firewall rule you get for free.'],
      add: ['fe'], o: { be: { l: 'NETWORK backend (internal)', c: ['api', 'db'] }, fe: { c: ['proxy', 'api'] }, note: { t: 'proxy ✗→ db (not on backend) · db has no internet (--internal)' } }, f: [['user', 'proxy', 'acc2'], ['proxy', 'api', 'good'], ['api', 'db', 'good'], ['proxy', 'db', 'bad', 'cannot resolve']], d: ['+ Proxy cannot reach the database', '+ Backend network has no internet access'], m: ['connected', '80/443 only', 'by name', '+2 tiers'] },
    { tag: 'CONCEPT', n: 'Other modes', h: 'host, none and reaching the host',
      p: ['`--network host` skips network isolation entirely: the container shares the host’s interfaces and ports. It removes NAT overhead and port mapping, occasionally useful for high-throughput or network tools, but you lose isolation and port conflicts return. `--network none` gives only loopback, for jobs that must not talk to anything.', 'To reach a service running on the host from a container, use `host.docker.internal` (built in on Docker Desktop; on Linux add `--add-host=host.docker.internal:host-gateway`).'],
      c: ['warn', 'Host networking makes a container’s listening ports host ports. Use it rarely and deliberately.'],
      o: { note: { t: '--network host · --network none · --add-host=host.docker.internal:host-gateway' } } },
    { tag: 'SOLUTION', n: 'Debugging', h: 'Debugging container networks',
      p: ['`docker network ls` and `docker network inspect backend` show members and IPs. From inside: `docker exec api getent hosts db` tests DNS, `docker exec api nc -vz db 5432` tests the port. Minimal images lack these tools, so attach a toolbox to the same namespace: `docker run --rm -it --network container:api nicolaka/netshoot` gives you dig, curl, tcpdump and more, seeing exactly what the API sees.', 'The usual culprits: containers on different networks, the app binding to 127.0.0.1 inside its container, a typo in the service name, or using the published host port (5433) instead of the container port (5432) between containers.'],
      c: ['key', 'Between containers, use the service name and the container port, never the published host port.'],
      o: { note: { t: 'docker exec api getent hosts db → 172.19.0.2 db\ndocker run --rm -it --network container:api nicolaka/netshoot' } } },
    { tag: 'CASE', n: 'Multi-host', h: 'Case: beyond one host',
      p: ['Bridge networks are local to one machine. When services spread across hosts, you need an overlay network (Docker Swarm), a service mesh, or Kubernetes Services, which give stable names and load balancing across many nodes. The concepts carry over: names instead of IPs, only the edge exposed, segmentation between tiers.', 'The capstone on Kubernetes maps each of these ideas to its Kubernetes equivalent.'],
      c: ['tip', 'Design as if services might move between hosts: always connect by name, never by IP.'],
      o: { note: { t: 'one host: bridge networks · many hosts: overlay / Kubernetes Services' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: container networking',
      table: [['Concept', 'Rule'], ['localhost in a container', 'That container only'], ['User-defined bridge', 'DNS by container/service name'], ['Between containers', 'service:containerPort, no -p'], ['Published ports', 'Only for outside traffic; only the edge'], ['Tiers', 'frontend + backend networks; API joins both'], ['--internal', 'No outbound internet'], ['Host access', 'host.docker.internal (+host-gateway on Linux)'], ['Debug', 'network inspect, getent, nc, netshoot']],
      c: ['tip', 'Next: configuring the same image for every environment.'],
      show: ['user', 'proxy', 'api', 'db', 'fe', 'be', 'note'], o: { note: { t: 'Names not IPs, edge-only ports, tiers separated.' } }, f: [['user', 'proxy', 'acc2'], ['proxy', 'api', 'good'], ['api', 'db', 'good']], m: ['connected', '80/443 only', 'by name', '2 tiers'] },
  ],
  code: { title: 'BASH', src: `docker network create frontend
docker network create --internal backend

docker run -d --name db --network backend \\
  -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=orders \\
  -v pgdata:/var/lib/postgresql/data postgres:16.4

docker run -d --name api --network backend \\
  -e DATABASE_URL=postgresql://postgres:dev@db:5432/orders orders-api:1.5
docker network connect frontend api            # api is on both

docker run -d --name proxy --network frontend -p 80:80 \\
  -v "$PWD/nginx.conf":/etc/nginx/conf.d/default.conf:ro nginx:1.27

# Inspect and debug
docker network inspect backend -f '{{range .Containers}}{{.Name}} {{.IPv4Address}}{{"\\n"}}{{end}}'
docker exec api getent hosts db
docker run --rm -it --network container:api nicolaka/netshoot nc -vz db 5432
docker exec proxy getent hosts db || echo "proxy cannot see db (good)"

# nginx.conf
# server { listen 80; location / { proxy_pass http://api:8000; } }` },
  quiz: [
    ['From the API container, how do you reach Postgres in container “db” on a user-defined network?', ['localhost:5432', 'db:5432', 'The host’s public IP'], 1, 'Docker DNS resolves container names.'],
    ['Does the database need -p to be reachable from the API?', ['Yes, always', 'No, containers on the same network reach container ports directly', 'Only on Linux'], 1, 'Publishing is for outside traffic.'],
    ['What does docker network create --internal do?', ['Faster network', 'No route to the outside world for that network', 'Encrypts traffic'], 1, 'Containers cannot reach the internet through it.'],
  ],
},

'config-env': {
  min: 12,
  learn: ['Apply the 12-factor rule: config in the environment', 'Design config: required values, defaults and validation', 'Choose between env vars, env files and mounted config files', 'Handle secrets with files instead of plain env vars', 'Keep one image for every environment', 'Fail fast on missing or invalid configuration'],
  met: ['Images per env', 'Config errors in prod', 'Secrets exposure', 'Startup check'],
  nodes: {
    img: { k: 'db', x: 140, y: 230, l: 'orders-api:1.5', i: 'layers', sub: 'one image', w: 220, h: 80 },
    dev: { x: 500, y: 90, l: 'dev', i: 'code', sub: 'LOG_LEVEL=debug', w: 200 },
    stg: { x: 500, y: 230, l: 'staging', i: 'gear', sub: 'stg database', w: 200 },
    prod: { x: 500, y: 370, l: 'production', i: 'server', sub: 'prod database', w: 200 },
    cfg: { k: 'chips', x: 830, y: 150, w: 260, l: 'CONFIG SOURCES', c: ['env vars', 'env file', 'config file (ro)', 'secret files'] },
    note: { k: 'text', x: 830, y: 380, w: 280, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Three images', h: 'A different image for each environment',
      p: ['The team builds `orders-api:1.5-dev`, `:1.5-staging` and `:1.5-prod`, each with a different `config.py` baked in. A bug fix tested in staging is rebuilt for production, and the production build picks up a newer dependency; the thing you tested is not the thing you shipped. Production database credentials sit in an image anyone with registry access can pull.', 'Then an outage: someone built the prod image with `DEBUG=True` because it was set in their shell during the build.'],
      c: ['warn', 'Rebuilding per environment means production runs an untested artifact.'],
      show: ['img', 'dev', 'stg', 'prod', 'note'], o: { img: { l: '3 images', s: 'bad', sub: '-dev / -staging / -prod' }, note: { t: 'config baked in at build → untested prod artifact + secrets in registry' } }, f: [['img', 'dev', 'bad'], ['img', 'stg', 'bad'], ['img', 'prod', 'bad']], m: ['!3', '!2 / month', '!in registry', 'none'] },
    { tag: 'CONCEPT', n: '12-factor', h: 'Config lives in the environment',
      p: ['The 12-factor app methodology separates **build** (code + dependencies, the image) from **config** (everything that varies between deploys: database URLs, credentials, feature flags, log levels, external endpoints). The same image is promoted from dev to staging to production; only the config injected at run time changes.', 'A good test: could you open-source the repository right now without leaking any credentials? If yes, config is properly separated.'],
      c: ['key', 'Build once. Configure per environment at run time.'],
      add: ['cfg'], o: { img: { l: 'orders-api:1.5', s: 'good', sub: 'one image' }, note: { t: 'image = code + deps · config = injected per environment' } }, f: [['img', 'dev', 'good', 'same image'], ['img', 'stg', 'good', 'same image'], ['img', 'prod', 'good', 'same image'], ['cfg', 'prod', 'acc2', 'config']], d: ['+ One tested artifact for all environments'], m: ['+1', '2 / month', 'in registry', 'none'] },
    { tag: 'SOLUTION', n: 'Env vars', h: 'Environment variables and env files',
      p: ['Read config from environment variables with clear names and documented defaults: `DATABASE_URL`, `LOG_LEVEL=info`, `PAYMENT_API_BASE`. In Docker: `-e` or `--env-file prod.env`; in Compose: `environment:` and `env_file:`. Commit an `example.env` listing every variable with safe sample values, never the real files.', 'Environment variables are strings. Parse and validate them in one place in the app, converting to proper types (`int`, `bool`, URLs) and rejecting garbage like `LOG_LEVEL=verbose`.'],
      c: ['tip', 'Libraries such as pydantic-settings, envalid (Node) or envconfig (Go) turn env vars into typed, validated settings.'],
      o: { prod: { sub: '--env-file prod.env' }, note: { t: 'example.env in git · real *.env in the secret store / server only' } } },
    { tag: 'SOLUTION', n: 'Fail fast', h: 'Validate at startup and fail fast',
      p: ['The app should refuse to start with invalid config rather than fail on the first request at 3 a.m. On startup: check required variables exist, types parse, URLs are well formed; log the **non-secret** effective settings; exit non-zero with a clear message otherwise.', 'Combined with a restart policy and monitoring, a bad config now shows up as a container that never becomes healthy during the deploy, which stops the rollout before any user sees an error.'],
      c: ['key', 'Missing config should crash at boot with a clear message, not at runtime with a stack trace.'],
      o: { note: { t: 'ConfigError: PAYMENT_API_KEY is required (set it in the environment)\nexit 78' } }, d: ['+ Invalid config stops the deploy, not the customers'], m: ['1', '+0', 'in registry', '+at startup'] },
    { tag: 'CONCEPT', n: 'Files', h: 'When a config file is better',
      p: ['Large or structured config (routing tables, nginx configs, feature flag sets) is awkward as env vars. Mount it read-only: `-v ./config/prod.yml:/app/config.yml:ro`, or with Compose `configs:`. The image ships sensible defaults; the mounted file overrides them.', 'Precedence should be clear and documented, for example: built-in defaults < config file < environment variables < command-line flags.'],
      c: ['tip', 'Print a startup line such as `config: file=/app/config.yml env_overrides=3` to make precedence visible.'],
      o: { cfg: { c: ['defaults (image)', 'config.yml (ro mount)', 'env vars', 'CLI flags'] } } },
    { tag: 'PROBLEM', n: 'Env secrets', h: 'Why environment variables are a weak home for secrets',
      p: ['Environment variables are easy to leak: `docker inspect` shows them to anyone with Docker access, child processes inherit them, crash reporters and debug pages often dump the whole environment, and `/proc/<pid>/environ` exposes them to anyone who can read it.', 'They are still widely used and acceptable with care, but files are safer for high-value secrets.'],
      c: ['warn', 'Never print the environment in logs or error pages. Assume env vars will be seen.'],
      o: { note: { t: 'docker inspect api → "Env": ["DATABASE_URL=postgresql://orders:S3cret@db…"]' } }, m: ['1', '0', '!docker inspect', 'at startup'] },
    { tag: 'SOLUTION', n: 'Secret files', h: 'Secrets as mounted files',
      p: ['Mount secrets as files in memory (`/run/secrets/db_password`) with Compose/Swarm secrets, Kubernetes Secrets or a secret manager’s agent. Many official images support a `_FILE` convention: `POSTGRES_PASSWORD_FILE=/run/secrets/db_password` reads the value from the file. Do the same in your own app: if `DATABASE_PASSWORD_FILE` is set, read it.', 'Files are not shown by `docker inspect`, are not inherited by child processes and can be rotated by replacing the file. Keep permissions tight (readable only by the app user).'],
      c: ['key', 'Credentials as read-only files; non-secret config as env vars.'],
      o: { prod: { s: 'good', sub: 'secrets: /run/secrets/*' }, cfg: { c: ['env vars (non-secret)', 'config.yml (ro)', 'secret files /run/secrets'] }, note: { t: 'POSTGRES_PASSWORD_FILE=/run/secrets/db_password' } }, f: [['img', 'prod', 'good'], ['cfg', 'prod', 'good', 'mounted secrets']], d: ['+ Secrets no longer visible in docker inspect'], m: ['1', '0', '+files only', 'at startup'] },
    { tag: 'CASE', n: 'Frontends', h: 'Case: config for frontend containers',
      p: ['Single-page apps compile env vars in at **build** time (`VITE_API_URL`), which would force one image per environment again. Common fix: serve a small `config.js` or `/config.json` generated at container start from environment variables, which the app fetches on load; or use relative URLs behind the same proxy so no config is needed.', 'Remember that anything sent to the browser is public. Frontend config never contains secrets.'],
      c: ['tip', 'Relative API paths (`/api/...`) behind one reverse proxy remove most frontend config.'],
      o: { note: { t: 'entrypoint: envsubst < config.template.js > /usr/share/nginx/html/config.js' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: configuration',
      table: [['Principle', 'Practice'], ['One image', 'Promote the same tag through all envs'], ['Config at run time', '-e, --env-file, Compose environment'], ['Document', 'example.env committed, real files not'], ['Validate', 'Typed settings, fail fast at startup'], ['Structured config', 'Read-only mounted file'], ['Secrets', '/run/secrets files, *_FILE convention'], ['Frontend', 'Runtime config.js or relative URLs'], ['Never', 'Print env, bake secrets, rebuild per env']],
      c: ['tip', 'Next: telling Docker when the app is truly ready, with health checks.'],
      o: { note: { t: 'Same image everywhere; env for config, files for secrets.' } }, m: ['1', '0', 'files only', 'at startup'] },
  ],
  code: { title: 'PYTHON + BASH', src: `# app/settings.py  (pydantic-settings)
from pathlib import Path
from pydantic import PostgresDsn, field_validator
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: PostgresDsn
    log_level: str = "info"
    payment_api_base: str = "https://payments.partner.com"
    payment_api_key_file: Path | None = None

    @field_validator("log_level")
    @classmethod
    def check_level(cls, v):
        if v not in {"debug", "info", "warning", "error"}:
            raise ValueError("LOG_LEVEL must be debug|info|warning|error")
        return v

    @property
    def payment_api_key(self) -> str:
        return self.payment_api_key_file.read_text().strip()

settings = Settings()          # raises at startup if invalid -> container exits

# example.env (committed)
# DATABASE_URL=postgresql://orders:change-me@db:5432/orders
# LOG_LEVEL=info
# PAYMENT_API_KEY_FILE=/run/secrets/payment_api_key

# run the same image with different config
docker run -d --env-file staging.env \\
  -v "$PWD/secrets/payment_api_key":/run/secrets/payment_api_key:ro \\
  ghcr.io/acme/orders-api:1.5` },
  quiz: [
    ['Why not build a separate image per environment?', ['Registries forbid it', 'Production would run an artifact that was never tested', 'Images cannot hold config'], 1, 'Build once, configure per env.'],
    ['What should happen if a required variable is missing?', ['Use an empty string', 'Fail at startup with a clear error', 'Log a warning and continue'], 1, 'Fail fast stops a bad deploy.'],
    ['Why are mounted files better than env vars for secrets?', ['Faster', 'Not shown by docker inspect or inherited by child processes', 'Encrypted automatically'], 1, 'Env vars leak easily.'],
  ],
},

'healthchecks': {
  min: 12,
  learn: ['Distinguish running, healthy and ready', 'Write a HEALTHCHECK instruction with interval, timeout, retries and start period', 'Design a good /health endpoint (liveness vs readiness)', 'Use health status in Compose and deploy scripts', 'Avoid health checks that cause outages', 'Health-check images without curl'],
  met: ['Status shown', 'Bad deploys caught', 'False restarts', 'Detection time'],
  nodes: {
    dk: { x: 130, y: 230, l: 'Docker', i: 'gear', sub: 'runs check every 10 s', w: 180 },
    api: { x: 440, y: 230, l: 'api container', i: 'server', sub: 'state: running', w: 210 },
    hz: { x: 440, y: 80, l: '/health', i: 'check', sub: 'live + ready', w: 170 },
    db: { k: 'db', x: 760, y: 230, l: 'db', i: 'grid', w: 150, h: 70 },
    proxy: { x: 760, y: 80, l: 'proxy / deploy', i: 'route', sub: 'waits for healthy', w: 200 },
    note: { k: 'text', x: 600, y: 420, w: 460, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Running ≠ working', h: '“Up 2 hours” while every request fails',
      p: ['`docker ps` shows the API as `Up 2 hours`. Users see 502 errors. The process is alive, but its database connection pool is exhausted and every request waits 30 seconds then fails. Docker only knows whether the main process exists; it has no idea whether the app works.', 'On deploys it is worse: the new container is “running” within a second, the deploy script switches traffic to it immediately, and the app is still loading for another 15 seconds.'],
      c: ['key', 'Running means the process exists. Healthy means it can do its job. Docker needs to be told the difference.'],
      show: ['dk', 'api', 'db', 'note'], o: { api: { s: 'bad', sub: 'Up 2 hours · all requests fail' }, note: { t: 'STATUS: Up 2 hours  (no health information)' } }, f: [['api', 'db', 'bad', 'pool exhausted']], m: ['!running', '!0', '—', '!never'] },
    { tag: 'CONCEPT', n: 'HEALTHCHECK', h: 'HEALTHCHECK: a command Docker runs for you',
      p: ['`HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 CMD ["python", "-c", "…"]` makes Docker run the command inside the container every 10 seconds. Exit code 0 = healthy, 1 = unhealthy. After 3 consecutive failures the state becomes **unhealthy**; during the 20 s start period failures do not count, so slow boots are not penalised.', '`docker ps` then shows `Up 2 hours (healthy)` or `(unhealthy)`, and `docker inspect -f "{{json .State.Health}}" api` shows the last results with their output. You can also set or override it at run time (`--health-cmd`, `--health-interval`) or in Compose (`healthcheck:`).'],
      c: ['tip', 'start-period should be a bit longer than your slowest normal startup.'],
      add: ['hz'], o: { api: { sub: 'starting → healthy' }, note: { t: 'interval 10s · timeout 3s · retries 3 · start-period 20s' } }, f: [['dk', 'hz', 'acc2', 'every 10 s'], ['hz', 'api', 'acc2']] },
    { tag: 'SOLUTION', n: 'Endpoint', h: 'A health endpoint that tells the truth',
      p: ['Give the app a `/health` endpoint that checks what it actually needs to serve requests: a quick `SELECT 1` on the database with a short timeout, maybe a cache ping, and returns 200 or 503 with a small JSON body (`{"status":"ok","version":"1.5.0","db":"ok"}`). Keep it fast (well under the timeout) and free of side effects.', 'Including the version helps deploy scripts verify that the new release is the one answering.'],
      c: ['key', 'The health endpoint should fail exactly when real requests would fail.'],
      o: { hz: { s: 'bad', sub: '503 db: timeout' }, api: { s: 'bad', sub: 'unhealthy' }, note: { t: 'GET /health → 503 {"status":"fail","db":"timeout"} → (unhealthy)' } }, f: [['dk', 'hz', 'acc2'], ['hz', 'db', 'bad', 'SELECT 1 timeout']], d: ['+ Broken state is now visible as (unhealthy)'], m: ['+unhealthy', '0', '—', '+30 s'] },
    { tag: 'CONCEPT', n: 'Live vs ready', h: 'Liveness vs readiness',
      p: ['Two different questions. **Liveness**: is the process stuck beyond repair, so restarting would help? **Readiness**: can it serve traffic right now? A temporarily unavailable database makes the app *not ready*, but restarting the API will not fix the database, and restarting all API containers at once makes recovery slower.', 'Docker has one health status; Kubernetes has separate liveness, readiness and startup probes. A practical split: `/health/live` returns 200 if the event loop responds; `/health/ready` also checks dependencies. Use readiness for routing and deploy gates, liveness for restarts.'],
      c: ['warn', 'If the health check includes the database and a restart triggers on failure, a database blip restarts every app container at once.'],
      o: { hz: { sub: '/health/live · /health/ready' }, note: { t: 'live: restart if failing · ready: stop sending traffic if failing' } } },
    { tag: 'SOLUTION', n: 'Use it', h: 'Use health status for deploys and dependencies',
      p: ['Deploy scripts wait for health before switching traffic: poll `docker inspect -f "{{.State.Health.Status}}" api-new` until `healthy`, then update the proxy and stop the old container; give up and roll back after a timeout. Compose uses it for startup order: `depends_on: db: condition: service_healthy` (next module).', 'Note: plain Docker does **not** restart unhealthy containers by itself; restart policies act on exits. Orchestrators (Swarm, Kubernetes) or a small autoheal helper act on health status.'],
      c: ['key', 'Health gates the rollout. A new container that never becomes healthy never receives traffic.'],
      add: ['proxy'], o: { api: { s: 'good', sub: 'healthy' }, hz: { s: 'good', sub: '200 ok · v1.5.0' }, proxy: { s: 'good', sub: 'switched after healthy' } }, f: [['dk', 'hz', 'good'], ['hz', 'db', 'good', 'SELECT 1'], ['proxy', 'api', 'good', 'traffic after healthy']], d: ['+ Deploys wait for the new container to be healthy', '+ Bad releases never get traffic'], m: ['healthy', '+3 / month', '—', '30 s'] },
    { tag: 'PROBLEM', n: 'Bad checks', h: 'Health checks that cause outages',
      p: ['A health check that is too aggressive (timeout 1 s, retries 1) flaps during a garbage-collection pause and causes restarts; restarts cause load on the remaining containers, which then also fail their checks: a cascading failure. A check that is too expensive (running a full report query) adds load every 10 seconds per container.', 'And a check that is too shallow (returns 200 always) is worse than none, because it gives false confidence.'],
      c: ['tip', 'Generous timeouts and retries for restarts; precise readiness checks for routing. Measure check duration.'],
      o: { note: { t: 'timeout=1s retries=1 → GC pause → restart storm → outage' } }, m: ['healthy', '3 / month', '!12 / day (flapping)', '30 s'] },
    { tag: 'SOLUTION', n: 'No curl', h: 'Health checks without curl',
      p: ['Slim and distroless images often lack curl. Do not add it just for the check: use the runtime you already have, e.g. `CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen(\'http://127.0.0.1:8000/health/live\', timeout=2).status == 200 else 1)"]`, a `node` one-liner, or a tiny static health binary built in a multi-stage step for Go images.', 'Point the check at `127.0.0.1` inside the container; it runs in the container’s own namespace.'],
      c: ['tip', 'Some apps ship a `healthcheck` subcommand (`myapp healthcheck`) so the binary checks itself.'],
      o: { note: { t: 'HEALTHCHECK CMD ["python","-c","…urlopen(\'http://127.0.0.1:8000/health/live\')…"]' } }, m: ['healthy', '3 / month', '+0', '30 s'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: health checks',
      table: [['Item', 'Recommendation'], ['Running vs healthy', 'Process exists vs can serve'], ['HEALTHCHECK', 'interval 10s, timeout 3s, retries 3, start-period ≥ boot'], ['Endpoint', 'Fast, real checks, 200/503, version in body'], ['Liveness', 'Restart only if the process is stuck'], ['Readiness', 'Gate traffic and deploys on dependencies'], ['Plain Docker', 'Shows health; does not restart on unhealthy'], ['Tools', 'Use the app runtime, not curl'], ['Avoid', 'Aggressive, expensive or always-200 checks']],
      c: ['tip', 'Module 07 complete. Next: describing the whole stack in one Compose file.'],
      o: { note: { t: 'Tell Docker what “working” means; let deploys wait for it.' } }, f: [['dk', 'hz', 'good'], ['hz', 'db', 'good'], ['proxy', 'api', 'good']], m: ['healthy', '3 / month', '0', '30 s'] },
  ],
  code: { title: 'DOCKERFILE + PYTHON + BASH', src: `# Dockerfile (runtime stage)
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \\
  CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health/ready', timeout=2).status == 200 else 1)"]

# app/health.py (FastAPI)
@app.get("/health/live")
def live():
    return {"status": "ok"}

@app.get("/health/ready")
def ready(response: Response):
    try:
        with engine.connect() as c:
            c.execute(text("SELECT 1")).scalar()
        return {"status": "ok", "version": settings.version, "db": "ok"}
    except Exception:
        response.status_code = 503
        return {"status": "fail", "db": "unavailable"}

# Deploy gate
docker run -d --name api-new ghcr.io/acme/orders-api:1.5
for i in $(seq 1 30); do
  s=$(docker inspect -f '{{.State.Health.Status}}' api-new)
  [ "$s" = healthy ] && break
  [ "$s" = unhealthy ] && { docker logs --tail 50 api-new; exit 1; }
  sleep 2
done
docker inspect -f '{{json .State.Health}}' api-new | jq .` },
  quiz: [
    ['What does --start-period do?', ['Delays container start', 'Ignores failing checks during startup', 'Sets the check interval'], 1, 'Slow boots are not counted as failures.'],
    ['Does plain Docker restart unhealthy containers?', ['Yes, always', 'No, restart policies react to exits; orchestrators act on health', 'Only with --rm'], 1, 'Health is reported, not acted on.'],
    ['The database is down. What should a liveness check do?', ['Fail, to restart the API', 'Stay healthy; readiness fails instead', 'Delete the container'], 1, 'Restarting the API will not fix the DB.'],
  ],
},
};
