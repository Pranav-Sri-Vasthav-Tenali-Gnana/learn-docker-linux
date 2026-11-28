// Module 09 · Production Containers (detailed)
export default {
'container-security': {
  min: 15,
  learn: ['Think about container security as layers', 'Run as non-root with a read-only filesystem', 'Drop Linux capabilities and block privilege escalation', 'Avoid the dangerous flags: --privileged, docker.sock, host mounts', 'Scan images for vulnerabilities and fix them', 'Use rootless mode and user namespaces where possible'],
  met: ['Runs as', 'Capabilities', 'Critical CVEs', 'Escape paths'],
  nodes: {
    atk: { k: 'user', x: 90, y: 230, l: 'Attacker', sub: 'RCE bug in api' },
    ctr: { x: 360, y: 230, l: 'api container', i: 'server', sub: 'root · all default caps', w: 220 },
    fs: { x: 360, y: 80, l: 'Filesystem', i: 'folder', sub: 'writable', w: 180 },
    sock: { x: 360, y: 400, l: '/var/run/docker.sock', i: 'bolt', sub: 'mounted', w: 230 },
    host: { x: 720, y: 230, l: 'Host', i: 'shield', sub: 'kernel · other containers', w: 210 },
    scan: { x: 720, y: 80, l: 'Image scan', i: 'search', sub: 'trivy / grype', w: 190 },
    note: { k: 'text', x: 720, y: 410, w: 300, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Default container', h: 'An RCE bug in a container with default settings',
      p: ['A vulnerable image-processing library in the API allows remote code execution. The attacker gets a shell inside the container. Defaults matter now: the process runs as **root**, the filesystem is writable so they can download tools, the container has Docker’s default capability set, and a monitoring sidecar setup copied from a blog mounted `/var/run/docker.sock` into it.', 'With the socket, the attacker asks the Docker daemon to start a new container that mounts the host’s `/` and has full privileges. They now own the host and every other container on it. Each default was a small convenience; together they were a path from one bug to the whole server.'],
      c: ['warn', 'Container isolation is real but not absolute. Defaults trade safety for convenience.'],
      show: ['atk', 'ctr', 'fs', 'sock', 'host', 'note'], o: { ctr: { s: 'bad' }, sock: { s: 'bad' }, host: { s: 'bad', sub: 'compromised' }, note: { t: 'RCE → root in container → docker.sock → new privileged container → host' } }, f: [['atk', 'ctr', 'bad', 'exploit'], ['ctr', 'fs', 'bad', 'download tools'], ['ctr', 'sock', 'bad', 'docker API'], ['sock', 'host', 'bad', 'mount /']], m: ['!root', '!14 default', '!23', '!3'] },
    { tag: 'CONCEPT', n: 'Layers', h: 'Security in layers',
      p: ['No single setting makes a container safe. Think in layers that each limit what a successful attacker can do: a **minimal image** (fewer vulnerable packages, no tools), a **non-root user**, a **read-only root filesystem**, **dropped capabilities** and **no-new-privileges**, **resource limits**, **network segmentation**, and **no access** to the Docker socket or sensitive host paths.', 'Then add process: scan images, rebuild regularly, and keep the host kernel and Docker engine patched, because every container shares that kernel.'],
      c: ['key', 'Assume the app will be exploited one day. Decide in advance how little the attacker gets.'],
      o: { note: { t: 'minimal image · non-root · read-only · cap_drop · no-new-privileges · limits · segmentation · patching' } }, f: [] },
    { tag: 'SOLUTION', n: 'Non-root', h: 'Non-root user and read-only root filesystem',
      p: ['In the image: `USER 10001`. At run time you can enforce it: `--user 10001:10001` (Compose `user:`). Then `--read-only` with `--tmpfs /tmp` and a volume for real data: the attacker cannot write binaries into `/usr/local/bin` or modify the app code.', 'Root inside a container is not quite host root (capabilities and namespaces restrict it), but it is far closer: many escapes require root in the container. Non-root removes whole classes of attacks for almost no effort.'],
      c: ['tip', 'Fixed numeric UIDs (10001) work even in images without /etc/passwd entries, like distroless.'],
      o: { ctr: { s: 'acc2', sub: 'uid 10001 · read-only rootfs' }, fs: { s: 'good', sub: 'read-only (+ tmpfs /tmp)' } }, f: [['atk', 'ctr', 'bad', 'exploit'], ['ctr', 'fs', 'good', 'write denied']], d: ['+ Process runs as UID 10001', '+ Root filesystem read-only'], m: ['+10001', '14 default', '23', '2'] },
    { tag: 'SOLUTION', n: 'Capabilities', h: 'Drop capabilities, block privilege escalation',
      p: ['Linux splits root’s powers into **capabilities**: `CAP_NET_BIND_SERVICE` (ports below 1024), `CAP_CHOWN`, `CAP_NET_RAW` (raw sockets, used for spoofing), `CAP_SYS_ADMIN` (nearly everything). Docker grants about 14 by default. Most web apps need none: `--cap-drop ALL`, adding back only what is required (`--cap-add NET_BIND_SERVICE` if binding port 80 as non-root).', '`--security-opt no-new-privileges` prevents gaining privileges through setuid binaries such as `su` or `sudo` inside the container. Docker’s default **seccomp** profile already blocks dozens of dangerous syscalls; keep it on (never `seccomp=unconfined` in production) and keep AppArmor/SELinux enabled on the host.'],
      c: ['key', 'cap_drop: ALL + no-new-privileges for nearly every service.'],
      o: { ctr: { sub: 'uid 10001 · ro · cap_drop ALL · no-new-privs' } }, d: ['+ All capabilities dropped', '+ setuid escalation blocked'], m: ['10001', '+0', '23', '2'] },
    { tag: 'PROBLEM', n: 'Dangerous flags', h: 'The flags that undo isolation',
      p: ['`--privileged` gives the container all capabilities, all devices and disables most protections: effectively root on the host. Mounting `/var/run/docker.sock` lets the container control the Docker daemon, which is root. `-v /:/host`, `--pid host`, `--network host`, `--cap-add SYS_ADMIN` and `--device` each remove a layer.', 'Legitimate tools sometimes need one of these (a CI runner building images, a node monitoring agent). Give those tools their own host or VM, use a socket proxy that exposes only read-only API calls, or rootless builders, and never grant them to application containers.'],
      c: ['warn', 'Mounting docker.sock into a container is equivalent to giving it root on the host.'],
      o: { sock: { s: 'bad', sub: 'still mounted!' }, note: { t: '--privileged · docker.sock · -v /:/host · --pid host · SYS_ADMIN' } }, f: [['ctr', 'sock', 'bad', 'docker API'], ['sock', 'host', 'bad']] },
    { tag: 'SOLUTION', n: 'Remove socket', h: 'Remove the socket, segment the network',
      p: ['The monitoring sidecar only needed to list containers. Replace the raw socket with a socket proxy (e.g. one that allows only `GET /containers`) on an internal network, or use the monitoring tool’s agent on the host instead. The API container itself gets no socket at all.', 'Segmentation from Module 07 limits lateral movement: the API sits on frontend and backend networks, the database only on backend, an `--internal` backend network has no route to the internet, so a compromised database cannot download payloads.'],
      c: ['tip', 'Audit for socket mounts: `docker ps -q | xargs docker inspect -f "{{.Name}} {{range .Mounts}}{{.Source}} {{end}}" | grep docker.sock`.'],
      o: { sock: { s: 'good', l: 'socket proxy', sub: 'GET /containers only' }, host: { s: 'good', sub: 'kernel · other containers' } }, f: [['atk', 'ctr', 'bad', 'exploit'], ['ctr', 'host', 'good', 'contained']], d: ['- docker.sock removed from application containers', '+ Lateral movement limited by networks'], m: ['10001', '0', '23', '+0'] },
    { tag: 'SOLUTION', n: 'Scanning', h: 'Scan images and fix what matters',
      p: ['Scanners such as Trivy, Grype or Docker Scout compare the packages in an image against vulnerability databases: `trivy image --severity HIGH,CRITICAL ghcr.io/acme/orders-api:1.5`. The original 1.1 GB image reported 23 critical issues; the slim multi-stage image reports 2, both fixed by rebuilding on the latest base.', 'Fix the right way: update the base image and dependencies and rebuild, rather than patching running containers. Fail CI on fixable criticals (`--ignore-unfixed --exit-code 1`), record accepted risks with a reason and expiry, and re-scan deployed images daily because new CVEs appear for old packages.'],
      c: ['key', 'Small images + regular rebuilds + CI gates keep the CVE count low without heroics.'],
      add: ['scan'], o: { scan: { s: 'good', sub: '0 critical (fixable)' } }, f: [['scan', 'ctr', 'good', 'gate in CI']], m: ['10001', '0', '+0', '0'] },
    { tag: 'CASE', n: 'Rootless', h: 'Case: rootless Docker and user namespaces',
      p: ['**Rootless mode** runs the Docker daemon and containers as an ordinary user. A container escape lands the attacker as that unprivileged user, not root. Podman is rootless by default. Alternatively, enable **user-namespace remapping** (`userns-remap` in daemon.json) so container UID 0 maps to a high unprivileged host UID.', 'Both have trade-offs (some networking and storage features differ, binding low ports needs extra setup), but for many servers they are a strong extra layer.'],
      c: ['tip', 'Try rootless on a new server first; existing volumes may need ownership changes.'],
      o: { note: { t: 'dockerd-rootless-setuptool.sh install · or daemon.json: { "userns-remap": "default" }' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: container security',
      table: [['Layer', 'Setting'], ['Image', 'Minimal base, multi-stage, scanned, rebuilt'], ['User', 'USER 10001 / user: 10001'], ['Filesystem', 'read_only: true + tmpfs + volumes'], ['Capabilities', 'cap_drop: [ALL], add only what is needed'], ['Escalation', 'security_opt: no-new-privileges:true'], ['Never in apps', '--privileged, docker.sock, host mounts'], ['Network', 'Segmented, internal backends'], ['Host', 'Patched kernel/engine, rootless or userns-remap']],
      c: ['tip', 'Next: getting images to servers with good tagging, registries and digests.'],
      show: ['atk', 'ctr', 'fs', 'sock', 'host', 'scan', 'note'], o: { note: { t: 'RCE now gets: uid 10001, no caps, read-only fs, no socket, one network.' } }, f: [['atk', 'ctr', 'bad'], ['ctr', 'fs', 'good'], ['ctr', 'host', 'good']], m: ['10001', '0', '0', '0'] },
  ],
  code: { title: 'COMPOSE.YAML + BASH', src: `services:
  api:
    image: ghcr.io/acme/orders-api:1.5.0
    user: "10001:10001"
    read_only: true
    tmpfs:
      - /tmp:size=64m
    cap_drop: [ALL]
    security_opt:
      - no-new-privileges:true
    deploy:
      resources:
        limits: { memory: 512M, cpus: "1.0", pids: 200 }
    networks: [frontend, backend]
    volumes:
      - uploads:/app/uploads

  proxy:
    image: nginx:1.27-alpine
    cap_drop: [ALL]
    cap_add: [NET_BIND_SERVICE, CHOWN, SETUID, SETGID]
    ports: ["80:80", "443:443"]
    networks: [frontend]

networks:
  frontend:
  backend:
    internal: true
volumes:
  uploads:

# Scan in CI: fail on fixable HIGH/CRITICAL
# trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 ghcr.io/acme/orders-api:1.5.0

# Audit running containers
# docker ps -q | xargs docker inspect -f '{{.Name}} priv={{.HostConfig.Privileged}} user={{.Config.User}} ro={{.HostConfig.ReadonlyRootfs}}'` },
  quiz: [
    ['Mounting /var/run/docker.sock into a container gives it…', ['Read-only logs', 'Control of the Docker daemon, effectively host root', 'Nothing special'], 1, 'Never mount it into app containers.'],
    ['What does cap_drop: [ALL] do?', ['Removes all files', 'Removes all Linux capabilities from the container’s root', 'Stops networking'], 1, 'Add back only what is needed.'],
    ['Best way to fix a critical CVE in a base image package?', ['apt upgrade inside the running container', 'Rebuild on an updated base image and redeploy', 'Ignore it'], 1, 'Containers are replaced, not patched.'],
  ],
},

'registries': {
  min: 13,
  learn: ['Push and pull images to a registry with authentication', 'Choose a tagging strategy: git SHA, semver, environment', 'Deploy by digest for immutability', 'Build multi-architecture images', 'Sign and verify images', 'Set retention policies and handle rate limits'],
  met: ['Know what runs', 'Rollback time', 'Tag collisions', 'Registry storage'],
  nodes: {
    ci: { x: 130, y: 230, l: 'CI build', i: 'gear', sub: 'commit 9f2c1e7', w: 180 },
    reg: { k: 'db', x: 470, y: 230, l: 'Registry', i: 'globe', sub: 'ghcr.io/acme/orders-api', w: 260, h: 80 },
    tags: { k: 'chips', x: 470, y: 400, w: 320, l: 'TAGS → ONE DIGEST', c: ['sha-9f2c1e7', '1.5.0', '1.5', 'main'] },
    stg: { x: 820, y: 120, l: 'staging', i: 'gear', sub: 'pulls by digest', w: 180 },
    prod: { x: 820, y: 330, l: 'production', i: 'server', sub: 'pulls by digest', w: 180 },
    note: { k: 'text', x: 470, y: 80, w: 380, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Which latest?', h: '“Which version is running in production?”',
      p: ['Every CI run pushes `orders-api:latest`. Production pulled it at 09:00; staging at 11:00, after two more merges. A bug appears in production that nobody can reproduce in staging, because they are running different code under the same tag. Rolling back is impossible: the previous `latest` was overwritten, and nobody recorded its digest.', 'Tags are the names you deploy by. Choosing them well answers “what is running?”, “what changed?” and “how do I go back?” instantly.'],
      c: ['warn', 'A mutable tag like latest cannot tell you what is running or give you a rollback target.'],
      show: ['ci', 'reg', 'stg', 'prod', 'note'], o: { reg: { s: 'bad', sub: 'orders-api:latest (overwritten 14×/day)' }, stg: { sub: 'latest (11:00)' }, prod: { sub: 'latest (09:00)' }, note: { t: 'Same tag, different code, no rollback target.' } }, f: [['ci', 'reg', 'bad', 'push :latest'], ['reg', 'stg', 'acc2'], ['reg', 'prod', 'acc2']], m: ['!unknown', '!impossible', '!every build', 'small'] },
    { tag: 'CONCEPT', n: 'Registries', h: 'Registries: push, pull and auth',
      p: ['A registry stores image manifests and layers under repository names. Options: Docker Hub, GitHub Container Registry (`ghcr.io`), GitLab, cloud registries (ECR, Artifact Registry, ACR), or self-hosted (Harbor, the open-source `registry` image). Authenticate with `docker login ghcr.io` using a token, not your password; in CI prefer short-lived credentials such as OIDC federation to the cloud registry.', 'Push with `docker push ghcr.io/acme/orders-api:1.5.0`; only missing layers are uploaded. Keep production images private and give servers read-only pull credentials.'],
      c: ['tip', 'Docker Hub limits anonymous and free pulls. Mirror base images into your own registry or authenticate CI to avoid rate-limit failures.'],
      o: { reg: { s: '', sub: 'ghcr.io/acme/orders-api (private)' }, note: { t: 'docker login ghcr.io -u ci --password-stdin < token' } } },
    { tag: 'SOLUTION', n: 'SHA tags', h: 'Tag every build uniquely with the git SHA',
      p: ['CI tags each build with the commit it was built from: `ghcr.io/acme/orders-api:sha-9f2c1e7`. This tag is **never** reused, so it identifies exactly one build forever. It links a running container straight back to a commit, a pull request and a CI log.', 'Add human-friendly tags on top: on release tags push `1.5.0`, `1.5` and `1` (semver aliases), and on main a moving `main` tag for staging. All of these point at the same digest; moving aliases are fine for humans, but deployments use the unique tag or the digest.'],
      c: ['key', 'Unique, immutable tag per build (git SHA); moving aliases only for convenience.'],
      o: { reg: { s: 'good' }, tags: { c: ['sha-9f2c1e7', '1.5.0', '1.5', 'main'] } }, f: [['ci', 'reg', 'good', 'push sha-9f2c1e7 + 1.5.0'], ['reg', 'tags', 'acc2', 'same digest']], d: ['+ Every build has a permanent, unique tag'], m: ['+commit 9f2c1e7', 'minutes', '+never', 'small'] },
    { tag: 'SOLUTION', n: 'Digests', h: 'Deploy by digest',
      p: ['Even version tags can be overwritten by mistake (or by an attacker with push access). A digest cannot: `ghcr.io/acme/orders-api@sha256:4b7e…` is the hash of the manifest. CI captures it from the push output (`docker buildx build --push --metadata-file meta.json`) and writes it into the deploy config.', 'Staging and production then run the **same digest**, so “tested in staging” is literally true. `docker inspect -f "{{index .RepoDigests 0}}" api` confirms it on any server.'],
      c: ['key', 'Promote digests, not tags, between environments.'],
      o: { stg: { s: 'good', sub: '@sha256:4b7e… (1.5.0)' }, prod: { s: 'good', sub: '@sha256:4b7e… (1.5.0)' }, note: { t: 'staging and production: identical digest sha256:4b7e…' } }, f: [['reg', 'stg', 'good', 'by digest'], ['reg', 'prod', 'good', 'same digest']], m: ['commit 9f2c1e7', 'minutes', 'never', 'small'] },
    { tag: 'SOLUTION', n: 'Rollback', h: 'Rollback is a pointer change',
      p: ['With immutable tags kept in the registry, rollback means redeploying the previous digest: `TAG=sha-81ab3d0 docker compose up -d api`. It takes seconds and needs no rebuild. Record each deploy (digest, time, who) in a deploy log or the CI system so the previous version is always known.', 'This only works if you do not delete the images you might roll back to, which brings us to retention.'],
      c: ['tip', 'Keep at least the last N production releases forever-ish (e.g. 20), regardless of age.'],
      o: { prod: { sub: 'rollback → sha-81ab3d0 (12 s)' } }, f: [['reg', 'prod', 'good', 'previous digest']], d: ['+ Rollback in seconds, no rebuild'], m: ['commit 9f2c1e7', '+12 s', 'never', 'small'] },
    { tag: 'PROBLEM', n: 'Storage', h: 'Registries fill up',
      p: ['Unique tags per commit mean thousands of images: 60 builds a day × 180 MB of unique layers adds up, and some registries charge for storage. Untagged manifests from overwritten tags and old build caches also accumulate.', 'Without a policy, either storage grows forever or someone deletes images in a panic, including the ones needed for rollback.'],
      c: ['warn', 'Deleting by age alone can remove the release you need to roll back to.'],
      o: { reg: { s: 'bad', sub: '14,000 tags · 620 GB' } }, m: ['commit 9f2c1e7', '12 s', 'never', '!620 GB'] },
    { tag: 'SOLUTION', n: 'Retention', h: 'Retention policies',
      p: ['Write the rule explicitly: keep all semver release tags; keep `sha-*` tags for 30 days unless they were deployed to production; delete untagged manifests after 7 days; keep build cache tags rolling. Most registries support lifecycle rules (ECR lifecycle policies, GHCR cleanup actions, Harbor tag retention).', 'Run garbage collection where required (self-hosted registries free blobs only after GC).'],
      c: ['tip', 'Tag production deploys (e.g. `prod-2026-11-28`) so retention rules can protect them.'],
      o: { reg: { s: 'good', sub: 'releases kept · sha-* 30 days' } }, m: ['commit 9f2c1e7', '12 s', 'never', '+48 GB'] },
    { tag: 'CASE', n: 'Multi-arch & signing', h: 'Case: multi-arch images and signatures',
      p: ['Developers on Apple Silicon (arm64) and servers on amd64 (or cheaper arm64 cloud VMs) need different binaries. `docker buildx build --platform linux/amd64,linux/arm64 --push` builds both and pushes a **manifest list**; each machine pulls its own architecture automatically under the same tag and digest.', 'Sign images so servers can verify they came from your CI: `cosign sign` with keyless signing (OIDC identity of the CI job) and `cosign verify` before deploy, or an admission policy that enforces it. Attach an SBOM (`--sbom=true`) and provenance (`--provenance=true`) attestations for supply-chain audits.'],
      c: ['key', 'Multi-arch for portability; signatures and provenance so you know who built what.'],
      o: { tags: { c: ['sha-9f2c1e7 (amd64+arm64)', '1.5.0', 'signed ✓', 'SBOM ✓'] } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: registries and tagging',
      table: [['Practice', 'How'], ['Unique tag per build', 'sha-<gitsha>, never reused'], ['Release tags', '1.5.0, 1.5, 1 (semver aliases)'], ['Deploy', 'By digest @sha256:…'], ['Promote', 'Same digest staging → production'], ['Rollback', 'Redeploy previous digest'], ['Retention', 'Keep releases + prod deploys; expire the rest'], ['Multi-arch', 'buildx --platform linux/amd64,linux/arm64'], ['Trust', 'cosign sign/verify, SBOM, provenance'], ['Never', 'Deploy :latest']],
      c: ['tip', 'Next: seeing what running containers do with logs, metrics and limits.'],
      show: ['ci', 'reg', 'tags', 'stg', 'prod', 'note'], o: { note: { t: 'Unique tags, digests in deploys, rollbacks in seconds.' } }, f: [['ci', 'reg', 'good'], ['reg', 'stg', 'good'], ['reg', 'prod', 'good']], m: ['commit 9f2c1e7', '12 s', 'never', '48 GB'] },
  ],
  code: { title: 'BASH', src: `echo "$GHCR_TOKEN" | docker login ghcr.io -u ci --password-stdin

SHA=$(git rev-parse --short HEAD)
IMAGE=ghcr.io/acme/orders-api

docker buildx build \\
  --platform linux/amd64,linux/arm64 \\
  -t $IMAGE:sha-$SHA \\
  -t $IMAGE:1.5.0 -t $IMAGE:1.5 \\
  --provenance=true --sbom=true \\
  --metadata-file meta.json \\
  --push .

DIGEST=$(jq -r '."containerimage.digest"' meta.json)
echo "deploy $IMAGE@$DIGEST"

# Sign (keyless, from CI identity) and verify
cosign sign --yes $IMAGE@$DIGEST
cosign verify $IMAGE@$DIGEST \\
  --certificate-identity-regexp "https://github.com/acme/orders-api/.*" \\
  --certificate-oidc-issuer https://token.actions.githubusercontent.com

# On the server
docker pull $IMAGE@$DIGEST
docker inspect -f '{{index .RepoDigests 0}}' orders-api-1

# Roll back
TAG=sha-81ab3d0 docker compose up -d api` },
  quiz: [
    ['Why tag builds with the git SHA?', ['Shorter names', 'Unique, never reused, traceable to a commit', 'Required by registries'], 1, 'Immutable identification.'],
    ['What should staging and production share?', ['The latest tag', 'The same image digest', 'The same registry password'], 1, 'Then tested = shipped.'],
    ['Multi-arch images are published as…', ['Two unrelated tags', 'A manifest list; each host pulls its architecture', 'One fat binary'], 1, 'buildx --platform creates it.'],
  ],
},

'logging-monitoring': {
  min: 14,
  learn: ['Log to stdout/stderr and configure Docker log drivers', 'Ship container logs to a central system', 'Collect container metrics (cAdvisor, Prometheus)', 'Set and monitor resource limits', 'Alert on symptoms: errors, latency, restarts, OOM kills', 'Correlate logs, metrics and traces with request IDs'],
  met: ['Logs kept', 'Time to detect', 'OOM kills seen', 'Dashboards'],
  nodes: {
    c1: { x: 120, y: 110, l: 'api ×2', i: 'server', sub: 'stdout JSON logs', w: 170 },
    c2: { x: 120, y: 260, l: 'worker', i: 'gear', sub: 'stdout', w: 170 },
    dk: { x: 380, y: 180, l: 'Docker log driver', i: 'doc', sub: 'local · rotated', w: 210 },
    ship: { x: 380, y: 350, l: 'Collector', i: 'route', sub: 'Vector / Fluent Bit / Alloy', w: 230 },
    store: { k: 'db', x: 700, y: 350, l: 'Log store', i: 'search', sub: 'Loki / Elasticsearch', w: 220, h: 70 },
    prom: { x: 700, y: 120, l: 'Prometheus', i: 'chart', sub: 'cAdvisor + app /metrics', w: 220 },
    graf: { x: 940, y: 230, l: 'Dashboards & alerts', i: 'eye', sub: 'Grafana', w: 200 },
  },
  steps: [
    { tag: 'SETUP', n: 'Blind', h: 'The worker was OOM-killed 40 times last week',
      p: ['Customers say order confirmation emails arrive hours late. On the server, `docker ps` shows the worker “Up 12 minutes”. Digging in: it has been killed for exceeding its memory limit 40 times in a week, restarting each time and losing in-progress jobs. The logs from before each crash were rotated away; nothing alerted anyone.', 'Containers come and go, so you cannot rely on SSHing in to look around. You need logs collected centrally, metrics over time, and alerts on the symptoms that matter.'],
      c: ['key', 'If you only learn about problems from customers, you have no monitoring.'],
      show: ['c1', 'c2', 'dk'], o: { c2: { s: 'bad', sub: 'OOMKilled ×40 (unnoticed)' }, dk: { sub: 'json-file · local only' } }, f: [['c1', 'dk', 'acc2'], ['c2', 'dk', 'acc2']], m: ['!hours, on one host', '!days (customers)', '!0 of 40', '!none'] },
    { tag: 'CONCEPT', n: 'stdout', h: 'Logs: stdout, drivers and rotation',
      p: ['Apps write to stdout/stderr, one structured line per event (JSON with timestamp, level, message, request ID). Docker’s **log driver** decides where it goes: `json-file` (default; unrotated unless configured), `local` (compressed, rotated by default), `journald`, or drivers that send directly to remote systems (`fluentd`, `gelf`, `awslogs`).', 'Set a sane default in `/etc/docker/daemon.json` (`"log-driver": "local"`, `max-size`, `max-file`) or per service in Compose (`logging:`). `docker logs` keeps working with `local`, `json-file` and `journald`.'],
      c: ['tip', 'Prefer a local, rotated driver plus a collector over remote drivers: if the remote end is down, a remote driver can block or drop logs.'],
      o: { dk: { sub: 'local · max-size 10m · max-file 5' } } },
    { tag: 'SOLUTION', n: 'Ship logs', h: 'Ship logs to a central store',
      p: ['Run a collector on each host (Vector, Fluent Bit or Grafana Alloy) that tails container logs, adds labels (container name, Compose service, image tag, host) and sends them to a central store such as Loki or Elasticsearch, or a hosted service. Containers can be deleted and hosts replaced; the logs stay searchable for your retention period.', 'Query by service and time across all replicas: `{service="worker"} |= "error"` in Loki shows the last lines before every OOM kill, revealing a job that loads a 2 GB CSV into memory.'],
      c: ['key', 'Central logs survive container restarts and let you search all replicas at once.'],
      add: ['ship', 'store'], o: { store: { s: 'good', sub: '30 days · all hosts' } }, f: [['c1', 'dk', 'acc2'], ['c2', 'dk', 'acc2'], ['dk', 'ship', 'acc2', 'tail'], ['ship', 'store', 'good', 'labels + ship']], d: ['+ Logs kept 30 days, searchable by service'], m: ['+30 days, central', 'days (customers)', '0 of 40', 'none'] },
    { tag: 'CONCEPT', n: 'Metrics', h: 'Metrics: container and application',
      p: ['**Container metrics** (CPU, memory, network, restarts, OOM events) come from cgroups: `docker stats` for a live view, **cAdvisor** or the Docker daemon’s metrics endpoint for Prometheus. **Application metrics** come from the app itself at `/metrics`: request rate, error rate, latency histograms, queue depth, job durations.', 'Prometheus scrapes both every 15 seconds and keeps history, so you can see memory climbing over 40 minutes before each kill, not just the moment of death.'],
      c: ['tip', 'Use the RED method for services (Rate, Errors, Duration) and USE for resources (Utilisation, Saturation, Errors).'],
      add: ['prom'], o: { prom: { s: 'good', sub: 'worker memory: 480 MB → 512 MB → kill' } }, f: [['c1', 'prom', 'acc2', '/metrics'], ['c2', 'prom', 'acc2', 'cAdvisor']] },
    { tag: 'SOLUTION', n: 'Limits', h: 'Set limits deliberately and watch them',
      p: ['Limits protect neighbours, but a limit set without data is a guess. Look at real usage over a week (p95 memory and CPU per service), then set `memory` a comfortable margin above normal peaks and CPU limits only where needed (CPU throttling causes latency spikes; watch `container_cpu_cfs_throttled_seconds_total`).', 'The worker needs a code fix (stream the CSV) and a slightly higher limit. Track memory as a percentage of the limit so you see trouble approaching.'],
      c: ['warn', 'A too-tight memory limit converts load spikes into OOM kills and lost work.'],
      o: { c2: { s: 'good', sub: 'streams CSV · 160 MB / 512 MB' } }, d: ['+ Worker memory fixed and monitored against its limit'], m: ['30 days, central', 'days (customers)', '+all', 'none'] },
    { tag: 'SOLUTION', n: 'Alerts', h: 'Alert on symptoms that matter',
      p: ['Alerts wake people, so few and meaningful: error rate above 2% for 5 minutes, p95 latency above the target, queue age above 10 minutes (emails delayed!), container restarts > 3 in 15 minutes, any OOM kill, disk above 85%, and certificate expiry. Each alert links to a dashboard and a short runbook.', 'With these in place the OOM loop would have paged someone on the first evening, not after a week of customer complaints.'],
      c: ['key', 'Alert on user-visible symptoms and on precursors with clear actions. Avoid noisy alerts.'],
      add: ['graf'], o: { graf: { s: 'good', sub: 'alerts: errors · latency · queue age · restarts · OOM' } }, f: [['prom', 'graf', 'good', 'alerts'], ['store', 'graf', 'acc2', 'logs']], m: ['30 days, central', '+5 min', 'all', '+3'] },
    { tag: 'CONCEPT', n: 'Correlate', h: 'Correlating with request IDs and traces',
      p: ['Generate or accept a request ID at the edge (`X-Request-ID`), log it on every line, pass it to downstream calls and into queued jobs. Then one ID finds everything about a failed order across proxy, API and worker logs.', 'Distributed tracing (OpenTelemetry) goes further, showing timing for each hop. Exemplars link a latency spike on a dashboard to a specific trace. Start with request IDs; add tracing when you have several services.'],
      c: ['tip', 'Label all telemetry with the image tag or git SHA: “did this start with the last deploy?” becomes one click.'],
      o: { graf: { sub: 'request r-77a: proxy → api → worker (3 services)' } } },
    { tag: 'CASE', n: 'Small setup', h: 'Case: a minimal stack for one server',
      p: ['For a single VPS running Compose, a small observability stack fits in one more compose file: Grafana Alloy (logs + metrics collector), Loki, Prometheus (or Alloy remote-write to a hosted backend), cAdvisor and Grafana. A few hundred MB of RAM buys you history and alerts.', 'Alternatively send everything to a hosted service and keep only the collector on the server. Either way, ship off the box: if the server dies, its logs must not die with it.'],
      c: ['tip', 'Monitoring that runs only on the monitored server cannot tell you the server is down. Add an external uptime check.'],
      o: { store: { sub: 'Loki (or hosted) · off-box' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: logging and monitoring containers',
      table: [['Signal', 'Practice'], ['Logs', 'stdout JSON, local driver with rotation'], ['Central logs', 'Collector → Loki/Elasticsearch/hosted'], ['Container metrics', 'cAdvisor / docker stats / cgroups'], ['App metrics', '/metrics: rate, errors, duration, queues'], ['Limits', 'Set from real usage, watch % of limit'], ['Alerts', 'Errors, latency, queue age, restarts, OOM, disk, certs'], ['Correlation', 'Request IDs; traces with OpenTelemetry'], ['External', 'Uptime check from outside']],
      c: ['tip', 'Next: when something is wrong right now, how to debug a container step by step.'],
      show: ['c1', 'c2', 'dk', 'ship', 'store', 'prom', 'graf'], f: [['c1', 'dk', 'acc2'], ['c2', 'dk', 'acc2'], ['dk', 'ship', 'acc2'], ['ship', 'store', 'good'], ['c1', 'prom', 'acc2'], ['prom', 'graf', 'good'], ['store', 'graf', 'acc2']], m: ['30 days, central', '5 min', 'all', '3'] },
  ],
  code: { title: 'CONFIG + COMPOSE', src: `# /etc/docker/daemon.json
{
  "log-driver": "local",
  "log-opts": { "max-size": "10m", "max-file": "5" },
  "metrics-addr": "127.0.0.1:9323"
}

# compose.monitoring.yaml
services:
  cadvisor:
    image: gcr.io/cadvisor/cadvisor:v0.49.1
    volumes:
      - /:/rootfs:ro
      - /var/run:/var/run:ro
      - /sys:/sys:ro
      - /var/lib/docker/:/var/lib/docker:ro
    networks: [monitoring]
  prometheus:
    image: prom/prometheus:v2.55.0
    volumes: ["./prometheus.yml:/etc/prometheus/prometheus.yml:ro", "promdata:/prometheus"]
    networks: [monitoring, frontend]
  loki:
    image: grafana/loki:3.2.0
    networks: [monitoring]
  alloy:
    image: grafana/alloy:v1.4.2
    volumes: ["/var/lib/docker/containers:/var/lib/docker/containers:ro", "./alloy.river:/etc/alloy/config.alloy:ro"]
    networks: [monitoring]
  grafana:
    image: grafana/grafana:11.3.0
    ports: ["127.0.0.1:3000:3000"]
    networks: [monitoring]
networks: { monitoring: {}, frontend: { external: true, name: orders_frontend } }
volumes: { promdata: {} }

# Example alert (Prometheus rule)
# - alert: ContainerOOMKilled
#   expr: increase(container_oom_events_total[10m]) > 0
#   labels: { severity: page }` },
  quiz: [
    ['Why ship logs off the host?', ['Faster apps', 'They survive container/host loss and can be searched across replicas', 'Docker requires it'], 1, 'Central and durable.'],
    ['Which signal reveals a container slowly approaching its memory limit?', ['Exit code', 'Memory usage metric over time vs the limit', 'docker ps'], 1, 'Metrics show the trend.'],
    ['Good alert for delayed emails?', ['CPU > 50%', 'Queue age > 10 minutes', 'Any log line'], 1, 'Alert on the user-visible symptom.'],
  ],
},

'debugging': {
  min: 14,
  learn: ['Follow a systematic order: ps, logs, inspect, exec, events', 'Diagnose containers that exit immediately', 'Diagnose “running but not reachable” problems', 'Debug minimal images with ephemeral debug containers', 'Use docker cp, diff and stats for evidence', 'Recognise the ten most common container failures'],
  met: ['Symptom', 'Evidence', 'Root cause', 'Time to fix'],
  nodes: {
    you: { k: 'user', x: 90, y: 230, l: 'You', sub: 'on-call' },
    ps: { x: 330, y: 70, l: '1 docker ps -a', i: 'grid', sub: 'state · exit code', w: 200 },
    logs: { x: 330, y: 180, l: '2 docker logs', i: 'doc', sub: 'last lines', w: 200 },
    insp: { x: 330, y: 290, l: '3 docker inspect', i: 'search', sub: 'config · health · mounts', w: 220 },
    exec: { x: 330, y: 400, l: '4 exec / debug', i: 'code', sub: 'look inside', w: 200 },
    ctr: { x: 640, y: 230, l: 'api container', i: 'server', sub: '—', w: 190 },
    out: { k: 'text', x: 900, y: 230, w: 220, l: 'FINDING', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'It’s broken', h: 'After the deploy, the API is “not working”',
      p: ['A deploy finished, and the health check URL returns 502. The temptation is to restart things, rebuild, or roll back immediately without learning anything. Rolling back is often right for users, but you still need the cause, or the next deploy fails the same way.', 'Container debugging is mostly about gathering evidence in a fixed order. Each command answers one question and points to the next.'],
      c: ['key', 'Same order every time: state → logs → config → inside → events. Evidence before action.'],
      show: ['you', 'ctr', 'out'], o: { ctr: { s: 'bad', sub: '502 from proxy' }, out: { t: 'curl https://shop.example.com/health → 502 Bad Gateway' } }, m: ['!502', 'none', '?', '?'] },
    { tag: 'SOLUTION', n: 'State', h: 'Step 1: what state is it in?',
      p: ['`docker ps -a --filter name=api` (or `docker compose ps -a`). Is it running, restarting, exited? What is the exit code and how long ago? Is it `(unhealthy)`? A container that is `Restarting (1) 3 seconds ago` is crash-looping; `Exited (137)` suggests a kill or OOM; `Up 2 minutes (unhealthy)` means it runs but fails checks.', 'Here: `Restarting (1)`. The app is failing during startup. Next question: what did it print?'],
      c: ['tip', 'Exit 0 with a “service” that should run forever often means the command finished: wrong CMD, or a process that daemonized.'],
      add: ['ps'], o: { ctr: { sub: 'Restarting (1) 3 s ago' }, out: { t: 'orders-api-1  Restarting (1) 3 seconds ago' } }, f: [['you', 'ps', 'acc2'], ['ps', 'ctr', 'acc2']], m: ['crash loop', '+exit 1', '?', '?'] },
    { tag: 'SOLUTION', n: 'Logs', h: 'Step 2: read the logs',
      p: ['`docker logs --tail 50 api` (or `docker compose logs --tail 50 api`). For crash loops, `docker logs` shows output from previous runs too. Read from the **first** error, not the last line: the root cause is usually earlier than the final stack trace.', 'Here the log says `PermissionError: [Errno 13] Permission denied: \'/app/uploads\'`. The new image runs as UID 10001, but the existing `uploads` volume was created by the old image as root.'],
      c: ['key', 'Read the first error. Final lines often show only the consequence.'],
      add: ['logs'], o: { out: { t: 'PermissionError: [Errno 13] Permission denied: /app/uploads' } }, f: [['you', 'logs', 'acc2'], ['logs', 'ctr', 'acc2']], m: ['crash loop', '+PermissionError', '?', '?'] },
    { tag: 'SOLUTION', n: 'Inspect', h: 'Step 3: inspect the configuration',
      p: ['`docker inspect api` confirms the facts: `Config.User` is `10001`, `Mounts` shows volume `orders_uploads` at `/app/uploads`, `Config.Image` shows which digest is running, `Config.Env` the effective environment, `State.Health` the last health outputs. Many “mysteries” are a wrong env var, a missing mount, or an old image.', 'Check the volume itself: `docker run --rm -v orders_uploads:/d alpine ls -ln /d` shows files owned by UID 0. Root cause found: ownership mismatch after switching to a non-root user.'],
      c: ['tip', '`docker inspect -f "{{json .Mounts}}" api | jq` and `{{json .Config.Env}}` are the two most useful fields.'],
      add: ['insp'], o: { out: { t: 'User=10001 · volume orders_uploads owned by 0:0' } }, f: [['you', 'insp', 'acc2'], ['insp', 'ctr', 'acc2']], m: ['crash loop', 'PermissionError', '+volume owned by root', '?'] },
    { tag: 'SOLUTION', n: 'Fix', h: 'Fix and verify',
      p: ['One-time fix: `docker run --rm -v orders_uploads:/d alpine chown -R 10001:10001 /d`, then `docker compose up -d api`. Permanent fix: an init step in the deploy (or the image creating the directory with the right owner for new volumes), plus a note in the release checklist for user changes.', 'Verify, do not assume: `docker compose ps` shows `(healthy)`, `curl /health` returns 200 with the new version.'],
      c: ['key', 'A fix is done when you have verified it, and prevented the next one.'],
      o: { ctr: { s: 'good', sub: 'Up (healthy)' }, out: { t: 'curl /health → 200 {"version":"1.5.0"}' } }, d: ['+ Volume ownership fixed', '+ Deploy checklist updated for user changes'], m: ['+200 OK', 'PermissionError', 'volume owned by root', '+14 min'] },
    { tag: 'CONCEPT', n: 'Unreachable', h: 'Running but unreachable: a checklist',
      p: ['When the container is healthy but clients get errors: is the app listening on `0.0.0.0` inside the container (`docker exec api ss -ltn` or `cat /proc/net/tcp`)? Is the port published, or is the proxy on the same network (`docker network inspect`)? Does the proxy use the service name and container port (`api:8000`, not `localhost:8000` or the host port)? Is a firewall or security group in the way?', 'Test from inside out: `docker exec api curl -s localhost:8000/health`, then from the proxy container `docker exec proxy wget -qO- http://api:8000/health`, then from the host, then from outside.'],
      c: ['tip', 'Each hop that works moves the problem one layer outwards.'],
      o: { out: { t: 'inside ✓ → proxy→api ✓ → host ✓ → outside ✗ ⇒ firewall/DNS' } } },
    { tag: 'SOLUTION', n: 'Debug container', h: 'Debugging images with no shell',
      p: ['Distroless and slim images often lack `sh`, `curl` or `ps`. Do not rebuild with tools; attach them. `docker run --rm -it --pid container:api --network container:api nicolaka/netshoot` shares the API’s process and network namespaces: `ps` shows its processes, `curl localhost:8000` hits it, `tcpdump` sees its traffic. `docker debug api` (Docker Desktop / recent versions) does this in one command.', 'For a container that exits immediately, override the entrypoint to look around: `docker run --rm -it --entrypoint sh orders-api:1.5` (if it has a shell), or `docker create` + `docker cp` to extract files.'],
      c: ['key', 'Bring tools into the container’s namespaces instead of putting them into the image.'],
      add: ['exec'], o: { out: { t: 'docker run --rm -it --pid container:api --network container:api nicolaka/netshoot' } }, f: [['you', 'exec', 'acc2'], ['exec', 'ctr', 'acc2', 'shared namespaces']] },
    { tag: 'CONCEPT', n: 'More evidence', h: 'events, stats, diff and cp',
      p: ['`docker events --since 30m --filter container=api` shows the timeline: create, start, die (with exit code), oom, health_status changes. `docker stats` shows live CPU, memory against the limit, network and block I/O. `docker diff api` lists files the container changed versus its image (unexpected changes can indicate compromise or misconfiguration). `docker cp api:/app/config.yml .` copies files out for inspection.', 'On the host, the usual Linux tools still apply: `journalctl -u docker` for daemon errors, `dmesg` for OOM kills, `df -h` for full disks.'],
      c: ['tip', 'Save evidence (logs, inspect output) to the incident ticket before removing containers.'],
      o: { out: { t: 'docker events: die exitCode=1 · start · die exitCode=1 · start…' } } },
    { tag: 'CASE', n: 'Top failures', h: 'Case: the most common failures',
      p: ['**Exit 127/126**: command not found or not executable (wrong CMD path, Windows line endings in an entrypoint script, missing `chmod +x`). **exec format error**: image built for another CPU architecture. **Exit 137**: OOM or stop timeout. **Permission denied**: UID vs mount ownership. **Connection refused between containers**: wrong network or app bound to 127.0.0.1. **Name not resolving**: containers on different networks.', 'Plus: **missing env var** at startup, **port already allocated** on the host, **no space left** in `/var/lib/docker`, and **old image** still running because `docker compose up` was run without pulling.'],
      c: ['tip', 'Keep a team runbook of these with the command that confirms each. Most incidents match one.'],
      o: { out: { t: '127 · exec format error · 137 · EACCES · refused · DNS · env · port · disk · stale image' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: debugging containers',
      table: [['Step', 'Command', 'Answers'], ['1 State', 'docker ps -a', 'running? exit code? health?'], ['2 Logs', 'docker logs --tail 50', 'first error'], ['3 Config', 'docker inspect', 'user, env, mounts, image'], ['4 Inside', 'exec / netshoot with shared ns', 'listening? files?'], ['5 Timeline', 'docker events', 'die/oom/health'], ['Resources', 'docker stats, dmesg', 'limits, OOM'], ['Files', 'docker diff / cp', 'what changed'], ['Network', 'inside → proxy → host → outside', 'which hop fails']],
      c: ['tip', 'Next: automating build, scan and push in CI/CD so fewer of these reach production.'],
      show: ['you', 'ps', 'logs', 'insp', 'exec', 'ctr', 'out'], o: { out: { t: 'State → logs → config → inside → events. Then fix and verify.' } }, f: [['you', 'ps', 'acc2'], ['you', 'logs', 'acc2'], ['you', 'insp', 'acc2'], ['you', 'exec', 'acc2']], m: ['200 OK', 'PermissionError', 'volume owned by root', '14 min'] },
  ],
  code: { title: 'BASH', src: `docker compose ps -a
docker logs --tail 50 orders-api-1
docker inspect -f '{{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}}' orders-api-1
docker inspect -f '{{.Config.User}} {{json .Mounts}}' orders-api-1 | jq .
docker inspect -f '{{json .Config.Env}}' orders-api-1 | jq .
docker events --since 30m --filter container=orders-api-1

# Volume ownership check and fix
docker run --rm -v orders_uploads:/d alpine ls -ln /d
docker run --rm -v orders_uploads:/d alpine chown -R 10001:10001 /d

# Debug a shell-less container
docker run --rm -it --pid container:orders-api-1 --network container:orders-api-1 nicolaka/netshoot
#   ps aux; ss -ltn; curl -s localhost:8000/health

# Container that exits immediately
docker run --rm -it --entrypoint sh ghcr.io/acme/orders-api:1.5.0
docker create --name tmp ghcr.io/acme/orders-api:1.5.0 && docker cp tmp:/app ./app-from-image && docker rm tmp

# Inside-out connectivity
docker compose exec api python -c "import urllib.request;print(urllib.request.urlopen('http://localhost:8000/health').read())"
docker compose exec proxy wget -qO- http://api:8000/health
docker stats --no-stream; docker diff orders-api-1; dmesg -T | grep -i oom` },
  quiz: [
    ['A container shows Restarting (1). What next?', ['Reboot the host', 'Read docker logs from the first error', 'Increase memory'], 1, 'Exit 1 = the app reported an error.'],
    ['“exec format error” usually means…', ['Bad YAML', 'Image built for a different CPU architecture (or bad shebang)', 'Wrong port'], 1, 'Build multi-arch or for the right platform.'],
    ['How do you debug a distroless container without a shell?', ['Add bash to the image', 'Run a debug container sharing its pid/network namespaces', 'docker exec -it sh'], 1, 'Bring the tools to it.'],
  ],
},

'ci-cd-docker': {
  min: 15,
  learn: ['Design a container pipeline: lint, build, test, scan, push, deploy', 'Build with buildx and shared cache in CI', 'Run tests inside the built image', 'Gate on vulnerabilities and policies', 'Authenticate with short-lived credentials', 'Deploy by digest with promotion and rollback'],
  met: ['Pipeline time', 'Bad images shipped', 'Long-lived secrets', 'Deploy method'],
  nodes: {
    pr: { k: 'user', x: 80, y: 230, l: 'Pull request', sub: 'git push' },
    lint: { x: 260, y: 90, l: 'Lint', i: 'filter', sub: 'hadolint · tests', w: 150 },
    build: { x: 260, y: 230, l: 'Build', i: 'layers', sub: 'buildx + cache', w: 150 },
    test: { x: 460, y: 90, l: 'Test', i: 'check', sub: 'in the image', w: 150 },
    scan: { x: 460, y: 230, l: 'Scan', i: 'search', sub: 'trivy gate', w: 150 },
    push: { x: 460, y: 380, l: 'Push', i: 'globe', sub: 'sha tag + digest', w: 160 },
    dep: { x: 720, y: 230, l: 'Deploy', i: 'route', sub: 'staging → prod', w: 170 },
    note: { k: 'text', x: 930, y: 230, w: 200, l: 'PIPELINE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Laptop deploys', h: 'Images built and pushed from laptops',
      p: ['Releases happen when someone runs `docker build` and `docker push` on their laptop, then SSHes to the server to pull. Images contain whatever was uncommitted on that laptop, are built for arm64 on one Mac and amd64 on another, and nobody scans them. The registry password lives in five people’s `~/.docker/config.json`.', 'CI/CD makes the path from commit to production automatic, repeatable and auditable: every image is built the same way from a known commit, tested, scanned and deployed by digest.'],
      c: ['key', 'If a human builds release images by hand, you cannot know what is in them.'],
      show: ['pr', 'push', 'dep', 'note'], o: { pr: { l: 'Laptop', sub: 'docker build && push' }, push: { s: 'bad', sub: 'uncommitted code · wrong arch' }, note: { t: 'manual build · no tests · no scan · shared password' } }, f: [['pr', 'push', 'bad', 'manual'], ['push', 'dep', 'bad', 'ssh + pull']], m: ['manual', '!unknown', '!5 laptops', '!ssh + pull latest'] },
    { tag: 'CONCEPT', n: 'Stages', h: 'The pipeline stages',
      p: ['A typical container pipeline: **lint** (hadolint for the Dockerfile, the app’s linters), **build** the image once, **test** inside that image (unit tests, then integration tests with Compose), **scan** for vulnerabilities and secrets, **push** with a unique tag and record the digest, **deploy** that digest to staging, verify, then promote the same digest to production.', 'Pull requests run everything except deploy (and usually push to a temporary tag or not at all); merges to main run the full chain.'],
      c: ['tip', 'Build once per commit and pass the same image through every later stage.'],
      show: ['pr', 'lint', 'build', 'test', 'scan', 'push', 'dep', 'note'], o: { pr: { l: 'Pull request', sub: 'git push' }, push: { s: '', sub: 'sha tag + digest' }, note: { t: 'lint → build → test → scan → push → deploy' } }, f: [['pr', 'lint', 'acc2'], ['pr', 'build', 'acc2'], ['build', 'test', 'acc2'], ['build', 'scan', 'acc2'], ['scan', 'push', 'acc2'], ['push', 'dep', 'acc2']] },
    { tag: 'SOLUTION', n: 'Build', h: 'Build with buildx and a shared cache',
      p: ['Use `docker/setup-buildx-action` and `docker/build-push-action` (GitHub Actions) or `docker buildx build` in any CI. Enable a cache backend (`cache-from: type=gha`, `cache-to: type=gha,mode=max`, or a registry cache) so builds reuse layers between runs: 4-minute cold builds become 30-second warm ones.', 'Set `platforms: linux/amd64,linux/arm64` if you deploy to both, and add OCI labels from the commit (`org.opencontainers.image.revision`). Load the image locally (`load: true`) for the test stage, or push to a temporary tag.'],
      c: ['tip', 'Pin action versions (or SHAs) in CI just as you pin base images.'],
      o: { build: { s: 'good', sub: 'buildx · gha cache · 34 s' } }, f: [['pr', 'build', 'good', 'commit 9f2c1e7']], d: ['+ Reproducible builds from a commit, cached'], m: ['+34 s build', 'unknown', '5 laptops', 'ssh + pull latest'] },
    { tag: 'SOLUTION', n: 'Test', h: 'Test the image you will ship',
      p: ['Run unit tests inside the built image (`docker run --rm image pytest`) or via the multi-stage `test` target. Then integration tests: `docker compose -f compose.yaml -f compose.ci.yaml up -d --wait` brings up the real image with Postgres, and a test container calls the API. Finally a container smoke test: does the image start as non-root, become healthy, and report the right version?', 'Testing the actual artifact catches problems that source-level tests miss: a missing system library, a wrong CMD, a file excluded by .dockerignore.'],
      c: ['key', 'Test the artifact, not just the source code.'],
      o: { test: { s: 'good', sub: 'unit 214 ✓ · integration 31 ✓ · smoke ✓' } }, f: [['build', 'test', 'good', 'same image']], m: ['34 s build', '+caught in CI', '5 laptops', 'ssh + pull latest'] },
    { tag: 'SOLUTION', n: 'Scan & policy', h: 'Scan and enforce policy',
      p: ['Gate the pipeline: `trivy image --severity CRITICAL,HIGH --ignore-unfixed --exit-code 1`, a secret scan of the image, and policy checks (runs as non-root, no `latest` base, labels present), e.g. with Conftest or simple scripts over `docker inspect`. Produce an SBOM and provenance attestation for every pushed image.', 'Failing builds should explain how to fix the problem: “base image python:3.12-slim has a fixed critical in openssl: rebuild with --pull”.'],
      c: ['warn', 'Scanning only at build time misses CVEs published later. Re-scan deployed images on a schedule.'],
      o: { scan: { s: 'good', sub: '0 fixable HIGH/CRITICAL · non-root ✓' } }, f: [['build', 'scan', 'good', 'gate']], d: ['+ Vulnerable or misconfigured images blocked before push'], m: ['34 s build', '+0 known-bad', '5 laptops', 'ssh + pull latest'] },
    { tag: 'SOLUTION', n: 'Credentials', h: 'Short-lived credentials, not stored passwords',
      p: ['Use the CI platform’s identity instead of long-lived secrets: GitHub Actions’ `GITHUB_TOKEN` with `packages: write` for GHCR, or OIDC federation to AWS/GCP/Azure so the job receives a token valid for minutes to push to ECR or Artifact Registry. Nothing to rotate, nothing to leak from laptops.', 'Deploy credentials follow the same rule: a scoped deploy key or token per environment, production protected by required approvals or environment rules.'],
      c: ['key', 'Prefer identity federation (OIDC) over stored registry passwords.'],
      o: { push: { s: 'good', sub: 'OIDC token · sha-9f2c1e7 · digest saved' } }, f: [['scan', 'push', 'good', 'OIDC push']], d: ['- Registry passwords removed from laptops', '+ Short-lived CI tokens'], m: ['34 s build', '0 known-bad', '+0', 'ssh + pull latest'] },
    { tag: 'SOLUTION', n: 'Deploy', h: 'Deploy by digest, promote, roll back',
      p: ['The deploy job updates staging to the new digest: on a Compose host, `ssh deploy@staging "TAG=sha-9f2c1e7 docker compose pull && docker compose up -d --wait"` with a restricted key; on Kubernetes, update the image digest in the manifests (GitOps with Argo CD or Flux). Run smoke tests against staging.', 'Production promotion reuses the **same digest**, usually behind a manual approval. Rollback re-runs the deploy job with the previous digest. Every deploy is recorded: who, when, which digest, which commit.'],
      c: ['tip', 'GitOps (deploy config in git, applied by an agent) gives you an audit trail and rollback via git revert.'],
      o: { dep: { s: 'good', sub: 'staging ✓ → approve → prod (same digest)' }, note: { t: 'commit → 6 min → staging · approve → production' } }, f: [['push', 'dep', 'good', 'digest'], ['pr', 'lint', 'good'], ['build', 'test', 'good'], ['build', 'scan', 'good']], m: ['+6 min total', '0 known-bad', '0', '+digest, approved'] },
    { tag: 'CASE', n: 'Speed', h: 'Case: keeping the pipeline fast',
      p: ['A slow pipeline gets bypassed. Keep it under ~10 minutes: cache layers and dependencies, run lint, unit tests and the build in parallel, run expensive integration suites only on main or nightly, skip multi-arch builds on pull requests, and avoid pulling huge base images on every job (a registry mirror helps).', 'Measure stage durations and treat regressions like performance bugs.'],
      c: ['tip', 'Fast feedback on PRs (under 5 minutes) changes how often people integrate.'],
      o: { note: { t: 'PR: lint ∥ unit ∥ build (amd64) → 4 min · main: + arm64, integration, push' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: Docker in CI/CD',
      table: [['Stage', 'Practice'], ['Lint', 'hadolint + app linters'], ['Build', 'buildx, cache-from/to, labels, platforms'], ['Test', 'Inside the image; Compose integration; smoke'], ['Scan', 'trivy gate, secret scan, SBOM, provenance'], ['Push', 'Unique sha tag, record digest'], ['Credentials', 'OIDC / GITHUB_TOKEN, no stored passwords'], ['Deploy', 'Digest to staging → approve → same digest to prod'], ['Rollback', 'Re-deploy previous digest']],
      c: ['tip', 'Module 09 complete. Capstones next: put everything together on real projects.'],
      show: ['pr', 'lint', 'build', 'test', 'scan', 'push', 'dep', 'note'], o: { note: { t: 'Every image: from a commit, tested, scanned, signed, deployed by digest.' } }, f: [['pr', 'lint', 'good'], ['pr', 'build', 'good'], ['build', 'test', 'good'], ['build', 'scan', 'good'], ['scan', 'push', 'good'], ['push', 'dep', 'good']], m: ['6 min total', '0 known-bad', '0', 'digest, approved'] },
  ],
  code: { title: 'GITHUB ACTIONS', src: `# .github/workflows/image.yml
name: image
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
  packages: write
  id-token: write          # for cosign keyless signing
jobs:
  build:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - uses: hadolint/hadolint-action@v3.1.0
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with: { registry: ghcr.io, username: "\${{ github.actor }}", password: "\${{ secrets.GITHUB_TOKEN }}" }
      - name: Build (load for tests)
        uses: docker/build-push-action@v6
        with:
          load: true
          tags: orders-api:ci
          cache-from: type=gha
          cache-to: type=gha,mode=max
      - name: Unit tests in the image
        run: docker run --rm orders-api:ci pytest -q
      - name: Integration tests
        run: docker compose -f compose.yaml -f compose.ci.yaml --profile ci run --rm tests
      - name: Scan
        uses: aquasecurity/trivy-action@0.28.0
        with: { image-ref: "orders-api:ci", severity: "CRITICAL,HIGH", ignore-unfixed: true, exit-code: "1" }
      - name: Push
        if: github.ref == 'refs/heads/main'
        id: push
        uses: docker/build-push-action@v6
        with:
          push: true
          platforms: linux/amd64,linux/arm64
          tags: ghcr.io/acme/orders-api:sha-\${{ github.sha }}
          cache-from: type=gha
          provenance: true
          sbom: true
      - name: Deploy to staging
        if: github.ref == 'refs/heads/main'
        run: ./deploy/deploy.sh staging "ghcr.io/acme/orders-api@\${{ steps.push.outputs.digest }}"` },
  quiz: [
    ['Why test inside the built image?', ['It is faster', 'It catches artifact problems (missing libs, wrong CMD) that source tests miss', 'Required by Docker'], 1, 'Test what you ship.'],
    ['Best way for CI to authenticate to a cloud registry?', ['A stored admin password', 'Short-lived OIDC federated tokens', 'No authentication'], 1, 'Nothing long-lived to leak.'],
    ['What gets promoted from staging to production?', ['A rebuild of the same commit', 'The same image digest', 'The latest tag'], 1, 'Identical bytes.'],
  ],
},
};
