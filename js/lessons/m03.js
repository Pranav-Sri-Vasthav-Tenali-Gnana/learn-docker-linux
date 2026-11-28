// Module 03 · Processes & Services (detailed)
export default {
'processes': {
  min: 13,
  learn: ['Explain what a process is: PID, parent, owner, state', 'List and filter processes with ps, pgrep and top', 'Run jobs in the background and detach them', 'Send signals with kill and know SIGTERM vs SIGKILL', 'Handle signals gracefully in your own programs', 'Understand why PID 1 is special in containers'],
  met: ['Process state', 'Signal sent', 'Requests dropped', 'Shutdown time'],
  nodes: {
    init: { x: 120, y: 90, l: 'PID 1 · systemd', i: 'gear', sub: 'parent of everything', w: 210 },
    sh: { x: 120, y: 250, l: 'bash (PID 4120)', i: 'code', sub: 'your shell', w: 200 },
    api: { x: 440, y: 250, l: 'api (PID 4188)', i: 'server', sub: 'uvicorn · 4 workers', w: 210 },
    w: { k: 'chips', x: 440, y: 400, w: 260, l: 'CHILDREN', c: ['worker 4190', 'worker 4191', 'worker 4192', 'worker 4193'] },
    kern: { x: 760, y: 120, l: 'Kernel', i: 'shield', sub: 'delivers signals', w: 180 },
    reqs: { x: 790, y: 330, l: 'In-flight requests', i: 'route', sub: '37 open', w: 210 },
    note: { k: 'text', x: 790, y: 460, w: 300, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Frozen API', h: 'The API is stuck and someone reaches for kill -9',
      p: ['A deploy is going out. Asha needs to stop the old API process so the new one can bind port 8000. She finds it with `ps aux | grep uvicorn` and runs `kill -9 4188`. The process vanishes instantly, and so do 37 requests that were in the middle of writing orders to the database.', 'Two customers end up with half-written orders and a payment with no order attached. Nothing was wrong with the process; it was killed in a way that gave it no chance to finish.', 'Understanding processes and signals turns “make it stop” into “ask it to stop cleanly, and only force it if it refuses”.'],
      c: ['warn', '`kill -9` is not a stop button. It is pulling the power cord on one program.'],
      show: ['sh', 'api', 'reqs', 'note'], o: { api: { s: 'bad' }, reqs: { s: 'bad', sub: '37 cut off mid-write' }, note: { t: 'kill -9 4188 → process gone instantly, no cleanup, no goodbye' } },
      f: [['sh', 'api', 'bad', 'SIGKILL'], ['api', 'reqs', 'bad', 'dropped']], m: ['!killed', '!SIGKILL (9)', '!37', '0 s'] },
    { tag: 'CONCEPT', n: 'What is a process', h: 'A process: a running program with an ID',
      p: ['When you run a program, the kernel creates a **process**: a copy of the program in memory with its own **PID**, a **parent PID** (PPID), an owner (UID), open files, environment variables and a current directory. Every process except PID 1 was started (forked) by another process, so they form a tree.', 'On a normal server, **PID 1** is systemd. Your SSH session spawned bash, bash spawned the API, and the API spawned four worker processes. `ps -ef --forest` or `pstree -p` draws that tree. Each process is in a state: running (R), sleeping (S, waiting for input), uninterruptible I/O wait (D), stopped (T) or zombie (Z, finished but not yet collected by its parent).'],
      c: ['key', 'Process = program + PID + parent + owner + resources. Signals and limits always target a PID.'],
      show: ['init', 'sh', 'api', 'w', 'note'], o: { api: { s: '' }, note: { t: 'ps -ef --forest: systemd → sshd → bash → uvicorn → 4 workers' } }, f: [['init', 'sh', 'acc2', 'fork'], ['sh', 'api', 'acc2', 'fork'], ['api', 'w', 'acc2', 'fork ×4']], m: ['running (S)', '—', '—', '—'] },
    { tag: 'SOLUTION', n: 'Finding them', h: 'Finding processes: ps, pgrep, top',
      p: ['`ps aux` lists every process with user, PID, CPU %, memory %, state and command. Filter by name with `pgrep -a uvicorn` (shows PIDs and command lines) instead of `ps | grep`, which also matches the grep itself. `ps -o pid,ppid,user,stat,etime,cmd -p 4188` prints exactly the columns you care about.', '`top` (or the friendlier `htop`) is live: press `P` to sort by CPU, `M` by memory, `k` to send a signal, `q` to quit. The header shows load average, total memory and swap. For “who is listening on port 8000?”, use `ss -ltnp | grep 8000` or `sudo lsof -i :8000`.'],
      c: ['tip', '`pgrep -f` matches the full command line, useful when the program name is just `python`.'],
      o: { note: { t: 'pgrep -a uvicorn → 4188 uvicorn app:app --workers 4' } }, f: [['sh', 'api', 'acc2', 'pgrep']] },
    { tag: 'CONCEPT', n: 'Signals', h: 'Signals: messages from the kernel to a process',
      p: ['A **signal** is a small asynchronous notification. `kill` is badly named: it sends any signal, default **SIGTERM (15)**, meaning “please terminate”. The process can catch it, finish current work, flush buffers, close database connections and exit. **SIGINT (2)** is what Ctrl+C sends. **SIGHUP (1)** traditionally means “reload your config”, used by nginx and many daemons.', '**SIGKILL (9)** and **SIGSTOP (19)** are special: they cannot be caught or ignored. The kernel simply removes or freezes the process. No cleanup code runs, no file is flushed, no connection is closed politely. That is why SIGKILL is the last resort.'],
      c: ['key', 'SIGTERM asks. SIGKILL forces. Always ask first and give the process time.'],
      add: ['kern'], o: { note: { t: '1 HUP reload · 2 INT Ctrl+C · 15 TERM please stop · 9 KILL force (cannot be caught)' } }, f: [['sh', 'kern', 'acc2', 'kill -TERM 4188'], ['kern', 'api', 'acc2', 'SIGTERM']] },
    { tag: 'SOLUTION', n: 'Graceful stop', h: 'Graceful shutdown with SIGTERM',
      p: ['Asha’s second attempt: `kill 4188` (SIGTERM). Uvicorn catches it, stops accepting new connections, lets in-flight requests finish, closes the database pool and exits within a few seconds. Zero requests are dropped.', 'The polite pattern used by systemd, Docker and Kubernetes alike: send SIGTERM, wait a grace period (systemd’s `TimeoutStopSec`, Docker’s default 10 s, Kubernetes 30 s), then send SIGKILL only if the process is still alive. You will see this exact sequence again in every container lesson.'],
      c: ['tip', 'In a script: `kill $PID; timeout 20 tail --pid=$PID -f /dev/null || kill -9 $PID`.'],
      o: { api: { s: 'good', sub: 'draining…' }, reqs: { s: 'good', sub: '37 → 0 finished normally' }, note: { t: 'SIGTERM → stop accepting → finish in-flight → close DB → exit 0' } }, f: [['kern', 'api', 'good', 'SIGTERM'], ['api', 'reqs', 'good', 'drain']], d: ['+ In-flight requests complete', '+ DB connections closed cleanly', '- SIGKILL no longer the first choice'], m: ['+exited (0)', '+SIGTERM (15)', '+0', '3 s'] },
    { tag: 'CONCEPT', n: 'Handling it', h: 'Making your own programs handle signals',
      p: ['Frameworks such as uvicorn, gunicorn, Node’s http server and Go’s `http.Server.Shutdown` support graceful shutdown, but only if the signal reaches them. Your own workers must also cooperate: a queue consumer should catch SIGTERM, finish the current job, acknowledge it and exit, instead of dying mid-job.', 'In Python: `signal.signal(signal.SIGTERM, handler)` sets a flag your loop checks. In Node: `process.on("SIGTERM", () => server.close(() => process.exit(0)))`. Test it: start the program, send `kill -TERM`, and check that work in progress completes.'],
      c: ['tip', 'Make graceful shutdown faster than the grace period. If cleanup takes 40 s and Docker waits 10 s, you still get killed.'],
      o: { note: { t: 'signal.signal(SIGTERM, lambda *_: stop.set())  → loop exits after current job' } } },
    { tag: 'SOLUTION', n: 'Jobs', h: 'Foreground, background and nohup',
      p: ['Run a long command in the background with `&`: `./import.sh &`. `jobs` lists background jobs, `fg %1` brings one back, Ctrl+Z suspends the foreground job (SIGTSTP) and `bg` resumes it in the background.', 'Background jobs still belong to your shell: when your SSH session drops, they get SIGHUP and usually die. `nohup ./import.sh > import.log 2>&1 &` ignores SIGHUP, and `tmux` or `screen` keep a whole session alive across disconnects. For anything that should run permanently, do not use any of these; write a systemd service (next lesson).'],
      c: ['key', 'tmux for long interactive work, systemd for services, never “nohup and hope” in production.'],
      o: { note: { t: 'cmd & · jobs · fg %1 · Ctrl+Z / bg · nohup · tmux new -s import' } }, f: [['sh', 'api', 'acc2', '& background']] },
    { tag: 'CASE', n: 'PID 1', h: 'Case: PID 1 in a container',
      p: ['Inside a container, your app is often **PID 1**. The kernel treats PID 1 specially: signals with no handler installed are ignored rather than killing it. So a program that never registered a SIGTERM handler ignores `docker stop`, Docker waits 10 seconds, then sends SIGKILL. Every deploy takes 10 extra seconds and drops work.', 'A second trap: `CMD python app.py` in shell form starts `/bin/sh -c "python app.py"`, so **sh** is PID 1 and it does not forward signals to Python. Use exec form (`CMD ["python", "app.py"]`), add a tiny init with `docker run --init` (tini), and make sure PID 1 also reaps zombie children.'],
      c: ['warn', 'If `docker stop` always takes exactly 10 seconds, your app is not receiving or handling SIGTERM.'],
      o: { init: { l: 'PID 1 · your app', sub: 'in a container', s: 'bad' }, note: { t: 'Shell-form CMD → sh is PID 1 → SIGTERM never reaches the app → SIGKILL after 10 s' } }, f: [['kern', 'init', 'bad', 'SIGTERM ignored']], m: ['killed after 10 s', 'SIGTERM → SIGKILL', '!some', '!10 s'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: processes and signals',
      table: [['Thing', 'Command / rule'], ['List', 'ps aux · ps -ef --forest · top/htop'], ['Find', 'pgrep -a name · ss -ltnp · lsof -i :8000'], ['Ask to stop', 'kill PID (SIGTERM 15)'], ['Reload config', 'kill -HUP PID'], ['Force', 'kill -9 PID (last resort)'], ['Background', 'cmd & · jobs · fg · bg · tmux'], ['Grace pattern', 'TERM → wait → KILL'], ['Containers', 'exec-form CMD, --init, handle SIGTERM']],
      c: ['tip', 'Next: let systemd start, stop and restart your process for you, using exactly this signal pattern.'],
      o: { init: { l: 'PID 1 · systemd', sub: 'parent of everything', s: '' }, api: { s: 'good', sub: 'handles SIGTERM' }, note: { t: 'Ask (TERM), wait, force (KILL) only if needed.' } }, f: [['kern', 'api', 'good', 'SIGTERM'], ['api', 'reqs', 'good', 'drain']], m: ['exited (0)', 'SIGTERM', '0', '3 s'] },
  ],
  code: { title: 'BASH', src: `ps -ef --forest | less               # the process tree
pgrep -a uvicorn                     # PIDs + command lines
ps -o pid,ppid,user,stat,etime,%cpu,%mem,cmd -p 4188
sudo ss -ltnp | grep :8000           # who listens on 8000?

# Stop gracefully, force only if needed
PID=$(pgrep -f "uvicorn app:app" | head -1)
kill -TERM "$PID"
timeout 20 tail --pid="$PID" -f /dev/null || kill -KILL "$PID"

kill -HUP $(cat /run/nginx.pid)      # ask nginx to reload config

# Long-running work that survives disconnects
tmux new -s import                   # Ctrl+B D to detach, tmux attach -t import
nohup ./import.sh > import.log 2>&1 &

# Python worker that handles SIGTERM
cat > worker.py <<'EOF'
import signal, threading, time
stop = threading.Event()
signal.signal(signal.SIGTERM, lambda *_: stop.set())
while not stop.is_set():
    time.sleep(1)          # do one job, ack it
print("finished current job, exiting cleanly")
EOF` },
  quiz: [
    ['What does plain kill PID send?', ['SIGKILL', 'SIGTERM', 'SIGHUP'], 1, 'SIGTERM (15) is the default.'],
    ['Why is SIGKILL a last resort?', ['It is slow', 'It cannot be caught, so no cleanup runs', 'It reboots the server'], 1, 'The kernel removes the process immediately.'],
    ['docker stop always takes 10 s. Likely cause?', ['Slow disk', 'The app (PID 1) is not receiving/handling SIGTERM', 'Network latency'], 1, 'Docker sends SIGKILL after the grace period.'],
  ],
},

'systemd': {
  min: 14,
  learn: ['Explain what systemd and units are', 'Control services with systemctl', 'Write a service unit for your own app', 'Configure restarts, users, environment and limits', 'Start services on boot and order them', 'Harden a service with sandboxing options'],
  met: ['Starts on boot', 'Auto-restart', 'Runs as', 'Downtime after crash'],
  nodes: {
    sd: { x: 140, y: 230, l: 'systemd (PID 1)', i: 'gear', sub: 'service manager', w: 210 },
    unit: { k: 'doc', x: 140, y: 420, l: 'api.service', i: 'doc', sub: '/etc/systemd/system', w: 200 },
    api: { x: 480, y: 230, l: 'api', i: 'server', sub: 'uvicorn on :8000', w: 180 },
    db: { k: 'db', x: 800, y: 110, l: 'postgresql', i: 'grid', sub: 'dependency', w: 180, h: 70 },
    j: { x: 800, y: 330, l: 'journal', i: 'doc', sub: 'stdout / stderr', w: 170 },
    note: { k: 'text', x: 480, y: 430, w: 330, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'tmux in prod', h: 'Production runs inside Ravi’s tmux session',
      p: ['The API runs in a tmux window that Ravi started three weeks ago. When the process crashed at 03:10 because the database restarted, nothing brought it back; customers saw errors until Ravi woke up at 07:30. When the VPS provider rebooted the host for maintenance, the API did not come back at all.', 'Logs went to the tmux scrollback and were lost. Nobody else knew how it had been started or with which environment variables.'],
      c: ['warn', 'A service that depends on a person’s terminal is not a service.'],
      show: ['api', 'note'], o: { api: { s: 'bad', sub: 'in tmux · crashed 03:10' }, note: { t: 'No restart, no boot start, no logs, no owner.' } }, f: [], m: ['!no', '!no', '!ravi', '!4 h 20 m'] },
    { tag: 'CONCEPT', n: 'systemd', h: 'systemd: the service manager at PID 1',
      p: ['On almost every modern distro, **systemd** is PID 1. It starts everything at boot and supervises long-running services. Each thing it manages is a **unit**, described in a small INI-style file: `.service` (a process), `.timer` (a schedule), `.socket`, `.mount`, `.target` (a group of units, like `multi-user.target`).', 'Distribution units live in `/usr/lib/systemd/system/`; yours go in `/etc/systemd/system/`, which takes precedence. systemd tracks every process a service starts in its own **cgroup**, so it always knows exactly what belongs to the service, can kill all of it, and can limit its resources.'],
      c: ['key', 'A unit file is a declaration: what to run, as whom, after what, and what to do when it dies.'],
      show: ['sd', 'unit', 'api', 'note'], o: { api: { s: '', sub: 'uvicorn on :8000' }, note: { t: 'unit types: .service · .timer · .socket · .mount · .target' } }, f: [['unit', 'sd', 'acc2', 'reads'], ['sd', 'api', 'acc2', 'starts & watches']] },
    { tag: 'SOLUTION', n: 'systemctl', h: 'Controlling services with systemctl',
      p: ['`systemctl status nginx` shows whether it is running, its PID, cgroup, memory and the last log lines. `sudo systemctl start|stop|restart nginx` does what it says; `reload` asks the service to re-read config without dropping connections (if supported). `enable` makes it start at boot; `enable --now` enables and starts in one go.', '`systemctl list-units --type=service --state=failed` lists broken services; `systemctl cat nginx` prints the unit file in effect, including overrides. After editing a unit file, run `sudo systemctl daemon-reload` so systemd re-reads it.'],
      c: ['tip', '`systemctl is-active api` and `is-enabled api` return exit codes, perfect for scripts.'],
      o: { note: { t: 'status · start · stop · restart · reload · enable --now · daemon-reload' } } },
    { tag: 'SOLUTION', n: 'Unit file', h: 'Writing api.service',
      p: ['A minimal service: `[Unit]` with `Description=` and `After=network-online.target postgresql.service`; `[Service]` with `User=api`, `WorkingDirectory=/srv/app`, `EnvironmentFile=/etc/api/api.env`, and `ExecStart=/srv/app/.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000`; `[Install]` with `WantedBy=multi-user.target` so `enable` hooks it into boot.', '`ExecStart` needs an absolute path and does not run through a shell: no pipes, no `&&`, no `~`. The program must run in the **foreground**; systemd is the supervisor, so do not daemonize. Stdout and stderr go straight to the journal.'],
      c: ['key', 'Foreground process + absolute ExecStart + User= + EnvironmentFile= covers 90% of real services.'],
      o: { unit: { sub: 'User=api · ExecStart=/srv/app/.venv/bin/uvicorn …' }, api: { s: 'good', sub: 'running as api' }, note: { t: 'sudo systemctl daemon-reload && sudo systemctl enable --now api' } }, f: [['unit', 'sd', 'acc2'], ['sd', 'api', 'good', 'start as api'], ['api', 'j', 'acc2', 'stdout']], d: ['+ Starts on boot (WantedBy=multi-user.target)', '+ Runs as the api system user', '+ Logs go to the journal'], m: ['+yes', 'no', '+api', '—'], add: ['j'] },
    { tag: 'SOLUTION', n: 'Restarts', h: 'Restart policies: coming back after a crash',
      p: ['Add `Restart=on-failure` and `RestartSec=2`. If the process exits with a non-zero code or is killed by a signal, systemd waits two seconds and starts it again. `Restart=always` also restarts after a clean exit, useful for workers that are meant to run forever.', 'To avoid a tight crash loop hammering the database, systemd rate-limits: by default more than 5 starts in 10 seconds puts the unit in a failed state (`StartLimitBurst=`, `StartLimitIntervalSec=` in `[Unit]`). The 03:10 incident now lasts two seconds.'],
      c: ['tip', 'Test it: `sudo systemctl kill -s KILL api` and watch `systemctl status api` show a new PID.'],
      o: { api: { s: 'good', sub: 'restarted after 2 s' }, note: { t: 'Restart=on-failure · RestartSec=2 · StartLimitBurst=5' } }, f: [['sd', 'api', 'good', 'restart']], d: ['+ Crashes self-heal in about 2 seconds'], m: ['yes', '+yes', 'api', '+2 s'] },
    { tag: 'CONCEPT', n: 'Ordering', h: 'Dependencies and ordering',
      p: ['`After=` only controls **order**: if both start, start this one after that one. `Wants=` and `Requires=` control whether the other unit is **pulled in**. A typical API uses `Wants=network-online.target` plus `After=network-online.target postgresql.service`.', 'Ordering is not readiness. “Postgres started” does not mean “Postgres accepts connections”. Your app should still retry its database connection on startup; you will meet the same lesson again with Docker Compose’s `depends_on`.'],
      c: ['warn', 'Never rely on startup order alone for correctness. Retry connections with backoff.'],
      add: ['db'], f: [['db', 'api', 'acc2', 'After='], ['sd', 'db', 'acc2', 'start first']], o: { note: { t: 'After= = order · Wants=/Requires= = pull in · neither = ready' } } },
    { tag: 'SOLUTION', n: 'Shutdown & limits', h: 'Graceful stop and resource limits',
      p: ['On `systemctl stop`, systemd sends `KillSignal=` (SIGTERM by default) to the main process, waits `TimeoutStopSec=` (90 s default; set something like 20 s), then SIGKILLs everything left in the cgroup. This is the same TERM-then-KILL pattern from the previous lesson.', 'Because each service has a cgroup, limits are one line each: `MemoryMax=512M` (kill the service if it exceeds this, instead of the whole server running out of memory), `CPUQuota=150%`, `TasksMax=200`, `LimitNOFILE=65536` for many open sockets.'],
      c: ['tip', '`systemd-cgtop` shows live CPU and memory per service.'],
      o: { unit: { sub: 'TimeoutStopSec=20 · MemoryMax=512M · CPUQuota=150%' }, note: { t: 'stop: SIGTERM → wait 20 s → SIGKILL the whole cgroup' } } },
    { tag: 'SOLUTION', n: 'Sandboxing', h: 'Hardening with a few lines',
      p: ['systemd can sandbox a service without containers: `NoNewPrivileges=yes` (no setuid escalation), `ProtectSystem=strict` (the filesystem is read-only except paths you list in `ReadWritePaths=/var/lib/api`), `ProtectHome=yes`, `PrivateTmp=yes`, `PrivateDevices=yes`, `CapabilityBoundingSet=`.', '`systemd-analyze security api` scores the unit from 0 (safe) to 10 (exposed) and lists which options are missing. A typical hand-written unit scores around 9; ten lines of options bring it under 3.'],
      c: ['key', 'Many container isolation features exist in systemd too. Use them for anything running directly on a host.'],
      o: { unit: { sub: 'ProtectSystem=strict · NoNewPrivileges=yes · PrivateTmp=yes' }, note: { t: 'systemd-analyze security api →  9.6 UNSAFE  →  2.4 OK' } }, d: ['+ Read-only system, private /tmp, no privilege escalation'] },
    { tag: 'CASE', n: 'Docker & systemd', h: 'Case: systemd and Docker together',
      p: ['Docker itself is a systemd service (`docker.service`). Containers are supervised by the Docker daemon, not by systemd, so you use Docker restart policies (`--restart unless-stopped`) or Compose’s `restart:` instead of unit files per container. Enable Docker at boot with `systemctl enable --now docker`.', 'Some teams wrap `docker compose up` in a systemd unit, so the stack starts at boot in a defined order with the host. Either approach works; pick one supervisor per process and do not let two fight over it.'],
      c: ['tip', 'Do not run systemd *inside* containers. One process per container, supervised from outside.'],
      o: { sd: { sub: 'starts docker.service' }, api: { l: 'containers', i: 'layers', sub: 'restart: unless-stopped' }, note: { t: 'systemd → dockerd → containers (Docker restart policy)' } }, f: [['sd', 'api', 'acc2', 'via dockerd']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: services with systemd',
      table: [['Need', 'Directive / command'], ['Run as user', 'User=api, Group=api'], ['Command', 'ExecStart=/absolute/path … (foreground)'], ['Config', 'EnvironmentFile=/etc/api/api.env'], ['Boot', '[Install] WantedBy=multi-user.target + enable'], ['Self-heal', 'Restart=on-failure, RestartSec=2'], ['Order', 'After=, Wants=, Requires='], ['Stop', 'KillSignal=SIGTERM, TimeoutStopSec=20'], ['Limits', 'MemoryMax=, CPUQuota=, LimitNOFILE='], ['Harden', 'ProtectSystem=strict, NoNewPrivileges=yes']],
      c: ['tip', 'Next: everything the service printed went to the journal. Let’s read it.'],
      o: { api: { l: 'api', i: 'server', s: 'good', sub: 'supervised · hardened' }, note: { t: 'Boots, restarts, stops cleanly, limited and sandboxed.' } }, f: [['unit', 'sd', 'acc2'], ['sd', 'api', 'good'], ['api', 'j', 'acc2'], ['db', 'api', 'acc2', 'After=']], m: ['yes', 'yes', 'api', '2 s'] },
  ],
  code: { title: 'API.SERVICE + BASH', src: `# /etc/systemd/system/api.service
[Unit]
Description=Orders API
Wants=network-online.target
After=network-online.target postgresql.service
StartLimitIntervalSec=60
StartLimitBurst=5

[Service]
User=api
Group=api
WorkingDirectory=/srv/app
EnvironmentFile=/etc/api/api.env
ExecStart=/srv/app/.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000 --workers 4
Restart=on-failure
RestartSec=2
TimeoutStopSec=20
MemoryMax=512M
LimitNOFILE=65536
UMask=0027
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/api /var/log/api
ProtectHome=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target

# --- commands ---
sudo systemctl daemon-reload
sudo systemctl enable --now api
systemctl status api
sudo systemctl kill -s KILL api && sleep 3 && systemctl status api   # watch it restart
systemd-analyze security api` },
  quiz: [
    ['What does After=postgresql.service guarantee?', ['Postgres is accepting connections', 'Start order only, if both are started', 'Postgres will be installed'], 1, 'Ordering is not readiness.'],
    ['Why must ExecStart run in the foreground?', ['Faster startup', 'systemd supervises the process itself; a daemonizing program looks like it exited', 'Logging is disabled otherwise'], 1, 'systemd is the supervisor.'],
    ['After editing a unit file you must…', ['Reboot', 'Run systemctl daemon-reload', 'Reinstall systemd'], 1, 'systemd caches unit files.'],
  ],
},

'logs': {
  min: 12,
  learn: ['Know where logs live: journal vs /var/log', 'Query the journal with journalctl filters', 'Follow logs live and search them', 'Keep logs from filling the disk with rotation and limits', 'Write logs that are useful (structured, leveled)', 'Understand how container logs fit in'],
  met: ['Time to find error', 'Disk used by logs', 'Retention', 'Searchable'],
  nodes: {
    api: { x: 120, y: 140, l: 'api.service', i: 'server', sub: 'stdout / stderr', w: 180 },
    ng: { x: 120, y: 330, l: 'nginx', i: 'globe', sub: '/var/log/nginx/*.log', w: 180 },
    jd: { k: 'db', x: 460, y: 140, l: 'systemd-journald', i: 'doc', sub: 'binary, indexed', w: 230, h: 76 },
    files: { k: 'db', x: 460, y: 340, l: '/var/log', i: 'folder', sub: 'text files', w: 200, h: 70 },
    rot: { x: 790, y: 340, l: 'logrotate', i: 'clock', sub: 'rotate · compress · delete', w: 220 },
    q: { k: 'text', x: 800, y: 130, w: 300, l: 'QUERY', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Grep everything', h: '“Something failed around 3 a.m.”',
      p: ['A customer reports a failed payment at about 03:00. Ravi SSHes in and runs `grep -r error /var/log`: 40,000 lines, most of them unrelated warnings from three different programs. Twenty minutes later he still does not know which request failed, and `/var/log` is at 18 GB because nobody ever rotated nginx’s access log.', 'Logs are your record of what happened. They are only useful if you know where they go, can filter them by service and time, and keep them from eating the disk.'],
      c: ['key', 'Good logging is three things: knowing where logs are, querying them precisely, and bounding their size.'],
      show: ['api', 'ng', 'files', 'q'], o: { files: { s: 'bad', sub: '18 GB · never rotated' }, q: { t: 'grep -r error /var/log → 40,000 lines' } }, f: [['api', 'files', 'acc2'], ['ng', 'files', 'acc2']], m: ['!20+ min', '!18 GB', '!forever', '!no'] },
    { tag: 'CONCEPT', n: 'Two systems', h: 'Two homes for logs: the journal and /var/log',
      p: ['**systemd-journald** collects stdout/stderr of every service, kernel messages and syslog, storing them in an indexed binary journal (`/var/log/journal/` when persistent, otherwise `/run/log/journal/` and lost on reboot). Each entry carries metadata: unit, PID, UID, priority, boot ID, timestamp.', 'Classic **text files** in `/var/log` remain: programs like nginx write their own (`/var/log/nginx/access.log`, `error.log`), and Ubuntu’s rsyslog writes `syslog` and `auth.log`. You need both skills: `journalctl` for services, `tail`/`grep`/`less` for files.'],
      c: ['tip', 'Make the journal persistent: `sudo mkdir -p /var/log/journal && sudo systemctl restart systemd-journald` (Storage=auto then keeps it across reboots).'],
      add: ['jd'], o: { q: { t: '—' } }, f: [['api', 'jd', 'acc2', 'stdout'], ['ng', 'files', 'acc2', 'own files']] },
    { tag: 'SOLUTION', n: 'journalctl', h: 'Filtering the journal precisely',
      p: ['`journalctl -u api` shows only the API’s logs. Add time: `--since "03:00" --until "03:15"` or `--since "1 hour ago"`. Add severity: `-p err` (err and worse). Add boot: `-b` (this boot), `-b -1` (previous boot, perfect after a crash and reboot). Combine them: `journalctl -u api -p warning --since "today 02:50" --until "today 03:10"`.', '`-f` follows live like `tail -f`; `-n 100` shows the last 100 lines; `-o json-pretty` shows all metadata; `--grep "payment"` filters by text. Ravi’s twenty-minute search becomes one command returning six lines, one of which is the database timeout.'],
      c: ['key', 'Filter by unit, then time, then priority, then text. Narrow first, read second.'],
      o: { q: { t: 'journalctl -u api -p err --since 02:50 --until 03:10\n03:01:12 payment 9f3 failed: DB timeout after 5 s' } }, f: [['jd', 'q', 'good', 'unit+time+priority']], d: ['+ Six relevant lines instead of 40,000'], m: ['+30 s', '18 GB', 'forever', '+yes'] },
    { tag: 'SOLUTION', n: 'Text files', h: 'Reading text logs fast',
      p: ['`tail -f /var/log/nginx/error.log` follows a file; `tail -F` keeps following across rotation. `less +F file` follows and lets you scroll back with Ctrl+C. `grep -n " 500 " access.log | tail` finds recent server errors; `zgrep` searches compressed rotated files like `access.log.2.gz`.', 'For access logs, a little awk answers real questions: `awk "{print \\$9}" access.log | sort | uniq -c | sort -rn` counts responses by status code, and the same pattern on field 1 finds the noisiest client IPs.'],
      c: ['tip', 'Rotated logs end in .1, .2.gz and so on. Search them with zgrep or zcat | grep.'],
      o: { q: { t: 'zgrep " 500 " /var/log/nginx/access.log* | wc -l → 212' } }, f: [['files', 'q', 'good', 'tail · grep · zgrep']] },
    { tag: 'PROBLEM', n: 'Disk full', h: 'Logs that fill the disk take the server down',
      p: ['When `/` hits 100%, databases refuse writes, services fail to start and even SSH logins may fail. Unbounded logs are one of the most common causes. The 18 GB access log was one file written since the server was created.', 'Find the culprits with `sudo du -sh /var/log/* | sort -h` and `journalctl --disk-usage`. If a huge file is still held open by a process, deleting it does not free space until the process closes it; truncate instead with `sudo truncate -s 0 file`.'],
      c: ['warn', 'Never `rm` a log a running process is writing. The space stays allocated (see `lsof +L1`). Truncate or rotate.'],
      o: { files: { s: 'bad', sub: '/ at 100% · writes failing' }, q: { t: 'du -sh /var/log/* | sort -h → nginx 17G' } }, f: [['ng', 'files', 'bad', 'unbounded']], m: ['30 s', '!18 GB', 'forever', 'yes'] },
    { tag: 'SOLUTION', n: 'Rotation', h: 'logrotate and journal limits',
      p: ['**logrotate** runs daily (systemd timer) and handles files: rotate daily or weekly, keep N copies, compress old ones, and tell the program to reopen its file (`postrotate` sends nginx a USR1 signal). Most packages ship a config in `/etc/logrotate.d/`; write one for your own app’s files.', 'For the journal, cap it in `/etc/systemd/journald.conf`: `SystemMaxUse=1G` and optionally `MaxRetentionSec=30day`, then restart journald. `journalctl --vacuum-size=500M` trims immediately.'],
      c: ['key', 'Every log needs an upper bound: size, age or count. Decide retention on purpose.'],
      add: ['rot'], o: { files: { s: 'good', sub: '14 × daily, gzip' }, jd: { sub: 'SystemMaxUse=1G' } }, f: [['rot', 'files', 'good', 'rotate + compress'], ['api', 'jd', 'acc2']], d: ['+ Logs bounded by size and age', '+ Old logs compressed (~10× smaller)'], m: ['30 s', '+1.4 GB', '+14 / 30 days', 'yes'] },
    { tag: 'CONCEPT', n: 'Good logs', h: 'Write logs that answer questions',
      p: ['Log to **stdout/stderr** from services; let journald or Docker collect it. Use **levels** (debug, info, warning, error) so you can filter, and **structured** fields: `level=error event=payment_failed order=9f3 err="db timeout" duration_ms=5003`, or JSON. Include a request ID in every line of a request so you can follow it across services.', 'Never log secrets, passwords, full card numbers or session tokens. Logs get copied to many places and kept for months.'],
      c: ['tip', 'One line per event, key=value or JSON, with a request ID. Future you can grep it; tools can parse it.'],
      o: { q: { t: '{"ts":"03:01:12","level":"error","event":"payment_failed","req":"r-77a","err":"db timeout"}' } } },
    { tag: 'CASE', n: 'Containers', h: 'Case: container logs',
      p: ['Containers follow the same rule: write to stdout/stderr. Docker captures it with a **logging driver**; the default `json-file` stores it under `/var/lib/docker/containers/<id>/` and, by default, **never rotates**. Read with `docker logs -f --since 10m api`.', 'Set limits in `/etc/docker/daemon.json`: `"log-driver": "local"` or `"log-opts": {"max-size": "10m", "max-file": "5"}`, or use the `journald` driver so container logs appear in `journalctl CONTAINER_NAME=api`. Module 09 covers shipping logs to central systems.'],
      c: ['warn', 'The default json-file driver has no size limit. Configure log rotation for Docker on day one.'],
      o: { api: { l: 'container api', i: 'layers', sub: 'stdout → Docker' }, q: { t: 'docker logs -f --since 10m api' } }, f: [['api', 'jd', 'acc2', 'journald driver']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: logs',
      table: [['Task', 'Command'], ['Service logs', 'journalctl -u api'], ['Time window', '--since "02:50" --until "03:10"'], ['Errors only', '-p err'], ['Previous boot', '-b -1'], ['Follow', 'journalctl -fu api · tail -F file'], ['Compressed', 'zgrep pattern file*.gz'], ['Find big logs', 'du -sh /var/log/* | sort -h'], ['Bound size', 'logrotate · SystemMaxUse=1G · Docker max-size']],
      c: ['tip', 'Next: when logs say “slow” or “out of memory”, measure CPU, memory and disk.'],
      o: { files: { s: 'good', sub: 'rotated' }, q: { t: 'Narrow by unit, time and level; bound every log.' } }, f: [['api', 'jd', 'acc2'], ['ng', 'files', 'acc2'], ['rot', 'files', 'good'], ['jd', 'q', 'good']], m: ['30 s', '1.4 GB', '14 / 30 days', 'yes'] },
  ],
  code: { title: 'BASH + CONFIG', src: `journalctl -u api --since "today 02:50" --until "today 03:10" -p warning
journalctl -u api -f                 # follow
journalctl -b -1 -p err              # errors from the previous boot
journalctl --disk-usage
sudo journalctl --vacuum-size=500M

# Text logs
tail -F /var/log/nginx/error.log
awk '{print $9}' /var/log/nginx/access.log | sort | uniq -c | sort -rn
zgrep " 500 " /var/log/nginx/access.log*

# Who is using the disk?
sudo du -sh /var/log/* | sort -h
sudo lsof +L1                         # deleted files still held open

# /etc/logrotate.d/api
/var/log/api/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}

# /etc/systemd/journald.conf  ->  SystemMaxUse=1G
# /etc/docker/daemon.json
{ "log-driver": "local", "log-opts": { "max-size": "10m", "max-file": "5" } }` },
  quiz: [
    ['Show only errors from the api service in the last hour?', ['grep error /var/log', 'journalctl -u api -p err --since "1 hour ago"', 'cat /var/log/api'], 1, 'Filter by unit, priority and time.'],
    ['You rm a 10 GB log but df shows no space freed. Why?', ['df is cached', 'A running process still holds the file open', 'The file was compressed'], 1, 'Truncate or rotate instead.'],
    ['Docker’s default json-file log driver…', ['Rotates daily', 'Has no size limit unless configured', 'Sends logs to the cloud'], 1, 'Set max-size/max-file or use local.'],
  ],
},

'resources': {
  min: 13,
  learn: ['Read load average and CPU usage correctly', 'Understand Linux memory: used, cache, available, swap', 'Recognise the OOM killer in logs', 'Find disk space and inode problems with df and du', 'Spot I/O bottlenecks with iostat and iotop', 'Follow a USE-style checklist under pressure'],
  met: ['p95 latency', 'CPU', 'Memory available', 'Disk'],
  nodes: {
    cpu: { x: 140, y: 110, l: 'CPU', i: 'chip', sub: '4 cores', w: 160 },
    mem: { x: 140, y: 250, l: 'Memory', i: 'grid', sub: '4 GB', w: 160 },
    disk: { x: 140, y: 390, l: 'Disk', i: 'db', sub: '40 GB SSD', w: 160 },
    api: { x: 480, y: 250, l: 'api + postgres', i: 'server', sub: 'slow responses', w: 220 },
    plot: { k: 'plot', x: 830, y: 170, w: 260, h: 190, l: 'LATENCY (ms)' },
    note: { k: 'text', x: 830, y: 420, w: 300, l: 'FINDING', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'It’s slow', h: '“The site is slow” and four possible culprits',
      p: ['At 11:00 the p95 response time jumps from 120 ms to 2.4 seconds. The application code has not changed. Something on the machine is saturated: CPU, memory, disk, or network. Guessing wastes time; restarting things blindly can make it worse and destroys evidence.', 'A good habit is a fixed checklist: for each resource, check **utilisation** (how busy), **saturation** (how much work is queued) and **errors**. This lesson walks through the commands for each.'],
      c: ['key', 'Measure before you restart. The first five minutes of an incident are for evidence.'],
      show: ['cpu', 'mem', 'disk', 'api', 'plot', 'note'], o: { api: { s: 'bad' }, plot: { pts: [[0, 12], [15, 13], [30, 12], [45, 14], [60, 70, '', 'bad'], [75, 85, '', 'bad'], [90, 95, '2.4 s', 'bad']] }, note: { t: 'p95 120 ms → 2.4 s at 11:00. No deploy.' } }, f: [], m: ['!2.4 s', '?', '?', '?'] },
    { tag: 'CONCEPT', n: 'Load & CPU', h: 'Load average and CPU time',
      p: ['`uptime` prints three **load averages** (1, 5 and 15 minutes): the average number of processes running or waiting to run (on Linux, also those in uninterruptible disk wait). Compare it with the core count from `nproc`. A load of 4 on 4 cores is fully busy; 12 on 4 cores means work is queueing.', '`top` splits CPU time: `us` user code, `sy` kernel, `wa` waiting for I/O, `st` stolen by the hypervisor (noisy neighbours on a VPS), `id` idle. High `wa` with low `us` means the CPU is waiting on disk, not computing. `mpstat -P ALL 1` shows each core, revealing a single-threaded process pinning one core.'],
      c: ['tip', 'Load average alone is ambiguous. Look at us / sy / wa / st to know which kind of busy it is.'],
      o: { cpu: { sub: 'load 9.8 on 4 cores · wa 61%', s: 'bad' }, note: { t: 'Load high but CPU mostly waiting (wa 61%) → look at disk or memory' } }, f: [['api', 'cpu', 'bad', 'queueing']], m: ['2.4 s', '!load 9.8 · wa 61%', '?', '?'] },
    { tag: 'CONCEPT', n: 'Memory', h: 'Reading memory the Linux way',
      p: ['`free -h` confuses people: “used 3.6G, free 120M” looks like an emergency, but Linux deliberately fills spare RAM with the **page cache** (recently read files) and gives it back instantly when programs need it. The column that matters is **available**: memory that can be handed to programs without swapping.', '**Swap** is disk used as overflow memory. A little swap use is fine; constant swapping in and out (`si`/`so` columns in `vmstat 1`) is a disaster because disk is thousands of times slower than RAM, and it shows up as high I/O wait. Here: available is 90 MB and `so` is 4,000 KB/s.'],
      c: ['key', 'Ignore “free”. Watch “available” and swap activity (vmstat si/so).'],
      o: { mem: { s: 'bad', sub: 'available 90 MB · swapping' }, note: { t: 'vmstat 1 → si 3100  so 4200  → memory pressure causes the I/O wait' } }, f: [['api', 'mem', 'bad', 'needs more'], ['mem', 'disk', 'bad', 'swap']], m: ['2.4 s', 'load 9.8 · wa 61%', '!90 MB · swapping', '?'] },
    { tag: 'PROBLEM', n: 'OOM killer', h: 'When memory runs out: the OOM killer',
      p: ['If memory and swap are exhausted, the kernel’s **OOM killer** picks a process (by an “oom score” weighted toward large memory users) and SIGKILLs it to save the system. Very often it chooses the database. The logs show it: `journalctl -k | grep -i "out of memory"` → `Killed process 812 (postgres) total-vm:… anon-rss:2.1G`.', 'Here the culprit is a new report endpoint that loads a whole table into memory per request. Without limits, one misbehaving process can starve every other one on the machine.'],
      c: ['warn', 'An OOM kill is a SIGKILL: no graceful shutdown. Find it in `dmesg` / `journalctl -k`, then fix the memory growth.'],
      o: { note: { t: 'kernel: Out of memory: Killed process 812 (postgres) anon-rss:2.1G' }, api: { sub: 'report endpoint: 900 MB per request' } }, f: [['api', 'mem', 'bad', '900 MB / request']] },
    { tag: 'SOLUTION', n: 'Find the hog', h: 'Finding who uses what',
      p: ['`ps aux --sort=-%mem | head` and `ps aux --sort=-%cpu | head` list the heaviest processes. In `top`, press `M` or `P`. Per service: `systemd-cgtop`. Per container: `docker stats`. Note the **RSS** (resident memory actually in RAM) rather than VSZ (virtual address space, often huge and meaningless).', 'The fix here is in code (stream the report in pages), plus a safety net: limit the API with `MemoryMax=1G` in its systemd unit, or `--memory 1g` for a container. Then the API restarts if it misbehaves, and Postgres survives.'],
      c: ['tip', 'Limits do not fix leaks; they contain the damage to the guilty service.'],
      o: { mem: { s: 'good', sub: 'available 1.9 GB' }, api: { s: 'good', sub: 'MemoryMax=1G · paged report' }, plot: { pts: [[0, 12], [15, 13], [30, 12], [45, 14], [60, 70, '', 'bad'], [75, 30, '', 'hl'], [90, 13, '140 ms', 'hl']] }, note: { t: 'Report streams 500 rows at a time; API capped at 1 GB' } }, f: [['api', 'mem', 'good', 'capped']], d: ['+ Report endpoint streams results', '+ API memory capped, database protected'], m: ['+140 ms', '+load 1.2', '+1.9 GB', '?'] },
    { tag: 'CONCEPT', n: 'Disk space', h: 'Disk space and inodes: df and du',
      p: ['`df -h` shows space per filesystem; `df -i` shows **inodes** (one per file). A disk can be “full” with plenty of gigabytes free if millions of tiny files used every inode, typically cache or session files. `du -sh /var/* | sort -h` drills into directories; `ncdu /` is an interactive version.', 'On Docker hosts the usual suspects are `/var/lib/docker` (old images, stopped containers, build cache, unrotated logs): `docker system df` summarises, `docker system prune` cleans up unused objects.'],
      c: ['tip', 'Alert at 80% disk, not 100%. Running out of disk breaks things in strange ways.'],
      o: { disk: { sub: '/ 71% · inodes 12%' }, note: { t: 'df -h · df -i · du -sh /var/* | sort -h · docker system df' } }, f: [['api', 'disk', 'acc2', 'space?']], m: ['140 ms', 'load 1.2', '1.9 GB', '71%'] },
    { tag: 'CONCEPT', n: 'Disk I/O', h: 'Disk I/O: busy is different from full',
      p: ['A disk can be half empty and still be the bottleneck. `iostat -xz 1` (package `sysstat`) shows per device `r/s`, `w/s`, `await` (average ms per I/O, including queueing) and `%util`. A cloud SSD with `await` of 40 ms and `%util` near 100 is saturated; perhaps you hit the volume’s IOPS limit.', '`sudo iotop -o` shows which processes are doing the I/O. Common causes: swapping, a database without enough memory for its working set, a backup job running at peak hours, or verbose debug logging.'],
      c: ['key', 'Check both: capacity (df) and throughput/latency (iostat).'],
      o: { note: { t: 'iostat -xz 1 → nvme0n1 await 2.1 ms %util 18% (healthy now)' } } },
    { tag: 'CASE', n: 'Checklist', h: 'Case: a 60-second checklist',
      p: ['Run these in order and you will locate most problems within a minute: `uptime` (load trend), `dmesg -T | tail` (OOM kills, disk errors), `vmstat 1 5` (run queue, swap, wa), `mpstat -P ALL 1 3` (per-core), `free -h` (available), `iostat -xz 1 3` (disk latency), `df -h; df -i` (space), `ss -s` (connection counts), `top` (who).', 'Write the findings down as you go. Whether you fix it now or later, the notes become the incident timeline.'],
      c: ['tip', 'Put the checklist in a script on every server so nobody has to remember it under pressure.'],
      o: { note: { t: 'uptime · dmesg · vmstat · mpstat · free · iostat · df · ss -s · top' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: CPU, memory and disk',
      table: [['Resource', 'Utilisation', 'Saturation / errors'], ['CPU', 'top us/sy, mpstat', 'load > cores, run queue (vmstat r)'], ['Memory', 'free -h available', 'swap si/so, OOM in dmesg'], ['Disk space', 'df -h, du', 'df -i inodes'], ['Disk I/O', 'iostat %util', 'iostat await, wa in top'], ['Per process', 'ps --sort, top, systemd-cgtop', 'docker stats'], ['Containment', 'MemoryMax=, CPUQuota=', '--memory, --cpus']],
      c: ['tip', 'Next: run maintenance jobs on a schedule instead of by hand.'],
      o: { cpu: { s: '', sub: '4 cores' }, mem: { s: '', sub: '4 GB' }, api: { s: 'good', sub: 'p95 140 ms' }, note: { t: 'Measured, found the memory hog, contained it.' } }, m: ['140 ms', 'load 1.2', '1.9 GB', '71%'] },
  ],
  code: { title: 'BASH', src: `# The 60-second checklist
uptime; nproc
dmesg -T | tail -20                    # OOM kills, I/O errors
vmstat 1 5                             # r (run queue), si/so (swap), wa
mpstat -P ALL 1 3                      # per core (sysstat)
free -h                                # look at "available"
iostat -xz 1 3                         # await, %util per disk
df -h; df -i                           # space and inodes
ss -s                                  # socket summary
ps aux --sort=-%mem | head -8
ps aux --sort=-%cpu | head -8

# Who killed my database?
journalctl -k | grep -i "out of memory"

# Disk usage drill-down
sudo du -xh --max-depth=1 / 2>/dev/null | sort -h | tail
docker system df

# Contain a service
sudo systemctl set-property api MemoryMax=1G CPUQuota=150%
docker update --memory 1g --cpus 1.5 api` },
  quiz: [
    ['free -h shows free 120M, available 2.8G. Is memory low?', ['Yes, only 120 MB left', 'No, available (cache can be reclaimed) is what matters', 'Swap is full'], 1, 'Linux uses spare RAM as cache.'],
    ['Load average 12 on a 4-core machine with wa 60% suggests…', ['CPU-heavy code', 'Processes waiting on I/O (disk or swap)', 'Network is down'], 1, 'High wa = waiting on disk.'],
    ['df -h shows 40% used but writes fail with “No space left”. Check…', ['df -i for inodes', 'free -h', 'uptime'], 0, 'Millions of small files can exhaust inodes.'],
  ],
},

'scheduling': {
  min: 12,
  learn: ['Write crontab entries and read the five time fields', 'Avoid cron’s classic pitfalls: PATH, output, overlaps', 'Create systemd timers with Persistent and RandomizedDelaySec', 'Prevent overlapping runs with flock', 'Monitor scheduled jobs so silent failures are caught', 'Choose where to schedule jobs in container setups'],
  met: ['Backups that ran', 'Silent failures', 'Overlaps', 'Missed after reboot'],
  nodes: {
    clock: { x: 130, y: 230, l: 'Scheduler', i: 'clock', sub: 'cron / systemd timer', w: 200 },
    job: { x: 450, y: 230, l: 'backup.sh', i: 'play', sub: 'pg_dump → S3', w: 190 },
    db: { k: 'db', x: 760, y: 110, l: 'Postgres', i: 'grid', w: 160, h: 70 },
    s3: { k: 'db', x: 760, y: 340, l: 'Object storage', i: 'folder', sub: 'backups/', w: 200, h: 70 },
    mon: { x: 450, y: 420, l: 'Heartbeat monitor', i: 'eye', sub: 'expects a ping daily', w: 220 },
    note: { k: 'text', x: 130, y: 420, w: 240, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Silent backups', h: 'The nightly backup that stopped six weeks ago',
      p: ['A crontab line runs `backup.sh` at 02:00 every night: dump Postgres, upload to object storage. One day the database server is lost and they go to restore. The newest backup is six weeks old.', 'What happened: an upgrade moved `aws` to `/usr/local/bin`, cron’s minimal PATH could not find it, the script failed every night, and the error went to a local mailbox nobody reads. The job had been “running” all along; it just never worked.'],
      c: ['warn', 'An unmonitored scheduled job is a job you only find out about when you need it.'],
      show: ['clock', 'job', 'db', 's3', 'note'], o: { job: { s: 'bad', sub: 'aws: command not found' }, s3: { sub: 'newest: 6 weeks old', s: 'bad' }, note: { t: 'Cron ran it nightly. It failed nightly. Nobody knew.' } }, f: [['clock', 'job', 'acc2', '02:00'], ['job', 'db', 'good', 'pg_dump'], ['job', 's3', 'bad', 'upload fails']], m: ['!0 / 42', '!42', '?', '?'] },
    { tag: 'CONCEPT', n: 'cron', h: 'cron and the five time fields',
      p: ['`crontab -e` edits your user’s table; system jobs go in `/etc/cron.d/` (with an extra user column). Each line is `minute hour day-of-month month day-of-week command`. `0 2 * * *` = 02:00 daily; `*/15 * * * *` = every 15 minutes; `30 1 * * 1-5` = 01:30 on weekdays; `@reboot` runs once at boot.', 'Times use the server’s time zone, so set it deliberately (`timedatectl`), and be aware that 02:00-03:00 jobs can run twice or not at all on daylight-saving changes in zones that have them. Many teams keep servers on UTC.'],
      c: ['tip', 'Check expressions with a tool like crontab.guru, and comment every line with what it does.'],
      o: { note: { t: 'm h dom mon dow command\n0 2 * * *  /usr/local/bin/backup.sh' } } },
    { tag: 'PROBLEM', n: 'Pitfalls', h: 'Why cron jobs fail when the script works by hand',
      p: ['cron runs with a tiny environment: `PATH=/usr/bin:/bin`, no `.bashrc`, `sh` instead of bash, home directory as the working directory. A script that works in your terminal fails silently under cron because of a missing PATH entry, a relative path or an unset variable.', 'Output goes to local mail (or nowhere). And if a run takes longer than the interval, the next one starts on top of it: two backups fighting over the same files, or two imports double-processing data.'],
      c: ['key', 'Use absolute paths, set PATH and SHELL at the top of the crontab, redirect output to a log or the journal, and lock against overlaps.'],
      o: { note: { t: 'PATH=/usr/local/bin:/usr/bin:/bin\n0 2 * * * flock -n /run/backup.lock /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1' } } },
    { tag: 'SOLUTION', n: 'Safe script', h: 'A script that fails loudly',
      p: ['Start scripts with `set -euo pipefail` so any failing command, unset variable or failing pipe stage stops the script with a non-zero exit code, instead of carrying on and uploading an empty dump. Check results explicitly: the dump file must exist and be non-empty.', 'Wrap the job in `flock -n /run/lock/backup.lock` so a second copy exits immediately if one is already running. Use `timeout 2h` to stop a job that hangs.'],
      c: ['tip', 'A scheduled job should end in one of two states: success with proof, or a non-zero exit that someone sees.'],
      o: { job: { s: 'good', sub: 'set -euo pipefail · flock · timeout' }, note: { t: 'Failure now = non-zero exit code, not a silent half-run' } }, d: ['+ Script stops on the first error', '+ Overlapping runs prevented with flock'], m: ['0 / 42', '42', '+0', '?'] },
    { tag: 'SOLUTION', n: 'systemd timer', h: 'systemd timers: cron with superpowers',
      p: ['A timer is two units: `backup.service` (`Type=oneshot`, `ExecStart=/usr/local/bin/backup.sh`, `User=backup`) and `backup.timer` with `OnCalendar=*-*-* 02:00:00`, `Persistent=true` and `RandomizedDelaySec=15m`. Enable the timer, not the service: `systemctl enable --now backup.timer`.', 'What you gain: output lands in the journal (`journalctl -u backup`); `Persistent=true` runs a missed job after the server was down at 02:00; a oneshot service never overlaps itself; you get the same `User=`, sandboxing and resource limits as any service; and `systemctl list-timers` shows last and next run times.'],
      c: ['key', 'Prefer systemd timers on servers: logging, catch-up after downtime and no overlaps come built in.'],
      o: { clock: { l: 'backup.timer', sub: 'OnCalendar=02:00 · Persistent=true' }, note: { t: 'systemctl list-timers → NEXT Sat 02:07  LAST Fri 02:04  backup.timer' } }, f: [['clock', 'job', 'good', 'oneshot'], ['job', 'db', 'good'], ['job', 's3', 'good', 'upload']], d: ['+ Logs in the journal', '+ Missed runs catch up after reboot', '+ No overlapping runs'], m: ['+run nightly', '42', '0', '+0'] },
    { tag: 'SOLUTION', n: 'Monitor', h: 'Dead man’s switch monitoring',
      p: ['Alerting on errors is not enough: if the server is off or the timer is disabled, nothing errors. Use a **heartbeat** (dead man’s switch) monitor: the job pings a URL on success (`curl -fsS https://hc.example/ping/<uuid>`), and the monitor alerts you if no ping arrives within the expected window. Healthchecks.io, Cronitor, Uptime Kuma, or a Prometheus `last_success_timestamp` metric all work.', 'Also add `OnFailure=notify@%n.service` to the service to alert immediately on non-zero exits.'],
      c: ['key', 'Alert on the absence of success, not only on the presence of failure.'],
      add: ['mon'], o: { mon: { s: 'good', sub: 'last ping 02:04 ✓' } }, f: [['clock', 'job', 'good'], ['job', 's3', 'good'], ['job', 'mon', 'good', 'ping on success']], m: ['run nightly', '+0', '0', '0'] },
    { tag: 'CASE', n: 'Restore test', h: 'Case: a backup is only real once restored',
      p: ['Schedule a second job weekly: download the latest dump, restore it into a scratch database (or a throwaway container: `docker run --rm -d postgres:16`), and run a sanity query such as counting yesterday’s orders. Ping a separate heartbeat when it passes.', 'Keep backups somewhere the server cannot delete (object storage with versioning or object lock), because ransomware and `rm -rf` both target backups first.'],
      c: ['tip', 'Measure two numbers: how much data you can lose (RPO) and how long a restore takes (RTO). Test both.'],
      o: { note: { t: 'Weekly: restore latest dump into a scratch Postgres → SELECT count(*) FROM orders' } } },
    { tag: 'CASE', n: 'Containers', h: 'Case: scheduling in container setups',
      p: ['Running cron inside an app container is awkward: two processes per container, no logs to stdout, and duplicates when you scale to several replicas. Better options: a host systemd timer that runs `docker compose run --rm app python manage.py cleanup`; a dedicated one-off container started by the timer; or, on Kubernetes, a `CronJob` resource with `concurrencyPolicy: Forbid`.', 'Whatever runs the schedule, the job itself stays the same: idempotent, fails loudly, and pings a heartbeat.'],
      c: ['tip', 'Make jobs idempotent so a retry or an accidental double run does no harm.'],
      o: { job: { l: 'docker compose run --rm', i: 'layers', sub: 'started by host timer' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: scheduled jobs',
      table: [['Need', 'Tool'], ['Simple schedule', 'crontab: m h dom mon dow cmd'], ['Server jobs', 'systemd timer + oneshot service'], ['Catch up after downtime', 'Persistent=true'], ['Spread load', 'RandomizedDelaySec='], ['No overlaps', 'oneshot service or flock -n'], ['Fail loudly', 'set -euo pipefail, timeout, OnFailure='], ['Notice silence', 'Heartbeat / dead man’s switch'], ['Containers', 'Host timer → docker compose run, or K8s CronJob']],
      c: ['tip', 'Module 03 complete. Next module: networking and getting onto the server safely.'],
      o: { s3: { s: 'good', sub: 'nightly, verified weekly' }, note: { t: 'Scheduled, logged, locked, monitored, restore-tested.' } }, m: ['nightly ✓', '0', '0', '0'] },
  ],
  code: { title: 'SYSTEMD TIMER + BASH', src: `# /usr/local/bin/backup.sh
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT=/var/backups/db-$STAMP.sql.gz
pg_dump --no-owner orders | gzip > "$OUT"
test -s "$OUT"                                     # non-empty?
aws s3 cp "$OUT" s3://acme-backups/db/ --only-show-errors
curl -fsS -m 10 https://hc.example.com/ping/2f4c-backup >/dev/null

# /etc/systemd/system/backup.service
[Unit]
Description=Nightly database backup
OnFailure=notify@%n.service
[Service]
Type=oneshot
User=backup
ExecStart=/usr/bin/timeout 2h /usr/local/bin/backup.sh

# /etc/systemd/system/backup.timer
[Unit]
Description=Run backup nightly
[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true
RandomizedDelaySec=15m
[Install]
WantedBy=timers.target

# enable and inspect
sudo systemctl daemon-reload
sudo systemctl enable --now backup.timer
systemctl list-timers
journalctl -u backup --since yesterday

# Cron equivalent
# PATH=/usr/local/bin:/usr/bin:/bin
# 0 2 * * * flock -n /run/lock/backup.lock /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1` },
  quiz: [
    ['What does 0 2 * * 1-5 mean?', ['Every 2 minutes', '02:00 on weekdays', 'Twice a day'], 1, 'minute 0, hour 2, Monday–Friday.'],
    ['Why does a script work by hand but fail in cron?', ['cron is slower', 'cron has a minimal environment (PATH, shell, cwd)', 'cron runs as root'], 1, 'Use absolute paths and set PATH.'],
    ['Persistent=true on a timer means…', ['The job never stops', 'A run missed while the machine was off happens at next boot', 'Logs are kept forever'], 1, 'It catches up missed runs.'],
  ],
},
};
