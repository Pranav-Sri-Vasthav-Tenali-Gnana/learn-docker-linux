// Module 01 · Linux Foundations (detailed)
export default {
'what-is-linux': {
  min: 10,
  learn: ['Separate the Linux kernel from a distribution', 'Know what the kernel does for programs', 'Pick a distribution for servers and containers', 'Understand why most servers and all Docker containers run Linux', 'Know where you’ll meet Linux: servers, cloud, containers, WSL'],
  met: ['Layer', 'Runs as', 'Examples', 'Where'],
  nodes: {
    hw: { x: 500, y: 450, l: 'Hardware', i: 'chip', sub: 'CPU · RAM · disk · network', w: 300 },
    kern: { x: 500, y: 330, l: 'Linux kernel', i: 'cpu', sub: 'processes · memory · files · drivers', w: 320 },
    sys: { x: 500, y: 210, l: 'System tools', i: 'tool', sub: 'shell, coreutils, systemd, package manager', w: 340 },
    apps: { x: 500, y: 90, l: 'Your apps', i: 'code', sub: 'nginx · Postgres · Python API', w: 300 },
    distro: { k: 'chips', x: 160, y: 210, w: 240, l: 'DISTRIBUTIONS', c: ['Ubuntu', 'Debian', 'RHEL / Rocky', 'Alpine', 'Amazon Linux'] },
    note: { k: 'text', x: 860, y: 260, w: 240, l: 'NOTE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Why care', h: 'The computer behind almost every API runs Linux',
      p: ['When you deploy an API to AWS, Google Cloud, Azure or a cheap VPS, it almost certainly runs on Linux. Every Docker container you start is a Linux process. Android phones and most routers run it too.', 'You don’t need to become a Linux administrator, but you do need to be comfortable on a Linux server: moving around, reading logs, fixing permissions, restarting a service.'],
      c: ['key', 'Learning a little Linux makes everything else in this course (Docker, deployment, debugging) far easier.'],
      show: ['apps', 'hw'], m: ['—', '—', '—', 'servers, cloud, containers'] },
    { tag: 'CONCEPT', n: 'Kernel', h: 'The kernel: the core that talks to hardware',
      p: ['The **Linux kernel** is the program that starts first and controls the machine. It schedules processes on CPUs, gives each process its own memory, manages files and disks, runs the network stack and talks to devices through drivers.', 'Programs never touch hardware directly; they ask the kernel through **system calls** ("open this file", "send these bytes").'],
      c: ['key', 'Kernel = the one shared core. Everything else runs on top of it as ordinary processes.'],
      add: ['kern'], f: [['kern', 'hw', 'good', 'drivers']], m: ['kernel', 'privileged', 'Linux 6.x', 'every Linux machine'] },
    { tag: 'CONCEPT', n: 'User space', h: 'User space: tools and applications',
      p: ['Above the kernel live ordinary programs: the shell (bash), core tools (`ls`, `cp`, `grep`), the init system (systemd) that starts services, the package manager, and finally your applications.', 'These run in **user space** with limited permissions; if one crashes, the kernel and other programs keep running.'],
      c: ['tip', 'When people say "Linux", they usually mean kernel + this whole toolset together.'],
      add: ['sys', 'apps'], f: [['apps', 'sys', 'acc2', 'uses'], ['sys', 'kern', 'acc2', 'system calls'], ['kern', 'hw', 'good']], m: ['user space', 'normal user', 'bash, systemd, apt', 'every Linux machine'] },
    { tag: 'CONCEPT', n: 'Distributions', h: 'Distributions package it all together',
      p: ['A **distribution** (distro) bundles the kernel, tools, a package manager and defaults. **Ubuntu** and **Debian** use `apt`; **RHEL, Rocky, Alma, Fedora, Amazon Linux** use `dnf`/`yum`; **Alpine** is tiny (about 5 MB) and popular as a container base.', 'They share the same kernel concepts; differences are mostly package names, versions and defaults.'],
      c: ['tip', 'For learning and most servers, Ubuntu LTS is a safe default. Commands in this course work on any mainstream distro.'],
      add: ['distro'], m: ['distro', '—', 'Ubuntu, Debian, Alpine', 'servers'] },
    { tag: 'CASE', n: 'Containers', h: 'Why Docker needs Linux',
      p: ['A container is not a mini virtual machine; it’s a normal Linux process that the kernel isolates using **namespaces** (what it can see) and **cgroups** (how much CPU and memory it may use). All containers on a host share that host’s kernel.', 'On Windows and macOS, Docker Desktop quietly runs a small Linux VM to provide that kernel.'],
      c: ['key', 'Containers are a Linux kernel feature. Understanding Linux processes and files is understanding containers.'],
      add: ['note'], o: { note: { t: 'Container = Linux process + namespaces + cgroups, sharing the host kernel' } }, m: ['kernel features', 'isolated process', 'namespaces, cgroups', 'Docker'] },
    { tag: 'CONCEPT', n: 'Where to practise', h: 'Where to practise safely',
      p: ['On Windows, **WSL** (Windows Subsystem for Linux) gives you a real Ubuntu terminal in minutes. On a Mac, the terminal is Unix-like and most commands carry over. You can also rent a small cloud VPS, or run `docker run -it ubuntu bash` to get a throwaway Linux shell.', 'A throwaway environment means you can break things and learn without fear.'],
      c: ['tip', 'Use a disposable container or VM for experiments. You can always start fresh.'],
      o: { note: { t: 'Practise: WSL · VPS · docker run -it ubuntu bash' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: what Linux is',
      table: [['Term', 'Meaning'], ['Kernel', 'Core that manages CPU, memory, files, network, devices'], ['System call', 'How programs ask the kernel for things'], ['User space', 'Shell, tools, services and apps'], ['Distribution', 'Kernel + tools + package manager + defaults'], ['Container', 'Isolated Linux process sharing the host kernel']],
      c: ['tip', 'Next: open a terminal and learn to speak to the shell.'] },
  ],
  code: { title: 'BASH', src: `# What am I running on?
uname -a                 # kernel version and architecture
cat /etc/os-release      # distribution name and version
nproc; free -h; df -h    # CPUs, memory, disk

# A throwaway Linux shell (needs Docker)
docker run -it --rm ubuntu:24.04 bash` },
  quiz: [
    ['What does the kernel do?', ['Draws the desktop', 'Manages processes, memory, files, network and devices', 'Installs packages'], 1, 'It’s the core between programs and hardware.'],
    ['Ubuntu and Alpine are…', ['Different kernels', 'Distributions', 'Shells'], 1, 'They package the Linux kernel with tools.'],
    ['Why do containers need Linux?', ['Licensing', 'They rely on Linux kernel features (namespaces, cgroups)', 'Docker is written in Linux'], 1, 'Containers share the host kernel.'],
  ],
},

'shell-basics': {
  min: 11,
  learn: ['Read a shell prompt', 'Run commands with options and arguments', 'Get help with --help and man', 'Use history, tab completion and shortcuts', 'Chain commands with pipes and redirection', 'Understand exit codes'],
  met: ['Command', 'Exit code', 'Keystrokes saved', 'Output'],
  nodes: {
    term: { k: 'text', x: 300, y: 220, w: 520, l: 'TERMINAL', t: 'asha@web-01:~$ _' },
    sh: { x: 760, y: 120, l: 'Shell (bash)', i: 'code', sub: 'parses & runs', w: 190 },
    prog: { x: 760, y: 330, l: 'Program', i: 'play', sub: 'ls, grep, curl…', w: 180 },
    note: { k: 'text', x: 300, y: 430, w: 520, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'The prompt', h: 'A blinking cursor waiting for you',
      p: ['You SSH into a server and see `asha@web-01:~$`. That’s the **prompt**: user `asha`, machine `web-01`, current directory `~` (your home folder), and `$` meaning a normal user (`#` means root).', 'Behind it runs a **shell**, usually bash or zsh, which reads what you type, finds the program and runs it.'],
      c: ['key', 'The shell is a program that runs other programs. Everything you type is a request to it.'],
      show: ['term', 'note'], o: { note: { t: 'asha = user · web-01 = host · ~ = home directory · $ = normal user' } }, m: ['—', '—', '—', '—'] },
    { tag: 'CONCEPT', n: 'Anatomy', h: 'Command, options, arguments',
      p: ['`ls -l -a /var/log` means: run program `ls`, with options `-l` (long format) and `-a` (include hidden files), on the argument `/var/log`. Short options combine: `ls -la`. Long options use two dashes: `ls --all`.', 'Spaces separate words, so quote paths that contain spaces: `cat "my notes.txt"`.'],
      c: ['tip', 'Pattern for almost every command: `program [options] [arguments]`.'],
      add: ['sh', 'prog'], o: { term: { t: 'asha@web-01:~$ ls -la /var/log' }, note: { t: 'ls = program · -la = options · /var/log = argument' } }, f: [['term', 'sh', 'acc2', 'parse'], ['sh', 'prog', 'good', 'run ls']], m: ['ls -la', '0', '—', 'file list'] },
    { tag: 'SOLUTION', n: 'Help', h: 'Getting help without leaving the terminal',
      p: ['`ls --help` prints a short summary; `man ls` opens the full manual (arrow keys to scroll, `/word` to search, `q` to quit). `tldr ls` (if installed) shows practical examples.', 'You don’t need to memorise options; you need to know how to look them up quickly.'],
      c: ['tip', 'When a command surprises you, check `man <command>` before searching the web.'],
      o: { term: { t: 'asha@web-01:~$ man ls' }, note: { t: 'man pages: / to search, n for next match, q to quit' } }, m: ['man ls', '0', '—', 'manual'] },
    { tag: 'SOLUTION', n: 'Speed', h: 'Tab completion, history and shortcuts',
      p: ['Press **Tab** to complete commands and paths (`cd /var/lo` + Tab → `/var/log/`). **↑/↓** step through history; **Ctrl+R** searches it ("Ctrl+R systemctl" finds your last systemctl command). `!!` repeats the last command, so `sudo !!` re-runs it with sudo.', '**Ctrl+C** stops a running command; **Ctrl+L** clears the screen; **Ctrl+A / Ctrl+E** jump to line start/end.'],
      c: ['key', 'Tab and Ctrl+R save more time than any other habit, and prevent typos in long paths.'],
      o: { term: { t: '(reverse-i-search)`restart’: sudo systemctl restart api' }, note: { t: 'Tab = complete · Ctrl+R = search history · Ctrl+C = stop' } }, m: ['Ctrl+R', '0', '+70%', '—'] },
    { tag: 'CONCEPT', n: 'Pipes', h: 'Pipes: connect small tools',
      p: ['The `|` pipe sends one command’s output into the next command’s input. `cat access.log | grep " 500 " | wc -l` counts server errors in a log: three simple tools combined into one useful answer.', 'This "small tools that do one thing, combined with pipes" idea is the heart of the Unix philosophy.'],
      c: ['tip', 'Build pipelines step by step: run the first part, check the output, then add the next `|`.'],
      o: { term: { t: 'asha@web-01:~$ grep " 500 " access.log | wc -l\n37' }, note: { t: 'grep filters lines · | passes them on · wc -l counts them' } }, f: [['term', 'sh', 'acc2'], ['sh', 'prog', 'good', 'grep | wc']], m: ['grep | wc -l', '0', '—', '37'] },
    { tag: 'CONCEPT', n: 'Redirection', h: 'Redirection: files instead of the screen',
      p: ['`>` writes output to a file (overwriting it), `>>` appends, `<` reads input from a file. `2>` redirects error messages, and `2>&1` merges errors into normal output: `./backup.sh > backup.log 2>&1`.', '`/dev/null` is a black hole for output you want to discard.'],
      c: ['warn', '`>` silently overwrites. `> important.conf` with a typo empties the file. Double-check before pressing Enter.'],
      o: { term: { t: 'asha@web-01:~$ ./backup.sh >> backup.log 2>&1' }, note: { t: '>> append stdout · 2>&1 send errors to the same place' } } },
    { tag: 'CONCEPT', n: 'Exit codes', h: 'Exit codes: did it work?',
      p: ['Every command returns an **exit code**: `0` means success, anything else means failure. `echo $?` shows the last one. `&&` runs the next command only if the previous succeeded; `||` runs it only on failure: `make build && make deploy`.', 'Scripts, CI pipelines and Docker health checks all rely on exit codes.'],
      c: ['key', 'Exit code 0 = success. Everything automated in this course depends on that convention.'],
      o: { term: { t: 'asha@web-01:~$ curl -fs localhost:8000/health && echo OK || echo DOWN\nOK' }, note: { t: '&& on success · || on failure · echo $? shows the code' } }, m: ['curl … && …', '+0', '—', 'OK'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: shell basics',
      table: [['Thing', 'Example'], ['Command anatomy', 'ls -la /var/log'], ['Help', 'cmd --help, man cmd'], ['Complete', 'Tab'], ['Search history', 'Ctrl+R'], ['Pipe', 'grep 500 log | wc -l'], ['Redirect', '> file, >> file, 2>&1'], ['Chain', 'a && b, a || b'], ['Exit code', 'echo $?  (0 = success)']],
      c: ['tip', 'Spend ten minutes practising Tab and Ctrl+R today; you’ll use them thousands of times.'] },
  ],
  code: { title: 'BASH', src: `whoami; hostname; pwd           # who, where
ls -la /var/log                  # long listing incl. hidden files
man grep                         # manual (q to quit)
history | tail -20               # recent commands
grep " 500 " access.log | wc -l  # count error lines
./backup.sh >> backup.log 2>&1   # append output and errors to a log
curl -fs localhost:8000/health && echo OK || echo DOWN
echo $?                          # exit code of the last command` },
  quiz: [
    ['What does $ at the end of the prompt usually mean?', ['Root user', 'Normal user', 'Error'], 1, '# means root.'],
    ['Which runs b only if a succeeded?', ['a | b', 'a && b', 'a || b'], 1, '&& checks for exit code 0.'],
    ['What does 2>&1 do?', ['Runs twice', 'Sends errors to the same place as normal output', 'Deletes output'], 1, 'Merges stderr into stdout.'],
  ],
},

'filesystem': {
  min: 10,
  learn: ['Navigate with pwd, cd and ls', 'Use absolute and relative paths', 'Know the key directories: /etc, /var, /home, /usr, /tmp, /opt', 'Understand that "everything is a file"', 'Find where configs and logs live', 'Check disk usage per directory'],
  met: ['Current dir', 'Path type', 'Found', 'Disk used'],
  nodes: {
    root: { x: 500, y: 70, l: '/', i: 'folder', sub: 'root of everything', w: 160 },
    etc: { x: 140, y: 230, l: '/etc', i: 'gear', sub: 'configuration', w: 150 },
    var: { x: 330, y: 230, l: '/var', i: 'db', sub: 'logs, data, caches', w: 160 },
    home: { x: 520, y: 230, l: '/home', i: 'user', sub: 'user folders', w: 160 },
    usr: { x: 710, y: 230, l: '/usr', i: 'layers', sub: 'programs, libraries', w: 160 },
    tmp: { x: 880, y: 230, l: '/tmp', i: 'clock', sub: 'temporary', w: 140 },
    note: { k: 'text', x: 500, y: 420, w: 640, l: 'TERMINAL', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'One tree', h: 'One tree, starting at /',
      p: ['Linux has no `C:` or `D:` drives. Everything hangs off a single tree whose root is `/`. Extra disks and network shares are **mounted** somewhere inside it (for example `/mnt/data`).', 'Knowing the standard layout means you can find configs and logs on any Linux server.'],
      c: ['key', 'One tree rooted at `/`. Paths separate folders with `/`, not `\\`.'],
      show: ['root', 'note'], o: { note: { t: 'asha@web-01:~$ pwd\n/home/asha' } }, m: ['/home/asha', '—', '—', '—'] },
    { tag: 'SOLUTION', n: 'Navigate', h: 'Moving around: pwd, ls, cd',
      p: ['`pwd` prints where you are. `ls` lists the current directory. `cd /var/log` goes somewhere; `cd ..` goes up one level; `cd` alone (or `cd ~`) goes home; `cd -` jumps back to the previous directory.', '`ls -lh` shows sizes in human units; `ls -lt` sorts by most recently modified, great for finding the newest log.'],
      c: ['tip', '`cd -` is perfect for bouncing between two directories, like an app folder and its log folder.'],
      add: ['var'], o: { note: { t: 'asha@web-01:~$ cd /var/log && ls -lt | head -5' } }, f: [['root', 'var', 'acc2', 'cd /var/log']], m: ['/var/log', 'absolute', '—', '—'] },
    { tag: 'CONCEPT', n: 'Paths', h: 'Absolute vs relative paths',
      p: ['An **absolute** path starts at `/`: `/etc/nginx/nginx.conf` works from anywhere. A **relative** path starts from where you are: from `/etc`, `nginx/nginx.conf` reaches the same file. `.` is the current directory, `..` the parent, `~` your home.', 'Scripts and Dockerfiles should usually use absolute paths so they don’t depend on where they’re run from.'],
      c: ['warn', 'A script that does `rm -rf data/` with a relative path deletes a different folder depending on where it’s run from.'],
      o: { note: { t: '/etc/nginx/nginx.conf  (absolute)\nnginx/nginx.conf from /etc  (relative)\n../log from /var/lib  →  /var/log' } }, m: ['/etc', 'relative', '—', '—'] },
    { tag: 'CONCEPT', n: 'Key dirs', h: 'The directories you’ll use most',
      p: ['**/etc**: system and service configuration (`/etc/nginx`, `/etc/ssh/sshd_config`). **/var**: changing data: logs in `/var/log`, databases in `/var/lib`. **/home**: users’ personal folders; **/root** is root’s home. **/usr**: installed programs (`/usr/bin`) and libraries. **/tmp**: temporary files, often cleared on reboot. **/opt** and **/srv**: optional apps and served data.', ''],
      c: ['key', 'Config in /etc, logs in /var/log, data in /var/lib, programs in /usr/bin.'],
      add: ['etc', 'home', 'usr', 'tmp'], f: [['root', 'etc', 'dim'], ['root', 'var', 'dim'], ['root', 'home', 'dim'], ['root', 'usr', 'dim'], ['root', 'tmp', 'dim']], o: { note: { t: '/etc/nginx/nginx.conf · /var/log/nginx/error.log · /var/lib/postgresql · /usr/bin/python3' } } },
    { tag: 'CONCEPT', n: 'Everything is a file', h: '"Everything is a file"',
      p: ['Linux exposes many things through the file tree: devices in `/dev` (`/dev/sda` is a disk), live kernel and process information in `/proc` (`/proc/cpuinfo`, `/proc/<pid>/`), and system settings in `/sys`.', 'That’s why ordinary tools like `cat` and `grep` can inspect the system: `cat /proc/meminfo`.'],
      c: ['tip', '`/proc/<pid>/environ` and `/proc/<pid>/cmdline` show how a running process was started, a handy debugging trick.'],
      o: { note: { t: 'cat /proc/cpuinfo · ls /dev · cat /proc/1/cmdline' } } },
    { tag: 'SOLUTION', n: 'Find things', h: 'Finding files and space hogs',
      p: ['`find /etc -name "*.conf"` searches by name; `find /var/log -mtime -1` finds files changed in the last day; `which python3` shows which program runs for a command. Disk filling up? `df -h` shows space per filesystem; `du -sh /var/* | sort -h` shows which directories are biggest.', ''],
      c: ['warn', 'A full disk breaks databases and logging silently. Check `df -h` early when things act strange.'],
      o: { note: { t: 'asha@web-01:~$ sudo du -sh /var/* | sort -h | tail -3\n1.2G /var/cache\n3.8G /var/lib\n14G  /var/log   ← huge logs' }, var: { s: 'hot', badge: '14G logs' } }, m: ['/var', 'absolute', '+/var/log', '!91%'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: the filesystem',
      table: [['Path', 'Holds'], ['/', 'Root of the single tree'], ['/etc', 'Configuration'], ['/var/log', 'Logs'], ['/var/lib', 'Service data (DBs)'], ['/home, /root', 'User homes'], ['/usr/bin', 'Programs'], ['/tmp', 'Temporary files'], ['/proc, /dev', 'Processes and devices as files']],
      notes: ['Commands: pwd, ls -lh, cd, find, which, df -h, du -sh.'],
      c: ['tip', 'On a new server, look in /etc for config and /var/log for logs first.'],
      o: { var: { s: '', badge: null } } },
  ],
  code: { title: 'BASH', src: `pwd                                  # where am I?
cd /var/log && ls -lht | head        # newest logs first
cd -                                 # back to previous directory
find /etc -name "*.conf" | head      # config files
which python3                        # which binary runs
df -h                                # free space per filesystem
sudo du -sh /var/* | sort -h         # biggest directories
cat /proc/meminfo | head -3          # kernel info as files` },
  quiz: [
    ['Where do system configuration files usually live?', ['/var', '/etc', '/tmp'], 1, '/etc holds config.'],
    ['Which path is absolute?', ['../log', '/var/log/nginx', 'nginx/conf'], 1, 'It starts at /.'],
    ['Disk is full; which command finds the biggest directories?', ['ls', 'du -sh /var/* | sort -h', 'pwd'], 1, 'du measures directory sizes.'],
  ],
},

'files-text': {
  min: 12,
  learn: ['Create, copy, move and delete files safely', 'Read files with cat, less, head and tail', 'Follow logs live with tail -f', 'Search text with grep', 'Find files with find', 'Transform text with cut, sort, uniq, sed and awk'],
  met: ['Task', 'Command', 'Lines', 'Time'],
  nodes: {
    log: { k: 'doc', x: 150, y: 230, l: 'access.log', i: 'doc', sub: '2.1 million lines', w: 180, h: 80 },
    p1: { x: 400, y: 230, l: 'grep', i: 'filter', sub: 'keep matching', w: 140 },
    p2: { x: 600, y: 230, l: 'awk / cut', i: 'cut', sub: 'pick columns', w: 150 },
    p3: { x: 800, y: 230, l: 'sort | uniq -c', i: 'chart', sub: 'count', w: 170 },
    out: { k: 'text', x: 500, y: 420, w: 640, l: 'OUTPUT', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'The question', h: '"Which IPs are hammering us with errors?"',
      p: ['At 2 a.m. the API is returning 500 errors. You have a 2-million-line access log and no fancy tooling. In five minutes you need to know which endpoints fail and which clients are involved.', 'Linux text tools answer questions like this in one line.'],
      c: ['key', 'Text tools + pipes turn huge logs into answers without opening an editor.'],
      show: ['log'], m: ['investigate', '—', '2.1M', '?'] },
    { tag: 'SOLUTION', n: 'Files', h: 'Managing files: touch, mkdir, cp, mv, rm',
      p: ['`mkdir -p app/logs` creates nested folders; `touch notes.txt` creates an empty file; `cp a b` copies (`cp -r` for folders); `mv a b` moves or renames; `rm file` deletes (`rm -r` for folders).', 'There is **no recycle bin**: `rm` is permanent.'],
      c: ['warn', 'Never run `rm -rf` with a variable or wildcard you haven’t double-checked. `rm -rf $DIR/` with an empty $DIR deletes `/`. Use `rm -ri` when unsure.'],
      o: { out: { t: 'mkdir -p app/logs · cp -r app app.bak · mv old.log archive/ · rm -i tmp.txt' } }, m: ['manage files', 'cp, mv, rm', '—', '—'] },
    { tag: 'SOLUTION', n: 'Read', h: 'Reading files: cat, less, head, tail',
      p: ['`cat` dumps a small file. `less` pages through big files (`/` to search, `G` end, `q` quit) without loading them fully. `head -20` shows the first lines; `tail -50` the last.', '`tail -f /var/log/nginx/error.log` **follows** a log live as new lines arrive; `Ctrl+C` stops.'],
      c: ['tip', '`less +F file` is like `tail -f`, but you can press Ctrl+C to scroll back and `F` to resume following.'],
      o: { out: { t: 'tail -f /var/log/nginx/error.log\n2026/11/27 02:14:07 upstream timed out (110) while reading response…' } }, m: ['read logs', 'tail -f', 'live', '—'] },
    { tag: 'SOLUTION', n: 'grep', h: 'grep: find the lines that matter',
      p: ['`grep " 500 " access.log` keeps lines containing ` 500 `. Useful options: `-i` ignore case, `-v` invert (lines NOT matching), `-c` count, `-n` line numbers, `-r` search folders recursively, `-E` extended regex, `-C 3` show 3 lines of context.', 'Here: 18,402 of 2.1 million lines are errors.'],
      c: ['tip', '`grep -rn "DATABASE_URL" /etc /opt/app` finds where a setting is defined.'],
      add: ['p1'], o: { out: { t: 'grep " 500 " access.log | wc -l\n18402' } }, f: [['log', 'p1', 'good', '2.1M lines']], m: ['filter', 'grep', '+18,402', '1.2 s'] },
    { tag: 'SOLUTION', n: 'Columns', h: 'Pick columns with awk or cut',
      p: ['Access log lines are space-separated: IP is field 1, path is field 7, status field 9. `awk ’{print $1}’` prints the first field; `cut -d" " -f7` does the same with a delimiter. `awk` can also filter: `awk ’$9 == 500 {print $7}’`.', ''],
      c: ['tip', 'awk is a small programming language; the one-liners `{print $N}` and `$N == value` cover most needs.'],
      add: ['p2'], o: { out: { t: 'awk ’$9 == 500 {print $7}’ access.log | head -3\n/v1/orders\n/v1/orders\n/v1/payments' } }, f: [['log', 'p1', 'good'], ['p1', 'p2', 'good', 'error lines']], m: ['columns', 'awk', '18,402', '1.4 s'] },
    { tag: 'SOLUTION', n: 'Count', h: 'Count with sort | uniq -c',
      p: ['`sort | uniq -c | sort -rn | head` is the classic "top N" pipeline: sort so duplicates are adjacent, count them, sort by count descending, show the top.', 'Result: 91% of errors hit `POST /v1/payments`, and one IP is responsible for 60% of them, a broken partner integration retrying in a loop.'],
      c: ['key', '`… | sort | uniq -c | sort -rn | head` answers "what are the most common X?" for any X.'],
      add: ['p3', 'out'], o: { out: { s: 'good', t: 'awk ’$9==500 {print $1}’ access.log | sort | uniq -c | sort -rn | head -3\n  11042 203.0.113.50\n   2210 198.51.100.7\n    905 192.0.2.33' } }, f: [['log', 'p1', 'good'], ['p1', 'p2', 'good'], ['p2', 'p3', 'good'], ['p3', 'out', 'good', 'top IPs']], d: ['+ Culprit found: 203.0.113.50'], m: ['top N', 'sort | uniq -c', '3', '+2 s'] },
    { tag: 'SOLUTION', n: 'sed & find', h: 'Edit streams with sed, locate files with find',
      p: ['`sed ’s/old/new/g’ file` replaces text in the output; `sed -i` edits the file in place (keep a backup: `sed -i.bak`). `find /var/log -name "*.gz" -mtime +30 -delete` removes compressed logs older than 30 days; `find . -type f -size +100M` finds large files.', ''],
      c: ['warn', 'Test `find … -delete` or `sed -i` without the destructive flag first, and look at what matches.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: files & text',
      table: [['Need', 'Command'], ['Create / copy / move / delete', 'mkdir -p, touch, cp -r, mv, rm (-i)'], ['Read', 'cat, less, head, tail'], ['Follow live', 'tail -f'], ['Search lines', 'grep -i -v -c -r -C'], ['Pick columns', 'awk ’{print $1}’, cut'], ['Top N', 'sort | uniq -c | sort -rn | head'], ['Replace text', 'sed ’s/a/b/g’'], ['Find files', 'find PATH -name -mtime -size']],
      c: ['tip', 'Build one-liners incrementally and check each step’s output.'] },
  ],
  code: { title: 'BASH', src: `tail -f /var/log/nginx/access.log                     # watch live
grep -c " 500 " access.log                            # how many errors
awk '$9 == 500 {print $7}' access.log | sort | uniq -c | sort -rn | head   # failing paths
awk '$9 == 500 {print $1}' access.log | sort | uniq -c | sort -rn | head   # noisy IPs
grep -rn "DATABASE_URL" /opt/app                      # where is a setting defined
sed -i.bak 's/LOG_LEVEL=debug/LOG_LEVEL=info/' .env   # edit with backup
find /var/log -name "*.gz" -mtime +30 -print          # check first…
# find /var/log -name "*.gz" -mtime +30 -delete       # …then delete` },
  quiz: [
    ['Which command follows a log file live?', ['cat -f', 'tail -f', 'less -q'], 1, 'tail -f streams new lines.'],
    ['Classic pipeline for "most common values"?', ['ls | wc', 'sort | uniq -c | sort -rn | head', 'grep | rm'], 1, 'Sort, count, rank.'],
    ['Is there a recycle bin for rm?', ['Yes, ~/.trash', 'No, rm is permanent', 'Only for root'], 1, 'Be careful with rm -rf.'],
  ],
},

'editors': {
  min: 8,
  learn: ['Edit files with nano', 'Survive vim: insert, save, quit', 'Edit protected files with sudoedit / sudo', 'Make backups before editing configs', 'Validate configs before reloading services'],
  met: ['Editor', 'Steps to save', 'Backup', 'Config valid'],
  nodes: {
    file: { k: 'doc', x: 170, y: 230, l: '/etc/nginx/nginx.conf', i: 'doc', w: 230, h: 80 },
    ed: { x: 480, y: 230, l: 'Editor', i: 'code', sub: 'nano / vim', w: 160 },
    chk: { x: 760, y: 230, l: 'nginx -t', i: 'check', sub: 'validate', w: 160 },
    keys: { k: 'text', x: 480, y: 420, w: 620, l: 'KEYS', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'No GUI', h: 'No VS Code on the server',
      p: ['Servers have no graphical editor. To change a config file, like adding a domain to nginx or raising a limit, you edit it in the terminal.', 'You need one editor you’re comfortable with and enough vim to escape when it opens unexpectedly (for example during `git commit`).'],
      c: ['key', 'Learn nano for comfort and the vim basics for survival.'],
      show: ['file'], m: ['—', '—', 'no', '?'] },
    { tag: 'SOLUTION', n: 'nano', h: 'nano: simple and on-screen',
      p: ['`nano file.txt` opens the file; you type immediately. The shortcuts are listed at the bottom (`^` means Ctrl): **Ctrl+O** then Enter saves, **Ctrl+X** exits, **Ctrl+W** searches, **Ctrl+K** cuts a line, **Ctrl+U** pastes.', 'Perfect for quick config edits.'],
      c: ['tip', 'Run `nano -l` to show line numbers, handy when an error says "line 42".'],
      add: ['ed', 'keys'], o: { ed: { l: 'nano' }, keys: { t: 'Ctrl+O save · Ctrl+X exit · Ctrl+W search · Ctrl+K cut line · Ctrl+U paste' } }, f: [['file', 'ed', 'good', 'open']], m: ['nano', '2', 'no', '?'] },
    { tag: 'SOLUTION', n: 'vim', h: 'vim: the survival kit',
      p: ['vim has **modes**. It opens in normal mode, where keys are commands. Press **i** to insert text, **Esc** to go back to normal mode, then type **:wq** + Enter to save and quit, or **:q!** to quit without saving.', 'Also useful: `/word` search, `dd` delete line, `u` undo, `:set number`.'],
      c: ['key', 'Stuck in vim? Press Esc, type `:q!`, press Enter. You’re out, with no changes saved.'],
      o: { ed: { l: 'vim' }, keys: { t: 'i insert · Esc normal mode · :wq save+quit · :q! quit without saving · /word search · u undo' } }, m: ['vim', '3', 'no', '?'] },
    { tag: 'SOLUTION', n: 'Protected files', h: 'Editing system files safely',
      p: ['Files in `/etc` belong to root. Use `sudoedit /etc/nginx/nginx.conf` (or `sudo nano …`). `sudoedit` edits a temporary copy as you and writes it back with root permissions, which is safer than running the whole editor as root.', 'Always keep a backup first: `sudo cp nginx.conf nginx.conf.bak.$(date +%F)`.'],
      c: ['warn', 'Editing a production config without a backup turns a typo into an outage with no quick rollback.'],
      o: { keys: { t: 'sudo cp nginx.conf nginx.conf.bak.2026-11-27\nsudoedit /etc/nginx/nginx.conf' } }, m: ['sudoedit', '2', '+yes', '?'] },
    { tag: 'SOLUTION', n: 'Validate', h: 'Validate before you reload',
      p: ['Most services can check their config: `sudo nginx -t`, `sudo sshd -t`, `docker compose config`. Only reload if the check passes: `sudo nginx -t && sudo systemctl reload nginx`.', 'A broken nginx config with a blind restart takes every site on the server down.'],
      c: ['key', 'Edit → backup → validate → reload. Never skip validation on production.'],
      add: ['chk'], o: { chk: { s: 'good', badge: 'OK' } }, f: [['file', 'ed', 'good'], ['ed', 'chk', 'good', 'nginx -t'], ['chk', 'file', 'good', 'reload if OK']], m: ['nano', '2', 'yes', '+yes'] },
    { tag: 'CASE', n: 'Typo', h: 'Case: the missing semicolon',
      p: ['You add `server_name api.foodapp.in` but forget the `;`. `nginx -t` reports: `unexpected "}" in /etc/nginx/sites-enabled/api:12`. Open with `nano -l`, jump to line 12 (Ctrl+_), fix, re-test, reload. Users never noticed.', ''],
      c: ['tip', 'Error messages usually include file and line number. Read them before guessing.'],
      o: { chk: { s: 'bad', badge: 'line 12' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: editing on servers',
      table: [['Task', 'Keys / command'], ['nano save / exit', 'Ctrl+O, Ctrl+X'], ['vim insert', 'i'], ['vim save+quit', 'Esc :wq'], ['vim quit, no save', 'Esc :q!'], ['Edit as root safely', 'sudoedit FILE'], ['Backup first', 'cp file file.bak.$(date +%F)'], ['Validate', 'nginx -t, sshd -t, compose config']],
      c: ['tip', 'For bigger changes, keep configs in git and deploy them instead of editing live.'],
      o: { chk: { s: 'good', badge: 'OK' } } },
  ],
  code: { title: 'BASH', src: `sudo cp /etc/nginx/sites-available/api /etc/nginx/sites-available/api.bak.$(date +%F)
sudoedit /etc/nginx/sites-available/api        # or: sudo nano -l …
sudo nginx -t && sudo systemctl reload nginx   # validate, then reload

# vim survival: i (insert) · Esc · :wq (save+quit) · :q! (quit, discard)
export EDITOR=nano                             # make git/crontab open nano` },
  quiz: [
    ['How do you quit vim without saving?', ['Ctrl+C', 'Esc then :q!', 'Ctrl+X'], 1, 'Esc returns to normal mode; :q! discards.'],
    ['Safest way to edit a root-owned config?', ['chmod 777 the file', 'sudoedit FILE after making a backup', 'Edit as root in a GUI'], 1, 'Edit a copy, keep a backup.'],
    ['Before reloading nginx after an edit…', ['Reboot', 'Run nginx -t', 'Delete logs'], 1, 'Validate first.'],
  ],
},
};
