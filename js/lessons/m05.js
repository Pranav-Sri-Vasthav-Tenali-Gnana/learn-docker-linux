// Module 05 · Containers & Images (detailed)
export default {
'why-containers': {
  min: 12,
  learn: ['Describe the “works on my machine” problem precisely', 'Explain what an image and a container are', 'See how images make environments reproducible', 'Know what Docker Engine, the CLI and registries do', 'Understand what containers do not solve', 'Run your first container'],
  met: ['Setup time (new dev)', 'Env differences', 'Deploy failures', 'Artifacts'],
  nodes: {
    dev: { k: 'user', x: 100, y: 110, l: 'Asha’s laptop', sub: 'Python 3.12 · macOS' },
    ci: { x: 100, y: 260, l: 'CI runner', i: 'gear', sub: 'Python 3.10 · Ubuntu 22.04', w: 200 },
    prod: { x: 100, y: 410, l: 'Production', i: 'server', sub: 'Python 3.9 · Debian 11', w: 200 },
    img: { k: 'db', x: 470, y: 260, l: 'Image orders-api:1.4', i: 'layers', sub: 'OS libs + Python + deps + code', w: 260, h: 80 },
    reg: { x: 800, y: 110, l: 'Registry', i: 'globe', sub: 'stores images', w: 170 },
    ctr: { k: 'chips', x: 820, y: 330, w: 240, l: 'CONTAINERS', c: ['laptop: api', 'ci: api', 'prod: api ×3'] },
    note: { k: 'text', x: 470, y: 440, w: 380, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Three machines', h: 'Same code, three different results',
      p: ['The orders API works on Asha’s laptop. In CI, a test fails because a date-parsing library behaves differently on Python 3.10. In production, the app crashes at startup: `ImportError: libpq.so.5: cannot open shared object file`, because nobody installed the Postgres client library on the new server.', 'None of this is about the code. Each machine has a different OS, language version, system libraries and installed packages, and each was set up by hand from a README that is already out of date. A new developer takes two days to get the project running.'],
      c: ['key', '“Works on my machine” means the *environment* is part of your application, but it is not versioned with it.'],
      show: ['dev', 'ci', 'prod', 'note'], o: { ci: { s: 'bad' }, prod: { s: 'bad' }, note: { t: 'laptop ✓ · CI: test fails (3.10) · prod: libpq.so.5 missing' } }, f: [], m: ['!2 days', '!3 different', '!1 in 5', 'code only'] },
    { tag: 'CONCEPT', n: 'Image', h: 'An image packages the whole environment',
      p: ['A **container image** is a read-only bundle of everything the app needs to run except the kernel: a minimal OS userland (e.g. Debian’s files), the language runtime, system libraries such as libpq, Python packages and your code, plus metadata such as the default command, environment variables and the port it listens on.', 'The image is built from a text recipe, the **Dockerfile**, that lives in your repository next to the code. Change a dependency, rebuild, and the environment change is reviewed, versioned and tagged, just like code.'],
      c: ['key', 'Image = app + its environment, frozen and versioned. Build once, run anywhere with a compatible kernel.'],
      add: ['img'], o: { note: { t: 'FROM python:3.12-slim · apt install libpq5 · pip install -r requirements.txt · COPY . .' } }, f: [] },
    { tag: 'CONCEPT', n: 'Container', h: 'A container is a running instance of an image',
      p: ['A **container** is an isolated process started from an image. It sees the image’s filesystem as its root (`/`), has its own process list, network interfaces and hostname, and gets a thin writable layer on top for any files it changes. Start ten containers from one image and you get ten isolated processes sharing the same read-only files.', 'The analogy: an image is like a class or an installer; a container is the running object or the installed program. Containers are cheap: they start in milliseconds and are meant to be thrown away and replaced, not repaired.'],
      c: ['tip', 'Treat containers as disposable. If one is broken, delete it and start a fresh one from the image.'],
      add: ['ctr'], f: [['img', 'ctr', 'good', 'docker run ×N']], o: { note: { t: 'image (read-only) + thin writable layer + isolation = container' } } },
    { tag: 'SOLUTION', n: 'Same everywhere', h: 'One image on every machine',
      p: ['CI builds the image once, runs the tests *inside* it, and pushes the exact same image to a **registry**. Production pulls and runs that image; so does Asha’s laptop. Python 3.12, libpq and every package are identical everywhere because they are literally the same bytes.', 'The new developer runs `docker compose up` and has the API plus a Postgres database in five minutes, without installing Python at all. Deploy failures caused by environment drift disappear.'],
      c: ['key', 'Build once, promote the same artifact through test, staging and production.'],
      add: ['reg'], o: { dev: { sub: 'runs orders-api:1.4' }, ci: { s: 'good', sub: 'builds + tests orders-api:1.4' }, prod: { s: 'good', sub: 'runs orders-api:1.4' }, note: { t: 'ci: build → test → push · everyone: pull orders-api:1.4' } }, f: [['ci', 'img', 'good', 'build'], ['img', 'reg', 'good', 'push'], ['reg', 'prod', 'good', 'pull'], ['reg', 'dev', 'good', 'pull']], d: ['+ Identical environment in dev, CI and prod', '+ The image is the deploy artifact'], m: ['+5 min', '+0', '+rare', '+image'] },
    { tag: 'CONCEPT', n: 'Docker pieces', h: 'Engine, CLI, registry: who does what',
      p: ['**Docker Engine** is a daemon (`dockerd`) that builds images and runs containers, using a lower-level runtime (containerd and runc) to create them with Linux kernel features. The **docker CLI** is a client that sends API requests to the daemon, locally via `/var/run/docker.sock` or remotely. **Registries** (Docker Hub, GitHub Container Registry, AWS ECR) store and serve images.', 'Docker is one implementation of open standards (OCI images and runtimes). Images you build run unchanged on Podman, containerd, Kubernetes and cloud container services.'],
      c: ['warn', 'Access to `/var/run/docker.sock` equals root on the host. Never mount it into untrusted containers.'],
      o: { note: { t: 'docker CLI → dockerd → containerd → runc → kernel (namespaces, cgroups)' } } },
    { tag: 'SOLUTION', n: 'First run', h: 'Your first containers',
      p: ['`docker run --rm hello-world` pulls a tiny image and runs it. `docker run --rm -it ubuntu:24.04 bash` gives you an Ubuntu shell in a second, even on a Fedora host or a Mac; `exit` and it is gone. `docker run -d -p 8080:80 nginx` runs a web server reachable at `http://localhost:8080`.', '`docker ps` lists running containers, `docker images` the images you have locally, `docker logs` shows a container’s output. The next lessons explain each piece in depth.'],
      c: ['tip', '`--rm` deletes the container when it exits. Use it for experiments so they do not pile up.'],
      o: { note: { t: 'docker run --rm -it ubuntu:24.04 bash → root@3f2a…:/#' } } },
    { tag: 'CASE', n: 'Limits', h: 'Case: what containers do not solve',
      p: ['Containers share the host’s **kernel**, so a Linux image needs a Linux kernel (Docker Desktop runs a hidden VM on macOS and Windows), and an `amd64` image will not run natively on an `arm64` host without emulation. Build multi-architecture images when you have both.', 'They do not make data persistent by themselves (that is what volumes are for), they do not make a badly designed app scalable, and they do not secure an app that runs as root with secrets baked in. Those are later lessons.'],
      c: ['key', 'Containers package and isolate. Persistence, security and scaling still need deliberate design.'],
      o: { note: { t: 'Same kernel family + CPU architecture required · data needs volumes · security needs care' } } },
    { tag: 'CASE', n: 'Not only apps', h: 'Case: tools and dependencies in containers',
      p: ['Containers are also great for things around your app: run Postgres 16 for tests with one command, try Redis without installing it, run a CLI tool at a pinned version (`docker run --rm -v "$PWD":/w -w /w hadolint/hadolint hadolint Dockerfile`), or reproduce a production bug against the exact production image.', 'This makes the laptop cleaner too: no five versions of Postgres installed side by side, each fighting over port 5432.'],
      c: ['tip', 'If you need a service for ten minutes, run it in a container and delete it afterwards.'],
      o: { ctr: { c: ['postgres:16 (tests)', 'redis:7 (try)', 'hadolint (lint)', 'orders-api:1.4'] } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: why containers',
      table: [['Term', 'Meaning'], ['Image', 'Read-only package: userland + runtime + deps + code + metadata'], ['Container', 'Isolated process running from an image, with a thin writable layer'], ['Dockerfile', 'Recipe to build an image, versioned with the code'], ['Registry', 'Stores and serves images'], ['Engine', 'dockerd + containerd + runc'], ['Benefit', 'Same artifact in dev, CI and prod'], ['Limit', 'Shares host kernel; data and security need design']],
      c: ['tip', 'Next: how containers isolate processes without a virtual machine.'],
      o: { note: { t: 'Version the environment with the code; ship the image.' } }, m: ['5 min', '0', 'rare', 'image'] },
  ],
  code: { title: 'BASH', src: `docker version                       # client + engine
docker run --rm hello-world
docker run --rm -it ubuntu:24.04 bash  # throwaway Ubuntu shell
docker run -d --name web -p 8080:80 nginx:1.27
curl -s localhost:8080 | head -4
docker ps
docker logs web
docker rm -f web

# A database for ten minutes
docker run -d --name pg -e POSTGRES_PASSWORD=dev -p 127.0.0.1:5432:5432 postgres:16
docker rm -f pg

# A pinned CLI tool without installing it
docker run --rm -v "$PWD":/w -w /w hadolint/hadolint hadolint Dockerfile` },
  quiz: [
    ['What is the relationship between image and container?', ['They are the same', 'A container is a running instance of an image', 'An image runs inside a container'], 1, 'Like a program and a running process.'],
    ['What does an image NOT include?', ['System libraries', 'The kernel', 'Your code'], 1, 'Containers share the host kernel.'],
    ['Why build the image once in CI and deploy that same image?', ['It is faster to type', 'Every environment then runs identical bytes', 'Registries require it'], 1, 'No drift between test and prod.'],
  ],
},

'containers-vs-vms': {
  min: 13,
  learn: ['Compare containers and virtual machines precisely', 'Explain namespaces: what a process can see', 'Explain cgroups: what a process can use', 'See container processes from the host', 'Understand the security boundary trade-off', 'Know when to choose a VM, a container, or both'],
  met: ['Startup time', 'Memory overhead', 'Density per host', 'Isolation strength'],
  nodes: {
    hw: { x: 500, y: 470, l: 'Hardware', i: 'chip', w: 760 },
    hv: { x: 240, y: 380, l: 'Hypervisor', i: 'layers', sub: 'KVM / Hyper-V', w: 280 },
    vm1: { x: 160, y: 230, l: 'VM: guest kernel', i: 'server', sub: 'full OS · 512 MB+', w: 200 },
    vm2: { x: 320, y: 120, l: 'VM: guest kernel', i: 'server', sub: 'full OS · 512 MB+', w: 200 },
    hk: { x: 760, y: 380, l: 'Host Linux kernel', i: 'shield', sub: 'namespaces + cgroups', w: 280 },
    c: { k: 'chips', x: 760, y: 220, w: 300, l: 'CONTAINERS (processes)', c: ['api', 'api', 'worker', 'redis', 'nginx', 'postgres'] },
    note: { k: 'text', x: 760, y: 80, w: 300, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'VM per app', h: 'Eight VMs for eight small services',
      p: ['Before containers, the team’s hosting provider gave them one VM per service: API, worker, Redis, nginx and so on. Each VM boots a full operating system with its own kernel, takes a minute to start, needs its own patching, and uses 500 MB of RAM before the app even starts. Most sit at 5% CPU.', 'They hear that containers are “lightweight VMs”. That phrase is misleading, and the difference matters for performance, density and security.'],
      c: ['key', 'A VM virtualises hardware. A container virtualises the operating system’s view for a process.'],
      show: ['hw', 'hv', 'vm1', 'vm2', 'note'], o: { note: { t: 'Each VM: own kernel, own OS, boots in ~45 s, ~500 MB base RAM' } }, m: ['!45 s', '!~500 MB each', '!8 per host', 'strong'] },
    { tag: 'CONCEPT', n: 'VMs', h: 'Virtual machines: emulated hardware, separate kernels',
      p: ['A **hypervisor** (KVM, Hyper-V, Xen, VMware) presents virtual CPUs, memory, disks and network cards to each VM. Each VM runs a complete guest operating system, kernel included, that believes it owns the hardware. CPU virtualisation extensions make this fast, but every VM still boots and maintains a whole OS.', 'The benefit is a **strong boundary**: a guest kernel bug does not directly affect the host or other guests, and you can run different operating systems (Windows next to Linux) on one machine. Clouds sell VMs for exactly this reason.'],
      c: ['tip', 'Your “cloud server” is almost always a VM. Containers usually run *inside* VMs in production.'],
      f: [['hv', 'vm1', 'acc2', 'virtual HW'], ['hv', 'vm2', 'acc2', 'virtual HW']] },
    { tag: 'CONCEPT', n: 'Containers', h: 'Containers: ordinary processes, restricted views',
      p: ['A container has no kernel of its own. It is a normal process on the host kernel, started with restrictions: **namespaces** limit what it can see, **cgroups** limit what it can use, and further features (capabilities, seccomp, a separate root filesystem) limit what it can do. No boot: starting a container is roughly as fast as starting the program itself.', 'Because there is no guest OS, the overhead is tiny: an idle container costs about the memory of its process. One host can run dozens or hundreds of containers where it could run a handful of VMs.'],
      c: ['key', 'Container = process + namespaces (view) + cgroups (budget) + restricted privileges.'],
      show: ['hw', 'hk', 'c', 'note'], o: { note: { t: 'No guest kernel. Starting a container ≈ starting a process.' } }, f: [['hk', 'c', 'good', 'isolate']], d: ['+ No guest OS to boot or patch per service'], m: ['+<1 s', '+~process size', '+dozens', 'weaker'] },
    { tag: 'CONCEPT', n: 'Namespaces', h: 'Namespaces: each container’s private view',
      p: ['Linux has several namespace types, and Docker gives each container its own: **pid** (it sees its own process tree, starting at PID 1), **net** (its own interfaces, IP, ports and routing table), **mnt** (its own mount table and root filesystem), **uts** (own hostname), **ipc** (own shared memory), and optionally **user** (UID 0 inside can map to an unprivileged UID outside).', 'That is why `ps aux` inside a container shows only a couple of processes, and why two containers can both listen on port 80: each has its own network namespace. You can try namespaces without Docker: `sudo unshare --pid --fork --mount-proc bash` then `ps aux`.'],
      c: ['tip', '`lsns` lists namespaces on the host; `nsenter -t <pid> -n ip addr` enters a container’s network namespace.'],
      o: { c: { c: ['api: pid ns · net ns 172.18.0.3', 'redis: pid ns · net ns 172.18.0.4', 'nginx: :80 in its own net ns'] }, note: { t: 'pid · net · mnt · uts · ipc · user namespaces' } } },
    { tag: 'CONCEPT', n: 'cgroups', h: 'cgroups: each container’s budget',
      p: ['**Control groups** account for and limit CPU, memory, I/O and number of processes for a group of processes. `docker run --memory 512m --cpus 1.5 --pids-limit 200` writes those limits into the container’s cgroup. Exceed the memory limit and the kernel OOM-kills processes in *that* container, not your database next door.', 'Without limits, a container can use all of the host’s CPU and memory. `docker stats` shows live usage per container, read straight from the cgroups. systemd uses exactly the same mechanism for services (Module 03).'],
      c: ['key', 'Namespaces hide; cgroups limit. You need both for well-behaved neighbours.'],
      o: { hk: { sub: 'cgroup api: mem 512M · cpu 1.5' }, note: { t: 'docker run --memory 512m --cpus 1.5 --pids-limit 200 …' } } },
    { tag: 'SOLUTION', n: 'See from host', h: 'Seeing a container from the host',
      p: ['Run `docker run -d --name web nginx`, then on the host `ps -ef | grep nginx`: there are the nginx processes, with ordinary host PIDs. `docker top web` shows the same. `docker inspect -f "{{.State.Pid}}" web` gives the host PID of the container’s PID 1, and `/proc/<pid>/root` is its filesystem.', 'This demystifies containers completely. There is no black box, just processes you can inspect, trace and limit with every Linux tool you already know.'],
      c: ['tip', 'Debugging tip: host tools like `strace -p`, `nsenter` and `top` work on container processes too.'],
      o: { note: { t: 'host$ ps -ef | grep nginx → root 23101 … nginx: master process' } } },
    { tag: 'CASE', n: 'Security', h: 'Case: the security trade-off',
      p: ['All containers share one kernel. A kernel vulnerability or a badly configured container (privileged mode, the Docker socket mounted, running as root with extra capabilities) can let a process escape to the host. VM boundaries are much harder to cross.', 'So for untrusted code (customer workloads, CI jobs from strangers), platforms add a VM-like layer: gVisor, Kata Containers, or Firecracker microVMs, which give each container its own lightweight kernel. For your own services, hardened containers inside a VM per environment is the common, sensible middle.'],
      c: ['warn', 'Containers are isolation, not a sandbox for hostile code. Use microVMs or separate VMs for untrusted workloads.'],
      show: ['hw', 'hv', 'vm1', 'hk', 'c', 'note'], o: { vm1: { l: 'VM: prod', sub: 'runs Docker' }, note: { t: 'Typical: cloud VM per environment → containers inside it' } }, m: ['<1 s', '~process size', 'dozens', 'medium (VM + containers)'] },
    { tag: 'CASE', n: 'Choosing', h: 'Case: when to use which',
      p: ['Use **containers** to package and run your services, for dev/prod parity, and when you want fast start-up and high density. Use **VMs** for different OS kernels, strong tenant isolation, stateful legacy systems that expect a full OS, and as the host for container runtimes. Most production setups are both: VMs from the cloud, containers on top, orchestrated by Compose or Kubernetes.', 'On Docker Desktop (macOS/Windows) you are already using both: a small Linux VM provides the kernel that your containers share.'],
      c: ['tip', 'The question is rarely “container or VM?” but “which boundary does this workload need?”.'],
      o: { note: { t: 'Containers: package + density · VMs: kernel boundary + other OSes' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: containers vs VMs',
      table: [['', 'Virtual machine', 'Container'], ['Kernel', 'Own guest kernel', 'Shares host kernel'], ['Start', 'Tens of seconds', 'Milliseconds–seconds'], ['Overhead', 'Full OS (hundreds of MB)', 'About the process itself'], ['Isolation', 'Hardware virtualisation (strong)', 'Namespaces + cgroups (weaker)'], ['Other OS', 'Yes (Windows, BSD…)', 'Same kernel family only'], ['Typical use', 'Hosts, tenants, legacy', 'Packaging and running services']],
      c: ['tip', 'Next: what is inside an image, and why images are built from layers.'],
      show: ['hw', 'hv', 'vm1', 'vm2', 'hk', 'c', 'note'], o: { vm1: { l: 'VM: guest kernel', sub: 'full OS · 512 MB+' }, note: { t: 'VMs isolate kernels; containers isolate processes.' } }, f: [['hv', 'vm1', 'acc2'], ['hv', 'vm2', 'acc2'], ['hk', 'c', 'good']], m: ['<1 s', '~process size', 'dozens', 'choose per workload'] },
  ],
  code: { title: 'BASH', src: `# A container is just a process on the host
docker run -d --name web nginx:1.27
docker top web
ps -ef | grep "nginx: master"
PID=$(docker inspect -f '{{.State.Pid}}' web)
sudo ls /proc/$PID/ns                 # its namespaces
sudo nsenter -t $PID -n ip addr       # its network namespace
sudo ls /proc/$PID/root/etc/nginx     # its root filesystem

# Namespaces without Docker
sudo unshare --pid --fork --mount-proc bash -c 'ps aux'

# cgroup limits
docker run -d --name capped --memory 256m --cpus 0.5 --pids-limit 100 nginx:1.27
docker stats --no-stream capped
cat /sys/fs/cgroup/system.slice/docker-$(docker inspect -f '{{.Id}}' capped).scope/memory.max

docker rm -f web capped` },
  quiz: [
    ['What do namespaces control?', ['How much CPU a process may use', 'What a process can see (PIDs, network, mounts…)', 'Which kernel runs'], 1, 'cgroups control usage.'],
    ['Why does a container start so much faster than a VM?', ['Smaller disk', 'There is no guest OS kernel to boot', 'It skips networking'], 1, 'It is just a process with restrictions.'],
    ['Best choice for running untrusted customer code?', ['Plain containers', 'MicroVMs/gVisor or separate VMs', 'Privileged containers'], 1, 'Shared-kernel isolation is weaker.'],
  ],
},

'images-layers': {
  min: 14,
  learn: ['Explain image layers and the union filesystem', 'Understand copy-on-write in the container layer', 'Read tags vs immutable digests', 'Pull, inspect and list images and their history', 'Know how registries share layers efficiently', 'Choose tags safely (never rely on latest)'],
  met: ['Download size', 'Disk used', 'Pull time', 'Reproducible'],
  nodes: {
    l1: { x: 260, y: 420, l: 'Layer 1: debian bookworm-slim', i: 'layers', sub: '74 MB', w: 340 },
    l2: { x: 260, y: 330, l: 'Layer 2: python 3.12', i: 'layers', sub: '48 MB', w: 340 },
    l3: { x: 260, y: 240, l: 'Layer 3: pip install deps', i: 'layers', sub: '61 MB', w: 340 },
    l4: { x: 260, y: 150, l: 'Layer 4: COPY app code', i: 'code', sub: '1.2 MB', w: 340 },
    rw: { x: 260, y: 60, l: 'Container layer (writable)', i: 'doc', sub: 'per container · copy-on-write', w: 340 },
    reg: { x: 760, y: 150, l: 'Registry', i: 'globe', sub: 'ghcr.io/acme/orders-api', w: 230 },
    tag: { k: 'text', x: 760, y: 340, w: 320, l: 'TAG → DIGEST', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Big pulls', h: 'Every deploy downloads 190 MB, or does it?',
      p: ['The orders-api image is 190 MB. Ravi worries: ten deploys a day to three servers is 5.7 GB of downloads, and every container would need its own 190 MB copy on disk. Then he notices that after the first deploy, `docker pull` finishes in two seconds and prints “Already exists” for most of the image.', 'The reason is the most important idea in Docker’s design: images are made of **layers**, and layers are shared, cached and reused everywhere.'],
      c: ['key', 'Understanding layers explains image size, pull speed, build caching and why ordering in Dockerfiles matters.'],
      show: ['l1', 'l2', 'l3', 'l4', 'tag'], o: { tag: { t: 'orders-api:1.4 = 4 layers, 184 MB total' } }, m: ['!190 MB?', '!190 MB × containers?', '?', '?'] },
    { tag: 'CONCEPT', n: 'Layers', h: 'An image is a stack of read-only layers',
      p: ['Each filesystem-changing instruction in a Dockerfile (`FROM`, `RUN`, `COPY`, `ADD`) produces a **layer**: a tarball of the files it added, changed or deleted, compared with the layer below. The base image contributes its own layers (Debian’s userland), Python adds the interpreter, your `pip install` adds packages, and `COPY . .` adds your code.', 'At runtime a **union filesystem** (overlay2 on Linux) stacks them so the container sees one merged directory tree. Layers are identified by a hash of their content, so identical layers are stored once, no matter how many images use them.'],
      c: ['key', 'Layer = content-addressed diff. Same content, same hash, stored and downloaded once.'],
      o: { tag: { t: 'docker history orders-api:1.4 shows each layer and the instruction that made it' } }, f: [['l4', 'l3', 'acc2'], ['l3', 'l2', 'acc2'], ['l2', 'l1', 'acc2']] },
    { tag: 'CONCEPT', n: 'Copy-on-write', h: 'The container layer and copy-on-write',
      p: ['When a container starts, Docker adds a thin **writable layer** on top. Reads go down through the stack to whichever layer has the file. When the container modifies a file from a lower layer, the file is first copied up into the writable layer (**copy-on-write**) and changed there; the image layers never change. Deleting a lower file writes a “whiteout” marker.', 'So ten containers from one image share the 184 MB of image layers on disk and each adds only what it writes. And when a container is removed, its writable layer, and anything written to it, is gone. That is why data belongs in volumes.'],
      c: ['warn', 'Anything a container writes outside a volume disappears with the container. Never keep a database in the container layer.'],
      add: ['rw'], o: { rw: { sub: 'writes: /tmp/cache, edited /etc/app.conf (copied up)' } }, f: [['rw', 'l4', 'acc2', 'read through']], m: ['190 MB?', '+184 MB shared + KBs each', '?', '?'] },
    { tag: 'CONCEPT', n: 'Sharing', h: 'Why pulls are fast after the first one',
      p: ['`docker pull` downloads the image **manifest** (a list of layer digests), then fetches only the layers it does not already have. A code change only alters the last layer (1.2 MB), so each deploy downloads about a megabyte, not 190. Other images on the host built from `python:3.12-slim` share the Debian and Python layers too.', 'Registries do the same on push: `docker push` uploads only missing layers (“Layer already exists”), and can even mount layers across repositories without re-uploading.'],
      c: ['tip', 'Put rarely changing things (OS packages, dependencies) in early layers and frequently changing code last. The build cache lesson builds on this.'],
      add: ['reg'], o: { l1: { s: 'good', sub: '74 MB · Already exists' }, l2: { s: 'good', sub: '48 MB · Already exists' }, l3: { s: 'good', sub: '61 MB · Already exists' }, l4: { s: 'acc2', sub: '1.2 MB · Pull complete' } }, f: [['reg', 'l4', 'good', 'only new layer']], d: ['+ Deploy downloads ~1 MB instead of 184 MB'], m: ['+1.2 MB', '184 MB shared', '+2 s', '?'] },
    { tag: 'CONCEPT', n: 'Names', h: 'Image names, tags and digests',
      p: ['A full image reference is `registry/namespace/repository:tag`, e.g. `ghcr.io/acme/orders-api:1.4`. Docker Hub is the default registry, so `nginx:1.27` means `docker.io/library/nginx:1.27`. A **tag** is a movable label: the publisher can point `1.4`, `1` or `latest` at a new image at any time.', 'A **digest** (`@sha256:9f86d0…`) is the hash of the image manifest: immutable and unique. `orders-api@sha256:9f86…` will always mean exactly those bytes, forever. `docker images --digests` and `docker inspect` show them.'],
      c: ['key', 'Tags are pointers that can move. Digests are content hashes that cannot.'],
      o: { tag: { t: 'orders-api:1.4 → sha256:9f86d081…\norders-api:latest → sha256:9f86d081… (today)' } } },
    { tag: 'PROBLEM', n: 'latest', h: 'The trouble with :latest',
      p: ['`latest` is just a default tag name, not “the newest version”. It moves whenever someone pushes without a tag. A compose file with `image: postgres:latest` silently jumped from Postgres 16 to 17 on a server rebuild, and the old data directory refused to start with the new major version.', 'The same happens with base images: `FROM python:latest` can change the Python minor version or the Debian release underneath you between two builds of the same commit.'],
      c: ['warn', 'Never deploy `:latest`. Two runs of the “same” config can get different software.'],
      o: { tag: { t: 'postgres:latest → 16.4 (March) → 17.0 (Sept)\nFATAL: database files are incompatible with server' } }, m: ['1.2 MB', '184 MB shared', '2 s', '!no'] },
    { tag: 'SOLUTION', n: 'Pin', h: 'Pinning: specific tags, or digests',
      p: ['Use specific tags for dependencies: `postgres:16.4`, `python:3.12-slim-bookworm`. For maximum reproducibility pin the digest as well: `FROM python:3.12-slim-bookworm@sha256:…`. Tools like Renovate or Dependabot open pull requests when a newer digest is published, so you get updates deliberately and reviewed.', 'For your own images, tag every build uniquely (the git SHA, or a release version) and deploy that tag or its digest. Lesson “Registries & Tagging” in Module 09 goes deeper.'],
      c: ['tip', 'Pin exact versions; let a bot propose upgrades. Reproducible and up to date.'],
      o: { tag: { t: 'FROM python:3.12-slim-bookworm@sha256:3c1f…\nimage: ghcr.io/acme/orders-api:1.4.2' } }, d: ['+ Builds and deploys reproducible', '- No more surprise upgrades from :latest'], m: ['1.2 MB', '184 MB shared', '2 s', '+yes'] },
    { tag: 'CASE', n: 'Hidden size', h: 'Case: deleted files still cost space',
      p: ['A Dockerfile downloads a 300 MB SDK in one `RUN`, and deletes it in the next `RUN`. The final image is still 300 MB larger: the first layer contains the file and the second just adds a whiteout hiding it. Layers only ever add.', 'Fix: create and delete within the same `RUN` (`RUN curl … && install … && rm …`), or better, use a multi-stage build so build-time files never reach the final image. `docker history` and the tool `dive` show exactly which layer is heavy.'],
      c: ['key', 'You cannot shrink an image by deleting files in a later layer.'],
      o: { tag: { t: 'RUN curl -o sdk.tgz …   (+300 MB)\nRUN rm sdk.tgz           (+0 B, still 300 MB)' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: images and layers',
      table: [['Concept', 'Remember'], ['Layer', 'Content-addressed diff from one instruction'], ['Union FS', 'overlay2 merges layers into one view'], ['Container layer', 'Writable, copy-on-write, deleted with container'], ['Sharing', 'Layers stored and pulled once per host'], ['Tag', 'Movable pointer (1.4, latest)'], ['Digest', '@sha256:… immutable'], ['Avoid', ':latest in Dockerfiles and deployments'], ['Inspect', 'docker history, docker inspect, dive']],
      c: ['tip', 'Next: running containers properly: ports, environment variables, logs and exec.'],
      show: ['l1', 'l2', 'l3', 'l4', 'rw', 'reg', 'tag'], o: { l1: { s: '', sub: '74 MB' }, l2: { s: '', sub: '48 MB' }, l3: { s: '', sub: '61 MB' }, l4: { s: '', sub: '1.2 MB' }, tag: { t: 'Layers shared, tags pinned, digests for certainty.' } }, f: [['reg', 'l4', 'good']], m: ['1.2 MB', '184 MB shared', '2 s', 'yes'] },
  ],
  code: { title: 'BASH', src: `docker pull python:3.12-slim-bookworm
docker images --digests python
docker history python:3.12-slim-bookworm      # layers + sizes
docker inspect -f '{{json .RootFS.Layers}}' python:3.12-slim-bookworm
docker manifest inspect python:3.12-slim-bookworm | head -30

# Pin a digest
DIGEST=$(docker inspect -f '{{index .RepoDigests 0}}' python:3.12-slim-bookworm)
echo "FROM $DIGEST"

# See copy-on-write in action
docker run -d --name cow nginx:1.27
docker exec cow sh -c 'echo hi > /usr/share/nginx/html/new.html'
docker diff cow                               # A = added, C = changed
docker rm -f cow                              # ...and it is gone

# Where is my disk going?
docker system df -v
# dive orders-api:1.4                          # interactive layer explorer` },
  quiz: [
    ['A code-only change is deployed. What gets downloaded?', ['The whole image', 'Only the changed layer(s)', 'Nothing'], 1, 'Other layers already exist on the host.'],
    ['Which reference is immutable?', ['orders-api:latest', 'orders-api:1.4', 'orders-api@sha256:9f86…'], 2, 'Digests are content hashes.'],
    ['RUN download big file; next RUN rm it. Image size?', ['Back to original', 'Still includes the big file', 'Smaller than before'], 1, 'Layers only add; delete in the same RUN.'],
  ],
},

'docker-run': {
  min: 14,
  learn: ['Read and write docker run commands confidently', 'Publish ports and understand host:container mapping', 'Pass configuration with -e and --env-file', 'Read logs and run commands inside with exec', 'Name, label and limit containers', 'Know the flags you will use daily'],
  met: ['Reachable at', 'Config source', 'Logs', 'Limits'],
  nodes: {
    you: { k: 'user', x: 100, y: 230, l: 'You', sub: 'docker CLI' },
    host: { x: 360, y: 230, l: 'Host :8080', i: 'server', sub: 'published port', w: 180 },
    ctr: { x: 640, y: 230, l: 'container api', i: 'layers', sub: 'listens 0.0.0.0:8000', w: 210 },
    env: { k: 'doc', x: 640, y: 80, l: 'Environment', i: 'key', sub: 'DATABASE_URL, LOG_LEVEL', w: 230 },
    logs: { x: 640, y: 400, l: 'stdout / stderr', i: 'doc', sub: 'docker logs', w: 200 },
    cmd: { k: 'text', x: 360, y: 440, w: 360, l: 'COMMAND', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'It runs, but', h: 'The container runs, but nothing can reach it',
      p: ['Asha runs `docker run orders-api:1.4`. The terminal fills with uvicorn logs saying it is listening on port 8000, but `curl localhost:8000` from her laptop says “connection refused”. Ctrl+C stops the container. When she runs it again, it crashes because `DATABASE_URL` is not set.', '`docker run` has many flags, but about a dozen cover nearly everything. This lesson builds up a realistic command one flag at a time, explaining what each does.'],
      c: ['key', 'A container is isolated by default: no published ports, no host files, only the environment you pass.'],
      show: ['you', 'ctr', 'cmd'], o: { ctr: { s: 'bad', sub: 'listening, but unreachable' }, cmd: { t: 'docker run orders-api:1.4' } }, f: [['you', 'ctr', 'bad', 'curl :8000 refused']], m: ['!nowhere', '!none (crash)', 'terminal only', 'none'] },
    { tag: 'SOLUTION', n: 'Detach & name', h: '-d, --name and --rm',
      p: ['`-d` (detached) runs the container in the background and prints its ID. `--name api` gives it a stable name so you can say `docker logs api` instead of copying IDs; names must be unique, so the second `docker run --name api` fails until the first is removed. `--rm` removes the container automatically when it exits: ideal for one-off tasks, not for long-running services you may want to inspect after a crash.', '`-it` is the opposite of `-d`: an interactive terminal, for shells and REPLs (`docker run --rm -it python:3.12 python`).'],
      c: ['tip', 'Services: `-d --name`. One-off commands: `--rm`. Shells: `--rm -it`.'],
      o: { cmd: { t: 'docker run -d --name api orders-api:1.4' } } },
    { tag: 'SOLUTION', n: 'Ports', h: '-p: publishing ports host:container',
      p: ['The container has its own network namespace, so its port 8000 is not the host’s port 8000. `-p 8080:8000` asks Docker to forward the host’s port 8080 to the container’s 8000. The format is **host:container**; mixing up the order is the most common mistake. `-p 127.0.0.1:8080:8000` publishes on loopback only, which is what you want unless the port must be public.', 'Inside the container, the app must listen on `0.0.0.0`, not `127.0.0.1`, otherwise the forwarded traffic, which arrives on the container’s `eth0`, finds nothing listening. `docker port api` shows the mappings.'],
      c: ['key', '-p HOST:CONTAINER. App inside binds 0.0.0.0. Publish to 127.0.0.1 unless it must be public.'],
      add: ['host'], o: { ctr: { s: 'good', sub: 'listens 0.0.0.0:8000' }, cmd: { t: 'docker run -d --name api -p 127.0.0.1:8080:8000 orders-api:1.4' } }, f: [['you', 'host', 'acc2', 'curl :8080'], ['host', 'ctr', 'good', '→ :8000']], d: ['+ API reachable at localhost:8080'], m: ['+localhost:8080', 'none (crash)', 'terminal only', 'none'] },
    { tag: 'SOLUTION', n: 'Environment', h: '-e and --env-file: configuration',
      p: ['Images should be configurable without rebuilding. `-e DATABASE_URL=postgres://…` sets one variable; `-e LOG_LEVEL` without a value copies it from your shell. `--env-file .env` loads many from a file (one `KEY=value` per line, no quotes processing, no `export`).', 'The image can define defaults with `ENV` in the Dockerfile, and `-e` overrides them. Be aware that environment variables are visible to anyone who can run `docker inspect` on the host, so they are convenient for configuration but not the strongest protection for secrets (Module 07 compares options).'],
      c: ['warn', 'Keep `.env` files out of git and out of images (add to .gitignore and .dockerignore).'],
      add: ['env'], o: { cmd: { t: 'docker run -d --name api -p 127.0.0.1:8080:8000 \\\n  --env-file ./api.env -e LOG_LEVEL=debug orders-api:1.4' } }, f: [['env', 'ctr', 'acc2', 'env vars'], ['you', 'host', 'acc2'], ['host', 'ctr', 'good']], m: ['localhost:8080', '+api.env + -e', 'terminal only', 'none'] },
    { tag: 'SOLUTION', n: 'Logs', h: 'docker logs: reading output',
      p: ['Containers should log to stdout/stderr; Docker captures it. `docker logs api` prints everything so far, `-f` follows, `--since 10m` limits the window, `--tail 100` shows the end, and `-t` adds timestamps. `docker logs` works even after the container has crashed (as long as it has not been removed), which is why `--rm` is a poor choice for services.', 'If `docker logs` is empty but the app “should” be logging, it is probably writing to a file inside the container. Configure it to log to stdout, or symlink the file to `/dev/stdout` as the official nginx image does.'],
      c: ['tip', '`docker logs -f --since 5m api 2>&1 | grep -i error` is the first command to run when something misbehaves.'],
      add: ['logs'], o: { logs: { sub: 'INFO Uvicorn running on http://0.0.0.0:8000' } }, f: [['ctr', 'logs', 'acc2', 'stdout'], ['host', 'ctr', 'good']], m: ['localhost:8080', 'api.env + -e', '+docker logs', 'none'] },
    { tag: 'SOLUTION', n: 'exec', h: 'docker exec: running commands inside',
      p: ['`docker exec -it api sh` (or `bash` if the image has it) opens a shell inside the running container, in the same namespaces as the app. Useful for one-off checks: `docker exec api env`, `docker exec api python -c "import app; print(app.__version__)"`, `docker exec -it db psql -U postgres`.', 'Run one-off administrative tasks the same way, e.g. database migrations: `docker exec api alembic upgrade head`, or in a fresh container: `docker run --rm --env-file api.env orders-api:1.4 alembic upgrade head`.'],
      c: ['warn', 'Changes made via exec live only in that container’s writable layer and vanish when it is replaced. Fix things in the image or config, not by hand.'],
      o: { cmd: { t: 'docker exec -it api sh\n/app $ env | grep DATABASE' } }, f: [['you', 'ctr', 'acc2', 'exec sh']] },
    { tag: 'SOLUTION', n: 'Limits & restart', h: 'Limits, restart policy and labels',
      p: ['Production-ish containers should be bounded and self-healing: `--memory 512m --cpus 1` caps resources; `--restart unless-stopped` restarts the container if it crashes or the host reboots (but not if you stopped it deliberately). `--label team=orders` attaches metadata you can filter on (`docker ps --filter label=team=orders`).', 'Also useful: `--user 10001:10001` to run as a non-root user, `--read-only` with `--tmpfs /tmp` for an immutable root filesystem, and `--init` to add a tiny init process that forwards signals and reaps zombies.'],
      c: ['tip', 'Write long commands one flag per line with `\\`. Better yet, move them into a compose file (Module 08).'],
      o: { ctr: { sub: '512 MB · 1 CPU · restart unless-stopped' }, cmd: { t: 'docker run -d --name api --restart unless-stopped \\\n  --memory 512m --cpus 1 --init --user 10001 \\\n  -p 127.0.0.1:8080:8000 --env-file api.env orders-api:1.4' } }, d: ['+ Restarts after crashes and reboots', '+ Bounded CPU and memory'], m: ['localhost:8080', 'api.env + -e', 'docker logs', '+512 MB · 1 CPU'] },
    { tag: 'CASE', n: 'Anatomy', h: 'Case: reading someone else’s docker run',
      p: ['When you meet a command in documentation, read it in three parts: **flags for Docker** (everything before the image name), the **image** reference, and **arguments for the container** (everything after the image, which replace the image’s default `CMD`). In `docker run --rm -v "$PWD":/data alpine ls -la /data`, Docker gets `--rm -v …`, the image is `alpine`, and the container runs `ls -la /data`.', 'Flags after the image name are passed to the program, not to Docker. `docker run alpine -d` tries to run a command called `-d`.'],
      c: ['key', 'docker run [docker flags] IMAGE [command and args for the container].'],
      o: { cmd: { t: 'docker run --rm -v "$PWD":/data   alpine   ls -la /data\n└──── docker flags ────┘ └image┘ └─ container command ─┘' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: docker run',
      table: [['Flag', 'Meaning'], ['-d / -it / --rm', 'Background / interactive / auto-remove'], ['--name api', 'Stable name'], ['-p 127.0.0.1:8080:8000', 'Publish host:container'], ['-e K=V, --env-file f', 'Configuration'], ['-v src:dst', 'Mount data (next module)'], ['--restart unless-stopped', 'Self-heal'], ['--memory, --cpus', 'Limits'], ['--user, --read-only, --init', 'Safer defaults'], ['docker logs -f / exec -it', 'Observe / get inside']],
      c: ['tip', 'Next: what happens over a container’s life, from create to remove.'],
      o: { cmd: { t: 'flags → image → command' } }, f: [['you', 'host', 'acc2'], ['host', 'ctr', 'good'], ['env', 'ctr', 'acc2'], ['ctr', 'logs', 'acc2']], m: ['localhost:8080', 'api.env + -e', 'docker logs', '512 MB · 1 CPU'] },
  ],
  code: { title: 'BASH', src: `docker run -d --name api \\
  --restart unless-stopped \\
  -p 127.0.0.1:8080:8000 \\
  --env-file ./api.env \\
  -e LOG_LEVEL=info \\
  --memory 512m --cpus 1 \\
  --init --user 10001:10001 \\
  --label team=orders \\
  ghcr.io/acme/orders-api:1.4

curl -s localhost:8080/health
docker ps --filter label=team=orders
docker port api
docker logs -f --since 10m api
docker exec -it api sh
docker exec api env | sort

# One-off task in a fresh container
docker run --rm --env-file ./api.env ghcr.io/acme/orders-api:1.4 alembic upgrade head

# api.env  (never commit this)
# DATABASE_URL=postgresql://orders:secret@db:5432/orders
# LOG_LEVEL=info` },
  quiz: [
    ['In -p 8080:8000, which number is the container port?', ['8080', '8000', 'Both'], 1, 'Format is host:container.'],
    ['The app inside listens on 127.0.0.1:8000 and -p fails. Fix?', ['Use a different host port', 'Make the app listen on 0.0.0.0', 'Add --rm'], 1, 'Published traffic arrives on the container’s eth0.'],
    ['docker run alpine -d does what?', ['Runs alpine detached', 'Tries to run a command named -d inside the container', 'Errors in Docker'], 1, 'Arguments after the image go to the container.'],
  ],
},

'container-lifecycle': {
  min: 13,
  learn: ['Walk through create, start, stop, kill, restart and remove', 'Know what docker stop does with signals and timeouts', 'Choose a restart policy', 'Read exit codes (0, 1, 137, 143)', 'Inspect state with docker ps -a and inspect', 'Clean up containers, images and build cache safely'],
  met: ['State', 'Exit code', 'Restarts', 'Disk reclaimed'],
  nodes: {
    created: { x: 100, y: 120, l: 'created', i: 'doc', w: 140 },
    running: { x: 370, y: 120, l: 'running', i: 'play', w: 140 },
    paused: { x: 370, y: 300, l: 'paused', i: 'clock', w: 140 },
    exited: { x: 640, y: 120, l: 'exited', i: 'x', w: 140 },
    removed: { x: 880, y: 120, l: 'removed', i: 'cut', w: 140 },
    info: { k: 'text', x: 700, y: 360, w: 400, l: 'STATE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Pile-up', h: '214 stopped containers and a full disk',
      p: ['Ravi’s build server runs `docker run` for every test job without `--rm`. Three months later `docker ps -a` lists 214 exited containers, 60 dangling images and 18 GB of build cache, and the disk is 97% full. Meanwhile, a production container has been in a crash-restart loop for two hours and nobody noticed, because `docker ps` showed it as “Up 3 seconds” each time someone looked.', 'Every container moves through a small set of states. Knowing them, and what moves a container between them, makes both problems obvious.'],
      c: ['key', 'Containers are created, run, exit and are removed. Each step is explicit unless you ask Docker to automate it.'],
      show: ['created', 'running', 'exited', 'removed', 'info'], o: { exited: { s: 'bad', sub: '214 containers' }, info: { t: 'docker ps -a | wc -l → 215\ndocker system df → 18 GB build cache' } }, f: [], m: ['!214 exited', '—', '!loop unseen', '0'] },
    { tag: 'CONCEPT', n: 'States', h: 'The states and the commands between them',
      p: ['`docker create` prepares a container (filesystem, config) without starting it: state **created**. `docker start` runs its main process: **running**. When that process ends, for any reason, the container becomes **exited**, keeping its writable layer, logs and exit code. `docker rm` deletes it: **removed**. `docker run` is simply create + start (+ attach).', '`docker pause` freezes all processes with the cgroup freezer (**paused**), `unpause` resumes them; it is rarely needed. `docker restart` is stop + start. The key insight: a container lives exactly as long as its main process (PID 1).'],
      c: ['key', 'Main process exits → container exits. Keep the main process in the foreground.'],
      add: ['paused'], o: { exited: { s: '', sub: '' }, info: { t: 'run = create + start · container lives as long as PID 1' } }, f: [['created', 'running', 'acc2', 'start'], ['running', 'exited', 'acc2', 'process ends'], ['exited', 'removed', 'acc2', 'rm'], ['running', 'paused', 'acc2', 'pause']] },
    { tag: 'CONCEPT', n: 'docker stop', h: 'docker stop: SIGTERM, wait, SIGKILL',
      p: ['`docker stop api` sends the image’s stop signal (SIGTERM by default) to PID 1, waits up to 10 seconds (`-t 30` to change, or `--stop-timeout` at run time), then sends SIGKILL. This is the same graceful pattern you used with systemd. `docker kill` sends SIGKILL immediately (or another signal with `-s`).', 'If `docker stop` always takes the full 10 seconds, your app is not receiving or not handling SIGTERM: probably shell-form `CMD`, or an app that ignores signals as PID 1. Fix it with exec-form `CMD ["…"]`, `--init`, or a signal handler.'],
      c: ['tip', 'Exit code 143 = 128 + 15 (stopped by SIGTERM, handled poorly). 137 = 128 + 9 (SIGKILL or OOM).'],
      o: { info: { t: 'docker stop -t 20 api → SIGTERM … (20 s) … SIGKILL' } }, f: [['running', 'exited', 'acc2', 'stop: TERM → KILL']] },
    { tag: 'CONCEPT', n: 'Exit codes', h: 'Reading exit codes',
      p: ['`docker ps -a` shows `Exited (0)`, `Exited (1)` and so on; `docker inspect -f "{{.State.ExitCode}} {{.State.OOMKilled}}" api` gives details. **0**: finished successfully. **1** (or other small numbers): the app reported an error, read its logs. **137**: killed by SIGKILL, often the memory limit (`OOMKilled: true`) or a stop timeout. **143**: terminated by SIGTERM. **125–127**: Docker or the command itself failed to start (bad flag, command not found, not executable).', 'The crash-looping production container exits with 1 every time: its logs show a missing environment variable after a config change.'],
      c: ['key', '0 ok · 1 app error · 137 killed/OOM · 143 SIGTERM · 125–127 failed to start.'],
      o: { exited: { s: 'bad', sub: 'api: Exited (1)' }, info: { t: 'docker logs api → KeyError: "PAYMENT_API_KEY"' } }, m: ['crash loop', '!1', '!412 restarts', '0'] },
    { tag: 'SOLUTION', n: 'Restart policy', h: 'Restart policies',
      p: ['`--restart no` (default) never restarts. `on-failure[:5]` restarts only on non-zero exits, optionally at most 5 times. `unless-stopped` restarts on any exit and after daemon or host restarts, unless you explicitly stopped it. `always` is similar but also restarts containers you stopped once the daemon restarts.', 'Docker waits increasingly longer between restarts (backoff starting at 100 ms, doubling). A crash loop is visible in `docker ps` as a recent “Up” time and in `docker inspect -f "{{.RestartCount}}"`. Alert on restart counts, not just on “container is running”.'],
      c: ['warn', 'A restart policy hides crashes from casual inspection. Monitor RestartCount and exit codes.'],
      o: { running: { sub: 'unless-stopped' }, info: { t: 'docker inspect -f "{{.RestartCount}}" api → 412' } }, f: [['exited', 'running', 'bad', 'restart (backoff)']] },
    { tag: 'SOLUTION', n: 'Fix loop', h: 'Fixing the crash loop',
      p: ['The fix is configuration, not a restart: add `PAYMENT_API_KEY` to the env file, then **recreate** the container. Environment variables, ports and mounts are fixed at create time; `docker restart` reuses the old config. So: `docker rm -f api` and `docker run …` again (Compose does this for you with `docker compose up -d`, recreating only changed services).', 'After the fix, the container stays up and RestartCount stays at 0. Add an alert for RestartCount > 3 in 10 minutes so the next loop is noticed in minutes, not hours.'],
      c: ['key', 'Config changes need a new container. Restarting an old one keeps the old config.'],
      o: { exited: { s: '', sub: '' }, running: { s: 'good', sub: 'api · restarts 0' }, info: { t: 'docker rm -f api && docker run … --env-file api.env (fixed)' } }, f: [['created', 'running', 'good', 'new container']], d: ['+ Container recreated with corrected config', '+ Alert on restart count'], m: ['+running', '+0', '+0', '0'] },
    { tag: 'SOLUTION', n: 'Cleanup', h: 'Cleaning up safely',
      p: ['`docker container prune` removes all stopped containers. `docker image prune` removes dangling images (untagged leftovers from rebuilds); add `-a` to remove every image not used by a container. `docker builder prune` clears build cache, and `docker volume prune` removes unused volumes, **including data you may want**, so run it deliberately.', '`docker system prune` combines containers, networks, dangling images and cache. On CI machines schedule it, e.g. `docker system prune -af --filter "until=72h"` nightly, and use `--rm` for test containers so they never pile up.'],
      c: ['warn', 'Never run `docker volume prune` (or `system prune --volumes`) on a server without checking what the volumes hold.'],
      o: { exited: { sub: '0' }, info: { t: 'docker system prune -af --filter until=72h\nTotal reclaimed space: 21.4GB' } }, f: [['exited', 'removed', 'good', 'prune']], m: ['running', '0', '0', '+21.4 GB'] },
    { tag: 'CASE', n: 'Inspect', h: 'Case: docker inspect is the source of truth',
      p: ['`docker inspect api` returns JSON describing everything: state, exit code, OOM flag, restart count, start time, the full config (env, command, user), mounts, networks and IP addresses, health status. Use Go templates to extract one field (`-f "{{.NetworkSettings.Networks}}"`) or pipe to `jq`.', 'When documentation, memory and reality disagree, inspect shows reality. It answers “which image digest is this container actually running?” instantly: `docker inspect -f "{{.Image}}" api`.'],
      c: ['tip', '`docker events` streams start, die, oom and health events live; great for watching a crash loop.'],
      o: { info: { t: 'docker inspect api | jq ".[0].State"\n{ "Status": "running", "OOMKilled": false, "ExitCode": 0 }' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: container lifecycle',
      table: [['Command', 'Effect'], ['create / start / run', 'Prepare / start / both'], ['stop', 'SIGTERM, wait (10 s), SIGKILL'], ['kill', 'SIGKILL now'], ['restart', 'stop + start, same config'], ['rm (-f)', 'Delete (force: kill first)'], ['--restart', 'no · on-failure · unless-stopped · always'], ['Exit codes', '0, 1, 137 (KILL/OOM), 143 (TERM)'], ['Cleanup', 'container/image/builder prune; volumes carefully']],
      c: ['tip', 'Module 05 complete. Next module: writing your own images with Dockerfiles.'],
      show: ['created', 'running', 'paused', 'exited', 'removed', 'info'], o: { running: { s: 'good', sub: 'unless-stopped' }, info: { t: 'Know the state, read the exit code, recreate on config change, prune regularly.' } }, f: [['created', 'running', 'acc2'], ['running', 'exited', 'acc2'], ['exited', 'removed', 'acc2']], m: ['running', '0', '0', '21.4 GB'] },
  ],
  code: { title: 'BASH', src: `docker create --name job alpine echo hello
docker start -a job                    # attach to see output
docker ps -a --filter name=job         # Exited (0)

docker run -d --name api --restart unless-stopped --stop-timeout 20 \\
  --env-file api.env ghcr.io/acme/orders-api:1.4
docker stop api                        # TERM, wait 20 s, KILL
docker inspect -f '{{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}' api
docker events --filter container=api   # live start/die/oom events

# Config changed? Recreate, don't restart
docker rm -f api
docker run -d --name api --restart unless-stopped --env-file api.env ghcr.io/acme/orders-api:1.4

# Cleanup
docker container prune -f
docker image prune -f
docker builder prune -f --filter until=72h
docker system df
# docker volume ls   (inspect before ever pruning volumes)` },
  quiz: [
    ['A container exits with 137. Likely cause?', ['Normal completion', 'Killed by SIGKILL, e.g. OOM or stop timeout', 'Command not found'], 1, '137 = 128 + 9.'],
    ['You changed the env file. How do you apply it?', ['docker restart api', 'Remove and recreate the container', 'docker exec export …'], 1, 'Config is fixed at create time.'],
    ['Which restart policy survives host reboots but respects a manual stop?', ['no', 'on-failure', 'unless-stopped'], 2, 'always would restart it anyway.'],
  ],
},
};
