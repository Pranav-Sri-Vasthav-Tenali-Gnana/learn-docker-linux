// Module 02 · Users, Permissions & Packages (detailed)
export default {
'users-groups': {
  min: 13,
  learn: ['Explain what a Linux user really is (a number, not a name)', 'Read /etc/passwd and /etc/group', 'Create human and service accounts with useradd', 'Use groups to share access without sharing passwords', 'Apply least privilege: one service, one user', 'Lock and remove accounts cleanly'],
  met: ['Accounts on box', 'Shared logins', 'Blast radius', 'Audit trail'],
  nodes: {
    asha: { k: 'user', x: 110, y: 110, l: 'asha', sub: 'uid 1001' },
    ravi: { k: 'user', x: 110, y: 250, l: 'ravi', sub: 'uid 1002' },
    api: { x: 110, y: 400, l: 'svc: api', i: 'server', sub: 'uid 998 · no login', w: 170 },
    kern: { x: 470, y: 250, l: 'Kernel', i: 'shield', sub: 'checks uid / gid on every access', w: 230 },
    files: { k: 'db', x: 830, y: 140, l: 'Files', i: 'folder', sub: '/srv/app · /var/log/api', w: 210, h: 76 },
    passwd: { k: 'doc', x: 830, y: 330, l: '/etc/passwd', i: 'doc', sub: 'name → uid, home, shell', w: 210 },
    note: { k: 'text', x: 470, y: 440, w: 360, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'One login', h: 'A startup server where everyone logs in as “ubuntu”',
      p: ['Asha and Ravi run a small team. Their cloud VPS came with one account, `ubuntu`, and everyone (two developers, a contractor, and the deploy script) logs in with it. The API process also runs as `ubuntu`. It works, and nobody thinks about it.', 'Then a log line shows that someone deleted `/srv/app/.env` at 02:14. Who? The audit log just says `ubuntu`. The contractor left last month, but still has the key. And because the API runs as the same user, a bug in the API could have done it too.', 'This lesson is about the most basic security tool Linux gives you: separate **users** and **groups**, so that every action belongs to someone and every process can only touch what it needs.'],
      c: ['warn', 'Shared accounts destroy accountability. You cannot revoke one person’s access or know who did what.'],
      show: ['asha', 'ravi', 'api', 'files', 'note'], o: { asha: { l: 'ubuntu', sub: 'Asha' }, ravi: { l: 'ubuntu', sub: 'Ravi + contractor' }, api: { sub: 'also ubuntu', s: 'bad' }, note: { t: 'Everyone and everything is “ubuntu”. Any of them can read or delete anything.' } },
      f: [['asha', 'files', 'acc2', 'rw'], ['ravi', 'files', 'acc2', 'rw'], ['api', 'files', 'bad', 'rw everything']], m: ['!1', '!4 people', '!whole box', '!none'] },
    { tag: 'CONCEPT', n: 'UID', h: 'A user is just a number the kernel checks',
      p: ['To the kernel, a user is a **UID** (user ID), an integer. Names like `asha` exist only for humans and are mapped to numbers in `/etc/passwd`. UID `0` is **root**, the superuser who bypasses permission checks. UIDs below 1000 (on Debian/Ubuntu) are usually **system accounts** for services; 1000 and up are people.', 'Every process carries the UID of whoever started it. When that process opens a file, the kernel compares the process UID (and its group IDs) with the file’s owner and permission bits. There is no other magic: if the numbers allow it, access is granted.', 'This is also why containers matter here: a process running as UID 0 inside a container is UID 0 to the host kernel unless you change it. We come back to this in the security module.'],
      c: ['key', 'Identity on Linux = UID + a list of GIDs. Names are labels; the kernel only compares numbers.'],
      show: ['asha', 'ravi', 'api', 'kern', 'files', 'passwd', 'note'], o: { asha: { l: 'asha', sub: 'uid 1001' }, ravi: { l: 'ravi', sub: 'uid 1002' }, api: { sub: 'uid 998 · no login', s: '' }, note: { t: 'id asha → uid=1001(asha) gid=1001(asha) groups=1001(asha),27(sudo)' } },
      f: [['asha', 'kern', 'acc2', 'open() as 1001'], ['kern', 'passwd', 'acc2', 'names'], ['kern', 'files', 'good', 'allowed?']], m: ['3', '0', '—', '—'] },
    { tag: 'CONCEPT', n: '/etc/passwd', h: 'Reading /etc/passwd and /etc/group',
      p: ['Each line of `/etc/passwd` has seven colon-separated fields: `asha:x:1001:1001:Asha Rao:/home/asha:/bin/bash`. Name, password placeholder (`x` means the hash lives in `/etc/shadow`, readable only by root), UID, primary GID, a comment, the home directory and the login shell.', 'Service accounts look different: `api:x:998:998::/srv/app:/usr/sbin/nologin`. The shell `nologin` means nobody can log in interactively as this user, even with the right key. `/etc/group` lists groups the same way: `deploy:x:1050:asha,ravi` says Asha and Ravi are members of `deploy`.', 'Never edit these files by hand on a live server; a typo can lock everyone out. Use `useradd`, `usermod`, `groupadd`, or `vipw`/`vigr`, which lock and validate the file.'],
      c: ['tip', '`getent passwd asha` reads the same data but also works when accounts come from LDAP or another directory.'],
      o: { passwd: { sub: 'asha:x:1001:1001::/home/asha:/bin/bash' }, note: { t: 'name : x : uid : gid : comment : home : shell' } }, f: [['kern', 'passwd', 'acc2', 'lookup']] },
    { tag: 'SOLUTION', n: 'One per person', h: 'Give every human their own account',
      p: ['Create a personal account for each person: `sudo useradd -m -s /bin/bash -c "Asha Rao" asha`. `-m` creates the home directory, `-s` sets the shell. Put each person’s public SSH key in their own `~/.ssh/authorized_keys`, then disable the shared `ubuntu` login.', 'Now the auth log shows `Accepted publickey for ravi`, `sudo: asha : COMMAND=/usr/bin/systemctl restart api`. When the contractor leaves you run `sudo usermod -L -e 1 contractor` (lock the password and expire the account) and remove their key. Nobody else is affected.', 'On Debian/Ubuntu, `adduser` is a friendlier interactive wrapper around `useradd`. In scripts and Dockerfiles, prefer `useradd` with explicit flags so the result is predictable.'],
      c: ['key', 'One person, one account, one key. Offboarding becomes a single command instead of a password rotation for the whole team.'],
      o: { note: { t: 'auth.log: sudo: asha : COMMAND=/usr/bin/systemctl restart api' } }, d: ['+ Every action is attributed to a person', '+ Offboarding one person no longer affects others', '- The shared “ubuntu” login is disabled'], m: ['+3', '+0', '!whole box', '+per person'] },
    { tag: 'SOLUTION', n: 'Groups', h: 'Groups share access without sharing logins',
      p: ['Asha and Ravi both need to deploy files to `/srv/app`. Instead of making the directory world-writable, create a group: `sudo groupadd deploy`, add both people with `sudo usermod -aG deploy asha` (the `-a` is critical: without it, `-G` *replaces* all their groups), and make the directory belong to the group.', 'A process has one **primary group** (used for new files) and a list of **supplementary groups**. Group membership is read at login, so after `usermod -aG` the user must log out and back in (or run `newgrp deploy`) before `id` shows the new group.', 'Well-known groups grant well-known powers: `sudo` (or `wheel` on RHEL) may use sudo, `adm` can read logs in `/var/log`, and `docker` can talk to the Docker daemon, which is effectively root. Treat membership of those groups as an admin decision.'],
      c: ['warn', 'Adding someone to the `docker` group gives them root on the host: they can start a container that mounts `/` and edit anything.'],
      o: { files: { sub: '/srv/app  owner root  group deploy' }, note: { t: 'usermod -aG deploy asha   (-a = append; forget it and other groups are removed)' } }, f: [['asha', 'files', 'good', 'via group deploy'], ['ravi', 'files', 'good', 'via group deploy']], d: ['+ Shared directory access through the deploy group'], m: ['3', '0', '!whole box', 'per person'] },
    { tag: 'PROBLEM', n: 'App as human', h: 'The API still runs as a person’s account',
      p: ['The API was started by Asha, so it runs as UID 1001. That process can read Asha’s SSH keys, her shell history and anything else in `/home/asha`. If an attacker finds a path-traversal bug in the API, they inherit all of Asha’s access, including her sudo rights if a password is cached.', 'Equally bad: if Asha leaves and her account is removed, the service breaks. Services should never depend on a human’s account existing.'],
      c: ['warn', 'Whatever user a process runs as is exactly what an attacker gets when they exploit that process.'],
      o: { api: { l: 'api (as asha)', sub: 'uid 1001', s: 'bad' }, note: { t: 'Exploit in API → read /home/asha/.ssh/id_ed25519 → pivot to other servers' } }, f: [['api', 'kern', 'bad', 'as 1001'], ['kern', 'files', 'bad', '~asha/.ssh readable']], m: ['3', '0', '!asha’s files', 'per person'] },
    { tag: 'SOLUTION', n: 'Service user', h: 'Least privilege: a system user per service',
      p: ['Create a dedicated, non-login system account: `sudo useradd --system --no-create-home --shell /usr/sbin/nologin --home-dir /srv/app api`. `--system` picks a UID from the system range and skips password aging. Make it own only the directories it must write: `sudo chown -R api:api /var/lib/api /var/log/api`.', 'The application code itself can stay owned by `root` or `deploy` and merely be *readable* by `api`. That way a compromised process cannot rewrite its own code to persist. The systemd unit then says `User=api` and `Group=api`, which you will write in Module 03.', 'This is the single most effective hardening step, and the exact same idea is used in Dockerfiles with `USER app`.'],
      c: ['key', 'One service, one user, owning only what it writes. Code readable, data writable, everything else invisible.'],
      o: { api: { l: 'svc: api', sub: 'uid 998 · nologin', s: 'good' }, files: { sub: 'code: root (r) · data: api (rw)' }, note: { t: 'useradd --system --shell /usr/sbin/nologin api' } }, f: [['api', 'kern', 'good', 'as 998'], ['kern', 'files', 'good', 'only /var/lib/api']], d: ['+ API runs as its own system user', '+ Exploit is contained to the API’s data'], m: ['4', '0', '+api data only', 'per person'] },
    { tag: 'CASE', n: 'Containers', h: 'Case: users inside containers',
      p: ['A container image has its own `/etc/passwd`, but the UIDs are interpreted by the **host** kernel. If the image runs as UID 1000 and you bind-mount a host directory, files are created as host UID 1000, whoever that happens to be on the host. This explains a classic surprise: files appearing on your laptop owned by a stranger or by root.', 'Most official images run as root by default. Good images create a user (`RUN useradd -r -u 10001 app`) and switch to it (`USER app`). You can also override at runtime with `docker run --user 10001:10001`.'],
      c: ['tip', 'Pick fixed, high UIDs (e.g. 10001) for container users so they never collide with real host accounts.'],
      o: { note: { t: 'docker run --user 10001:10001 … → host sees files owned by 10001' } }, f: [['api', 'kern', 'acc2', 'uid 10001 from container']] },
    { tag: 'SOLUTION', n: 'Offboarding', h: 'Locking, expiring and removing accounts',
      p: ['When someone leaves: lock the account (`usermod -L`), expire it (`chage -E 0 name` or `usermod -e 1`), remove their SSH keys, then kill their sessions (`pkill -u name`). Keep the account (and its UID) for a while so files and logs still map to a name; delete later with `userdel -r name` once you have archived anything important.', 'Review accounts periodically: `getent passwd | awk -F: \'$3 >= 1000\'` lists human accounts, `getent group sudo` lists admins. Anything you cannot explain should go.'],
      c: ['tip', 'Reusing a deleted UID for a new person gives them ownership of the old person’s leftover files. Let the system pick new UIDs.'],
      o: { ravi: { l: 'contractor', sub: 'locked · expired', s: 'bad' }, note: { t: 'usermod -L contractor; chage -E 0 contractor; pkill -u contractor' } }, f: [], m: ['3', '+0', '+api data only', '+per person'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: users and groups',
      table: [['Concept', 'What to remember'], ['UID / GID', 'Numbers the kernel checks; 0 = root'], ['/etc/passwd', 'name:x:uid:gid:comment:home:shell'], ['/etc/shadow', 'Password hashes, root-only'], ['Human accounts', 'One per person, own SSH key'], ['Groups', 'Share access; usermod -aG (never forget -a)'], ['Service accounts', '--system, nologin shell, owns only its data'], ['Powerful groups', 'sudo/wheel, adm, docker (= root)'], ['Offboarding', 'lock, expire, remove keys, kill sessions']],
      c: ['tip', 'Next: once identities are clean, permission bits decide what each identity may do.'],
      o: { asha: { l: 'asha', sub: 'uid 1001' }, ravi: { l: 'ravi', sub: 'uid 1002', s: '' }, note: { t: 'Every action has a name; every service has its own small box.' } }, f: [['asha', 'files', 'good', 'deploy group'], ['ravi', 'files', 'good', 'deploy group'], ['api', 'files', 'good', 'own data']], m: ['4', '0', 'api data only', 'per person'] },
  ],
  code: { title: 'BASH', src: `# Who am I, and what can I do?
id                                   # uid, gid, groups
getent passwd asha                   # account entry
getent group sudo                    # who are the admins?

# Human accounts
sudo useradd -m -s /bin/bash -c "Asha Rao" asha
sudo install -d -m 700 -o asha -g asha /home/asha/.ssh
sudo install -m 600 -o asha -g asha asha.pub /home/asha/.ssh/authorized_keys

# Shared deploy group
sudo groupadd deploy
sudo usermod -aG deploy asha         # -a = append!
sudo usermod -aG deploy ravi
sudo chgrp -R deploy /srv/app && sudo chmod -R g+rwX /srv/app

# Service account for the API (no login, no home)
sudo useradd --system --no-create-home --home-dir /srv/app \\
  --shell /usr/sbin/nologin api
sudo install -d -o api -g api -m 750 /var/lib/api /var/log/api

# Offboarding
sudo usermod -L contractor && sudo chage -E 0 contractor
sudo pkill -u contractor
# later: sudo userdel -r contractor

# In a Dockerfile
# RUN useradd -r -u 10001 -s /usr/sbin/nologin app
# USER app` },
  quiz: [
    ['What does the kernel actually compare when you open a file?', ['Your username', 'Your UID and group IDs against the file’s owner and mode', 'Your password'], 1, 'Names are only labels for humans.'],
    ['Why is the -a in usermod -aG important?', ['It adds a home directory', 'Without it, -G replaces the user’s existing groups', 'It makes the user an admin'], 1, 'Forgetting -a can silently remove someone from sudo.'],
    ['Best account for running a web API?', ['root', 'The developer who deployed it', 'A dedicated system user with a nologin shell'], 2, 'Least privilege limits what an exploit can reach.'],
  ],
},

'permissions': {
  min: 14,
  learn: ['Read the rwx string in ls -l', 'Know what r, w and x mean for files vs directories', 'Use chmod in symbolic and octal form', 'Change ownership with chown and chgrp', 'Understand umask and default permissions', 'Use setgid directories for shared folders', 'Recognise and fix permission denied errors'],
  met: ['Mode', 'Owner:group', 'Who can read secrets', 'Errors'],
  nodes: {
    ls: { k: 'text', x: 300, y: 80, w: 560, l: 'ls -l', t: '-rw-r--r-- 1 asha deploy 312 Nov 2 10:04 .env' },
    u: { x: 150, y: 230, l: 'user (owner)', i: 'user', sub: 'rw-', w: 170 },
    g: { x: 370, y: 230, l: 'group', i: 'grid', sub: 'r--', w: 150 },
    o: { x: 570, y: 230, l: 'others', i: 'globe', sub: 'r--', w: 150 },
    file: { k: 'doc', x: 860, y: 130, l: '.env', i: 'key', sub: 'DB password inside', w: 180 },
    proc: { x: 860, y: 330, l: 'Process', i: 'play', sub: 'uid 998 (api)', w: 180 },
    note: { k: 'text', x: 370, y: 420, w: 580, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'The leak', h: 'A secrets file anyone on the server can read',
      p: ['The team’s `.env` file holds the production database password. `ls -l` shows `-rw-r--r-- asha deploy .env`. That trailing `r--` means **every** user on the machine can read it: the contractor’s old account, the `www-data` user running a PHP blog someone installed, and any compromised process.', 'Meanwhile the API service user `api` gets `Permission denied` writing to its log directory, so someone “fixed” that last week with `chmod -R 777 /var/log/api`. Two opposite mistakes, both caused by not reading permission bits.', 'In this lesson you will learn to read those ten characters fluently and set them precisely.'],
      c: ['warn', '`chmod 777` is never the fix. It hides the real question: which user needs which access?'],
      show: ['ls', 'u', 'g', 'o', 'file', 'note'], o: { o: { s: 'bad' }, note: { t: 'Others can read .env  →  every account and process on the box sees the DB password' } }, f: [['o', 'file', 'bad', 'read']], m: ['!644', 'asha:deploy', '!everyone', '!1 (api logs)'] },
    { tag: 'CONCEPT', n: 'rwx string', h: 'Reading the ten characters',
      p: ['`-rw-r--r--` splits into a **type** character and three triplets. Type: `-` regular file, `d` directory, `l` symlink. Then **user** (owner) `rw-`, **group** `r--`, **others** `r--`. Each triplet is read, write, execute; a dash means “not granted”.', 'The kernel checks only **one** triplet: if you are the owner, it uses the user bits; else if you are in the file’s group, the group bits; else the others bits. It does not fall through, so an owner with `---` cannot read their own file even if others can.', 'Root (UID 0) skips these checks for reading and writing, which is why root should be used rarely.'],
      c: ['key', 'Owner? use user bits. In group? use group bits. Otherwise others. Exactly one triplet applies.'],
      add: ['proc'], o: { o: { s: '' }, u: { s: 'acc2' }, note: { t: '-  rw-  r--  r--  =  type · user · group · others' } }, f: [['proc', 'o', 'acc2', 'api is not owner, not in group'], ['o', 'file', 'acc2', 'r-- applies']] },
    { tag: 'CONCEPT', n: 'Dirs differ', h: 'r, w and x mean different things on directories',
      p: ['On a **file**: `r` read contents, `w` modify contents, `x` run it as a program. On a **directory**: `r` list the names inside, `w` create, delete or rename entries, `x` *enter* it and access things inside by name (also called “search”).', 'This produces surprises. To read `/srv/app/config/app.yml`, a user needs `x` on `/`, `/srv`, `/srv/app` and `/srv/app/config`, plus `r` on the file. And deleting a file needs `w` on the *directory*, not on the file: you can delete a read-only file if you can write to its folder.', 'The sticky bit (`t`, as in `drwxrwxrwt /tmp`) fixes the shared-directory case: anyone can create files, but only the owner can delete theirs.'],
      c: ['tip', '`namei -l /srv/app/config/app.yml` shows permissions for every directory on the path, perfect for debugging “Permission denied”.'],
      o: { ls: { t: 'drwxr-x--- 2 api api 4096 /var/lib/api\n-rw-r----- 1 root api  312 /srv/app/.env' }, note: { t: 'dir x = may enter · dir w = may create/delete entries · file x = may execute' } }, f: [] },
    { tag: 'SOLUTION', n: 'chmod', h: 'chmod: symbolic and octal',
      p: ['Symbolic form says who and what: `chmod o-r .env` (remove read from others), `chmod g+w file`, `chmod u=rwx,g=rx,o= script.sh`. Use `X` (capital) in recursive changes to add execute only on directories: `chmod -R g+rwX /srv/app`.', 'Octal form sets everything at once: read=4, write=2, execute=1, summed per triplet. `640` = `rw-r-----`, `600` = `rw-------`, `755` = `rwxr-xr-x`, `750` = `rwxr-x---`. Octal is concise and unambiguous in scripts and Dockerfiles.', 'For the secrets file: owner root can write it, group `api` can read it, others nothing, so `chown root:api .env && chmod 640 .env`.'],
      c: ['key', 'Memorise four modes: 600/640 for secrets, 644 for public files, 755 for programs and directories, 750 for private directories.'],
      o: { ls: { t: '-rw-r----- 1 root api 312 Nov 2 10:04 .env' }, u: { sub: 'rw- (root)' }, g: { sub: 'r-- (api)', s: 'good' }, o: { sub: '---', s: 'good' }, note: { t: 'chown root:api .env && chmod 640 .env' } }, f: [['proc', 'g', 'good', 'api is in group'], ['g', 'file', 'good', 'r-- read OK'], ['o', 'file', 'bad', 'denied']], d: ['+ Only root (write) and the api group (read) see the secret', '- Others lose read access'], m: ['+640', '+root:api', '+api only', '1'] },
    { tag: 'SOLUTION', n: 'chown', h: 'Ownership: chown and chgrp',
      p: ['Ownership answers *whose* bits apply. `chown api:api /var/log/api` sets user and group; `chown :deploy dir` or `chgrp deploy dir` changes only the group; `-R` recurses. Only root can give a file to another user, otherwise users could dodge disk quotas or frame each other.', 'Now the log directory can be fixed properly: undo the 777 with `chmod 750 /var/log/api` and make the service the owner with `chown api:api /var/log/api`. The API can write, admins in the `api` group can read, and nobody else can see logs that may contain user data.'],
      c: ['tip', 'Ask “who must write this?” and make that user the owner. Ask “who must read it?” and make that the group.'],
      o: { ls: { t: 'drwxr-x--- 2 api api 4096 /var/log/api   (was drwxrwxrwx)' }, note: { t: 'chown -R api:api /var/log/api && chmod 750 /var/log/api' } }, d: ['+ API writes its logs as owner', '- World-writable 777 removed'], m: ['750', 'api:api', 'api only', '+0'] },
    { tag: 'CONCEPT', n: 'umask', h: 'umask: why new files are 644',
      p: ['New files start from `666` and directories from `777`, and the **umask** removes bits. The common default umask `022` removes write for group and others, producing `644` files and `755` directories. A umask of `027` gives `640` and `750`: nothing for others at all.', 'Services can set their own umask (systemd’s `UMask=0027`), so files they create are private by default. Check yours with `umask`; it is per-process and inherited by children.'],
      c: ['tip', 'For services that write sensitive data, set `UMask=0027` or `0077` rather than fixing permissions after the fact.'],
      o: { note: { t: '666 − 022 = 644 (file) · 777 − 022 = 755 (dir) · umask 027 → 640 / 750' } } },
    { tag: 'SOLUTION', n: 'setgid dir', h: 'Shared folders that stay shared',
      p: ['Asha uploads a file to `/srv/app`; it is created with her *primary* group `asha`, so Ravi (in `deploy`) cannot edit it. The fix is the **setgid** bit on the directory: `chmod 2775 /srv/app` (or `g+s`). New files inside inherit the directory’s group (`deploy`) instead of the creator’s.', 'Combined with a `002` umask for the team, everyone in `deploy` can edit everything in the shared tree. Setgid on a directory shows as `s` in the group execute slot: `drwxrwsr-x`.'],
      c: ['warn', 'setuid/setgid on *executable files* is a different, risky feature (the program runs with the owner’s rights). Audit them with `find / -perm -4000`.'],
      o: { ls: { t: 'drwxrwsr-x 5 root deploy 4096 /srv/app' }, note: { t: 'chmod g+s /srv/app → new files inherit group deploy' } } },
    { tag: 'CASE', n: 'Debugging', h: 'Case: “Permission denied” in four questions',
      p: ['When something fails with `EACCES`: (1) **Who** is the process? `ps -o user,group,cmd -p <pid>` or `id` for your shell. (2) **What** is the file’s owner, group and mode? `ls -l`. (3) Can it **traverse** every parent directory? `namei -l path`. (4) Is something else involved, such as a read-only mount, SELinux/AppArmor, or an ACL (a `+` at the end of the mode, view with `getfacl`)?', 'In containers, add a fifth question: are the UIDs inside the container the ones you expect on the host? A bind-mounted directory owned by host UID 1000 is unwritable to a container process running as 10001.'],
      c: ['key', 'Never guess and chmod. Identify the process identity, then the file and every directory on its path.'],
      o: { note: { t: 'id → ls -l → namei -l → mount/SELinux/ACL → (containers) uid mapping' } }, f: [['proc', 'g', 'acc2', '1 who?'], ['g', 'file', 'acc2', '2 mode? 3 path?']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: file permissions',
      table: [['Thing', 'Example / rule'], ['Mode string', '-rw-r----- = type, user, group, others'], ['Octal', 'r=4 w=2 x=1 → 640, 600, 644, 755, 750'], ['Directory bits', 'r list · w create/delete · x enter'], ['chown', 'chown api:api /var/log/api'], ['umask', '022 → 644/755 · 027 → 640/750'], ['setgid dir', 'chmod g+s shared/ → inherit group'], ['Sticky bit', '/tmp: only owners delete their files'], ['Debug', 'id, ls -l, namei -l, getfacl']],
      c: ['tip', 'Next: when you really do need root, use sudo deliberately.'],
      o: { ls: { t: '-rw-r----- root api .env · drwxr-x--- api api /var/log/api' }, note: { t: 'Precise permissions: secrets 640, private dirs 750, nothing 777.' } }, f: [['g', 'file', 'good', 'api reads'], ['o', 'file', 'bad', 'others denied']], m: ['640', 'root:api', 'api only', '0'] },
  ],
  code: { title: 'BASH', src: `ls -l /srv/app/.env              # -rw-r--r-- ... read the bits
stat -c '%A %a %U:%G %n' /srv/app/.env

# Secrets: root writes, api group reads, others nothing
sudo chown root:api /srv/app/.env
sudo chmod 640 /srv/app/.env

# Service-owned data and log dirs (undo the 777!)
sudo chown -R api:api /var/log/api /var/lib/api
sudo chmod 750 /var/log/api /var/lib/api

# Shared team directory: setgid so new files keep group deploy
sudo chgrp -R deploy /srv/app
sudo chmod -R g+rwX /srv/app
sudo find /srv/app -type d -exec chmod g+s {} +

# Debugging "Permission denied"
id api
namei -l /srv/app/config/app.yml
getfacl /srv/app/config 2>/dev/null
sudo -u api cat /srv/app/.env    # test as the service user

# Audit risky files
sudo find / -xdev -perm -0002 -type f 2>/dev/null   # world-writable
sudo find / -xdev -perm -4000 -type f 2>/dev/null   # setuid binaries` },
  quiz: [
    ['What does chmod 640 give?', ['rw-r-----', 'rwxr-x---', 'rw-rw-rw-'], 0, '6=rw, 4=r, 0=nothing.'],
    ['To delete a file you need…', ['w on the file', 'w (and x) on the directory containing it', 'x on the file'], 1, 'Deleting edits the directory’s entries.'],
    ['A service gets Permission denied writing its log dir. Best fix?', ['chmod -R 777', 'chown the dir to the service user and chmod 750', 'Run the service as root'], 1, 'Give exactly the needed identity the needed access.'],
  ],
},

'sudo-root': {
  min: 12,
  learn: ['Explain why root is dangerous for daily work', 'Use sudo for single commands', 'Understand sudoers and visudo', 'Grant narrow rules instead of full root', 'Avoid common sudo pitfalls (redirection, sudo su)', 'Read the sudo audit trail'],
  met: ['Time as root', 'Logged actions', 'Mistake impact', 'Admins'],
  nodes: {
    user: { k: 'user', x: 110, y: 230, l: 'asha', sub: 'uid 1001' },
    sudo: { x: 380, y: 230, l: 'sudo', i: 'shield', sub: 'checks /etc/sudoers', w: 180 },
    rules: { k: 'doc', x: 380, y: 420, l: '/etc/sudoers.d/', i: 'doc', sub: 'who may run what', w: 210 },
    root: { x: 650, y: 230, l: 'root (uid 0)', i: 'bolt', sub: 'bypasses permission checks', w: 220 },
    sys: { k: 'db', x: 880, y: 120, l: 'System', i: 'gear', sub: 'packages · services · /etc', w: 190, h: 76 },
    log: { k: 'text', x: 820, y: 380, w: 270, l: 'AUTH LOG', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Root shell', h: 'Logged in as root, all day',
      p: ['Ravi got tired of typing passwords and now SSHes in as `root` directly. One evening, cleaning up old builds, he types `rm -rf / srv/app/old` with an accidental space. As root, nothing stops it. Within seconds `/bin`, `/etc` and the database files start disappearing.', 'Root is not just “admin mode”. UID 0 skips file permission checks, can load kernel modules, change any password and read any memory. Spending your whole session as root means every typo, every copy-pasted command and every malicious script runs with unlimited power.'],
      c: ['warn', 'The danger of root is not attackers alone; it is you, tired, at 11 pm.'],
      show: ['user', 'root', 'sys', 'log'], o: { user: { l: 'root', sub: 'logged in directly', s: 'bad' }, log: { t: 'sshd: Accepted publickey for root\n(no record of who, or what they ran)' } }, f: [['user', 'root', 'bad', 'always'], ['root', 'sys', 'bad', 'rm -rf / …']], m: ['!8 h/day', '!0', '!whole system', '!unknown'] },
    { tag: 'CONCEPT', n: 'sudo', h: 'sudo: borrow root for one command',
      p: ['`sudo` runs a single command as another user (root by default) after checking a policy. `sudo systemctl restart api` elevates only that command; the next one runs as you again. It asks for **your** password (not root’s), and caches it for a few minutes.', 'Every use is logged: `sudo: asha : TTY=pts/0 ; PWD=/srv/app ; USER=root ; COMMAND=/usr/bin/systemctl restart api`. On Ubuntu this goes to `/var/log/auth.log` and the journal (`journalctl _COMM=sudo`).', 'The habit to build: work as yourself, prefix only what truly needs privilege, and read the command once more before pressing Enter when it starts with sudo.'],
      c: ['key', 'sudo gives you root for one command, under your own name, with a log entry. That is three improvements at once.'],
      show: ['user', 'sudo', 'root', 'sys', 'log'], o: { user: { l: 'asha', sub: 'uid 1001', s: '' }, log: { t: 'sudo: asha : USER=root ; COMMAND=/usr/bin/systemctl restart api' } }, f: [['user', 'sudo', 'acc2', 'sudo systemctl…'], ['sudo', 'root', 'good', 'one command'], ['root', 'sys', 'good', 'restart api']], d: ['+ Root only for a single command', '+ Every privileged action is logged by name'], m: ['+seconds', '+all', 'one command', '2'] },
    { tag: 'CONCEPT', n: 'sudoers', h: 'The sudoers policy',
      p: ['sudo reads `/etc/sudoers` and files in `/etc/sudoers.d/`. A rule has the shape `who  where=(as_whom)  what`. Ubuntu ships `%sudo ALL=(ALL:ALL) ALL`: members of group `sudo`, on any host, as any user and group, may run anything. RHEL uses `%wheel` the same way.', 'Always edit with `sudo visudo` (or `sudo visudo -f /etc/sudoers.d/deploy`). It locks the file and checks the syntax before saving. A syntax error in a hand-edited sudoers can lock every admin out of sudo, and on a cloud VM without console access that means rebuilding the server.'],
      c: ['warn', 'Never edit sudoers with a plain editor. visudo validates; nano does not.'],
      add: ['rules'], o: { rules: { sub: '%sudo ALL=(ALL:ALL) ALL' } }, f: [['user', 'sudo', 'acc2'], ['sudo', 'rules', 'acc2', 'allowed?'], ['sudo', 'root', 'good']] },
    { tag: 'SOLUTION', n: 'Narrow rules', h: 'Grant exactly the commands needed',
      p: ['The deploy script only needs to restart the API. Rather than adding the `deploy` user to `sudo` (full root), write a narrow rule: `deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart api, /usr/bin/systemctl status api`. Full paths matter, and listing exact arguments stops `systemctl edit` or other subcommands.', '`NOPASSWD` is acceptable for an automation account with a narrow rule; it is a bad idea combined with `ALL`. Check what someone may do with `sudo -l -U deploy`.', 'Be careful which commands you allow: editors (`vim`), pagers (`less`), `find -exec`, `tar`, `cp` and interpreters can all spawn a root shell, so allowing them is the same as allowing everything.'],
      c: ['key', 'Least privilege applies to sudo too: specific users, specific commands, specific arguments.'],
      o: { rules: { sub: 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart api' }, user: { l: 'deploy', sub: 'CI account' } }, f: [['user', 'sudo', 'acc2', 'restart api'], ['sudo', 'rules', 'good', 'matches'], ['sudo', 'root', 'good', 'only that']], d: ['+ CI can restart the API without full root', '- Shell, editors and other commands are not allowed'], m: ['seconds', 'all', '+one service', '2'] },
    { tag: 'PROBLEM', n: 'Pitfalls', h: 'Pitfalls: redirection and sudo su',
      p: ['`sudo echo "vm.swappiness=10" > /etc/sysctl.d/99-swap.conf` fails with “Permission denied”. Why? The redirection `>` is performed by **your** shell before sudo runs. Use `echo … | sudo tee /etc/sysctl.d/99-swap.conf` (or `sudo tee -a` to append), or `sudo sh -c "…"`.', '`sudo su -` or `sudo -i` opens a full root shell. Occasionally useful for a long maintenance task, but the log only records that you became root, not the commands you then ran, and you are back to the always-root problem. Prefer individual sudo commands.'],
      c: ['tip', '`sudoedit /etc/nginx/nginx.conf` edits a temporary copy as you and writes it back as root: your editor never runs privileged.'],
      o: { log: { t: 'sudo: asha : COMMAND=/bin/su -\n(…then nothing is logged)' } }, f: [['user', 'sudo', 'bad', 'sudo su -'], ['sudo', 'root', 'bad', 'open-ended shell']] },
    { tag: 'SOLUTION', n: 'No root SSH', h: 'Disable direct root login',
      p: ['Once every admin has a personal account in the `sudo` group, turn off root SSH: in `/etc/ssh/sshd_config` set `PermitRootLogin no` and reload sshd (`sudo systemctl reload ssh`). Keep your current session open and test a new login in a second terminal before closing it.', 'You can also lock root’s password (`sudo passwd -l root`; it is locked by default on Ubuntu). Root still exists and sudo still works, but nobody can authenticate *as* root directly.'],
      c: ['warn', 'Always test SSH changes from a second session. If you lock yourself out of a cloud VM, recovery means the provider’s console.'],
      o: { log: { t: 'sshd: Disconnected: root login refused\nsudo: ravi : COMMAND=/usr/bin/rm -rf /srv/app/old' } }, d: ['+ Root cannot log in over SSH', '+ Admins act through named accounts'], m: ['+seconds', '+all', 'one command', '+2 named'] },
    { tag: 'CASE', n: 'Containers', h: 'Case: root in containers and CI',
      p: ['Inside a container you often *are* root, and there is usually no sudo installed. Don’t add it: install packages during the build (as root, in `RUN apt-get …`) and switch to a non-root `USER` for runtime. If something needs privilege at runtime, that is a design smell to fix.', 'In CI runners and on Docker hosts, remember that membership in the `docker` group is root-equivalent, as is permission to run `docker` via sudo. Grant it the way you would grant sudo.'],
      c: ['key', 'Build as root, run as a user. No sudo inside images.'],
      o: { log: { t: 'Dockerfile: RUN apt-get install … (root)  →  USER app (runtime)' } }, f: [['user', 'root', 'acc2', 'build time only']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: sudo and root',
      table: [['Practice', 'How'], ['Daily work', 'As yourself; sudo per command'], ['Edit policy', 'sudo visudo -f /etc/sudoers.d/name'], ['Narrow rule', 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart api'], ['Check rights', 'sudo -l (-U user)'], ['Write root files', 'echo … | sudo tee file  ·  sudoedit file'], ['Avoid', 'sudo su -, NOPASSWD: ALL, allowing editors/shells'], ['SSH', 'PermitRootLogin no'], ['Audit', 'journalctl _COMM=sudo · /var/log/auth.log']],
      c: ['tip', 'Next: the most common reason you will reach for sudo is installing and updating packages.'],
      o: { user: { l: 'asha', sub: 'uid 1001' }, log: { t: 'Every privileged command: who, where, what.' } }, f: [['user', 'sudo', 'acc2'], ['sudo', 'rules', 'good'], ['sudo', 'root', 'good'], ['root', 'sys', 'good']], m: ['seconds', 'all', 'one command', '2 named'] },
  ],
  code: { title: 'BASH', src: `sudo -l                                   # what may I run?
sudo systemctl restart api                # one privileged command
journalctl _COMM=sudo --since today       # audit trail

# Narrow rule for the CI deploy account
sudo visudo -f /etc/sudoers.d/deploy
#   deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart api, /usr/bin/systemctl status api
sudo -l -U deploy                         # verify

# Writing root-owned files correctly
echo "vm.swappiness=10" | sudo tee /etc/sysctl.d/99-swap.conf
sudoedit /etc/nginx/nginx.conf

# Disable direct root SSH (test from a 2nd session first!)
sudo sed -i 's/^#\\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sshd -t && sudo systemctl reload ssh
sudo passwd -l root` },
  quiz: [
    ['Why does sudo echo x > /etc/file fail?', ['echo is not allowed', 'The redirection runs in your unprivileged shell', 'sudo cannot write files'], 1, 'Use | sudo tee instead.'],
    ['Safest way to edit sudoers?', ['nano /etc/sudoers', 'sudo visudo', 'echo >> /etc/sudoers'], 1, 'visudo validates syntax before saving.'],
    ['A CI user must only restart the API. Best rule?', ['Add it to the sudo group', 'NOPASSWD: ALL', 'NOPASSWD: /usr/bin/systemctl restart api'], 2, 'Grant the exact command.'],
  ],
},

'packages': {
  min: 13,
  learn: ['Explain what a package manager does', 'Use apt (Debian/Ubuntu) and dnf (RHEL family)', 'Understand repositories, indexes and signing keys', 'Apply security updates and know when to reboot', 'Pin and hold versions deliberately', 'Install packages the right way in Dockerfiles'],
  met: ['Known CVEs', 'Install method', 'Reproducible', 'Image size'],
  nodes: {
    you: { k: 'user', x: 100, y: 230, l: 'admin', sub: 'sudo apt …' },
    pm: { x: 330, y: 230, l: 'apt / dnf', i: 'layers', sub: 'resolve deps · verify · install', w: 200 },
    repo: { k: 'db', x: 620, y: 110, l: 'Repositories', i: 'globe', sub: 'archive.ubuntu.com', w: 210, h: 76 },
    keys: { x: 620, y: 260, l: 'Signing keys', i: 'key', sub: 'GPG verifies index', w: 190 },
    sysn: { x: 620, y: 410, l: 'System', i: 'server', sub: '/usr/bin · /lib · /etc', w: 190 },
    note: { k: 'text', x: 880, y: 260, w: 220, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'curl | bash', h: 'Software installed from random tarballs',
      p: ['Their first server was set up by following blog posts: Node.js from a downloaded tarball, a monitoring agent through `curl https://… | sudo bash`, nginx compiled from source. Two years later nobody knows what versions are installed, and none of them have received a security fix.', 'Then a scanner reports OpenSSL and nginx vulnerabilities. Updating means remembering how each piece was installed, rebuilding from source and hoping nothing breaks.'],
      c: ['warn', 'Software you installed by hand is software you must patch by hand, forever.'],
      show: ['you', 'sysn', 'note'], o: { sysn: { s: 'bad', sub: 'nginx (src) · node (tarball) · agent (curl|bash)' }, note: { t: 'No inventory, no updates, no signatures.' } }, f: [['you', 'sysn', 'bad', 'manual installs']], m: ['!23', '!mixed / manual', '!no', '—'] },
    { tag: 'CONCEPT', n: 'Package manager', h: 'What a package manager gives you',
      p: ['A **package** is an archive (`.deb` or `.rpm`) containing files plus metadata: name, version, dependencies, and install scripts. The **package manager** (`apt` on Debian/Ubuntu, `dnf` on RHEL/Fedora/Rocky, `apk` on Alpine) downloads packages, resolves dependencies, installs files, and records exactly what belongs to what.', 'That record is the superpower: `dpkg -L nginx` lists every file of nginx, `dpkg -S /usr/sbin/nginx` tells you which package owns a file, and `apt list --upgradable` shows what needs patching. Upgrades and removals become one command.'],
      c: ['key', 'Package manager = installer + dependency solver + inventory + update channel.'],
      show: ['you', 'pm', 'repo', 'sysn', 'note'], o: { sysn: { s: '', sub: '/usr/bin · /lib · /etc' }, note: { t: 'apt install nginx → resolve deps → download → verify → install → record' } }, f: [['you', 'pm', 'acc2', 'apt install nginx'], ['pm', 'repo', 'acc2', 'download'], ['pm', 'sysn', 'good', 'install + record']], d: ['+ Every installed file has an owner package'], m: ['23', '+apt', 'partly', '—'] },
    { tag: 'CONCEPT', n: 'Repos & keys', h: 'Repositories, indexes and signatures',
      p: ['Repositories are web servers with a signed **index** of available packages. `apt update` downloads the indexes (it installs nothing); `apt install` or `apt upgrade` then fetches packages listed there. Sources live in `/etc/apt/sources.list.d/` (Ubuntu 24.04 uses the `.sources` format), or `/etc/yum.repos.d/` for dnf.', 'Each index is signed with GPG. apt refuses an unsigned or tampered index, which protects you even over plain HTTP mirrors. When you add a vendor repository (Docker, PostgreSQL, NodeSource), you add their key too, scoped with `signed-by=` to that repo only.'],
      c: ['tip', 'Prefer a vendor’s signed apt/dnf repository over `curl | bash`: you get the same software, plus updates and signature checks.'],
      add: ['keys'], o: { note: { t: 'apt update = refresh signed indexes · apt upgrade = install newer versions' } }, f: [['pm', 'repo', 'acc2', 'apt update'], ['repo', 'keys', 'acc2', 'Release.gpg'], ['keys', 'pm', 'good', 'signature OK']] },
    { tag: 'SOLUTION', n: 'Everyday apt', h: 'The everyday commands',
      p: ['Search and inspect: `apt search nginx`, `apt show nginx`, `apt policy nginx` (installed vs candidate version and which repo it comes from). Install and remove: `sudo apt install -y nginx`, `sudo apt remove nginx`, `sudo apt purge nginx` (also removes config), `sudo apt autoremove` (orphaned dependencies).', 'On RHEL-family systems the verbs are nearly the same: `dnf search`, `dnf info`, `sudo dnf install nginx`, `sudo dnf remove`, `dnf check-update`. On Alpine: `apk add`, `apk del`, `apk upgrade`.'],
      c: ['tip', 'Use `apt` interactively and `apt-get` in scripts and Dockerfiles: apt-get has a stable, script-friendly output.'],
      o: { note: { t: 'apt search · show · policy · install · remove · purge · autoremove' } }, f: [['you', 'pm', 'acc2'], ['pm', 'sysn', 'good']] },
    { tag: 'SOLUTION', n: 'Patching', h: 'Applying security updates',
      p: ['Patch regularly: `sudo apt update && sudo apt upgrade`. `full-upgrade` may also add or remove packages to complete an upgrade. For hands-off servers, install `unattended-upgrades`; on Ubuntu it applies security updates daily by default (`dnf-automatic` does the same on RHEL).', 'Updated libraries only take effect when processes restart. A new kernel needs a reboot: Ubuntu creates `/var/run/reboot-required` when one is pending. `needrestart` (installed by default on recent Ubuntu) tells you which services still use old libraries.', 'Schedule reboots in a maintenance window, or run two servers behind a load balancer so you can reboot one at a time.'],
      c: ['key', 'Patched on disk is not patched in memory. Restart services, and reboot for kernels.'],
      o: { sysn: { s: 'good', sub: 'nginx 1.24 (patched) · openssl patched' }, note: { t: 'apt upgrade · unattended-upgrades · check /var/run/reboot-required' } }, f: [['pm', 'repo', 'good', 'security updates'], ['pm', 'sysn', 'good', 'upgrade']], d: ['+ Security updates applied automatically', '+ Services restarted onto patched libraries'], m: ['+2', 'apt', 'partly', '—'] },
    { tag: 'CONCEPT', n: 'Pin & hold', h: 'Pinning and holding versions',
      p: ['Sometimes you must not jump versions unexpectedly, for example a database major version. `sudo apt-mark hold postgresql-16` stops upgrades of that package until `apt-mark unhold`. You can also install an exact version: `apt install nginx=1.24.0-2ubuntu7`.', 'Holding is a deliberate, temporary decision with a reason and an owner. A server with 40 held packages is just an unpatched server with extra steps.'],
      c: ['warn', 'Holds silently block security fixes for that package. Review them: `apt-mark showhold`.'] , o: { note: { t: 'apt-mark hold postgresql-16 · apt-mark showhold · apt-mark unhold' } }, f: [] },
    { tag: 'CASE', n: 'In Dockerfiles', h: 'Case: packages inside images',
      p: ['In a Dockerfile you install packages at build time. The idiom: `RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*`. Keep `update` and `install` in the **same** RUN, otherwise a cached old `update` layer gives you stale indexes. `--no-install-recommends` skips optional extras and can halve the size; deleting the lists saves ~40 MB.', 'Containers are not patched with `apt upgrade` while running. You patch by **rebuilding** the image on a fresh base and redeploying. That is why rebuilding images regularly (weekly, or when scanners report CVEs) is part of operations.'],
      c: ['key', 'Servers: patch in place. Containers: rebuild and replace.'],
      o: { sysn: { l: 'Image layer', i: 'layers', sub: 'apt-get … && rm -rf lists' }, note: { t: 'RUN apt-get update && apt-get install -y --no-install-recommends … && rm -rf /var/lib/apt/lists/*' } }, f: [['pm', 'sysn', 'good', 'one RUN']], m: ['2', 'apt', '+yes (rebuild)', '+−60 MB'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: package managers',
      table: [['Task', 'Debian/Ubuntu', 'RHEL family'], ['Refresh index', 'apt update', 'dnf makecache'], ['Install', 'apt install pkg', 'dnf install pkg'], ['Upgrade all', 'apt upgrade', 'dnf upgrade'], ['Who owns a file', 'dpkg -S /path', 'rpm -qf /path'], ['List files', 'dpkg -L pkg', 'rpm -ql pkg'], ['Auto patches', 'unattended-upgrades', 'dnf-automatic'], ['Hold a version', 'apt-mark hold pkg', 'dnf versionlock']],
      c: ['tip', 'Module 02 complete: identities, permissions, privilege and software. Next module: what those programs do when they run.'],
      o: { note: { t: 'Install from signed repos, patch regularly, rebuild images.' } }, f: [['you', 'pm', 'acc2'], ['pm', 'repo', 'acc2'], ['keys', 'pm', 'good'], ['pm', 'sysn', 'good']], m: ['2', 'apt', 'yes', '−60 MB'] },
  ],
  code: { title: 'BASH + DOCKERFILE', src: `# Inspect
apt policy nginx                 # installed vs candidate version
dpkg -S /usr/sbin/nginx          # which package owns this file?
apt list --upgradable

# Patch a server
sudo apt update && sudo apt upgrade -y
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
[ -f /var/run/reboot-required ] && echo "reboot needed"

# Add a vendor repo safely (example: Docker)
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo tee /etc/apt/keyrings/docker.asc >/dev/null
echo "deb [signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \\
  | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt update && sudo apt install -y docker-ce

# Hold a version deliberately
sudo apt-mark hold postgresql-16 && apt-mark showhold

# --- Dockerfile idiom ---
# FROM debian:bookworm-slim
# RUN apt-get update \\
#  && apt-get install -y --no-install-recommends ca-certificates curl \\
#  && rm -rf /var/lib/apt/lists/*` },
  quiz: [
    ['What does apt update do?', ['Upgrades all packages', 'Refreshes the signed package indexes', 'Updates apt itself only'], 1, 'Installing happens with install/upgrade.'],
    ['Why keep apt-get update and install in one RUN?', ['Shorter file', 'So a cached old update layer cannot leave stale indexes', 'Required syntax'], 1, 'Separate layers cache independently.'],
    ['After upgrading OpenSSL, the running nginx is…', ['Patched immediately', 'Still using the old library until restarted', 'Stopped'], 1, 'Restart services (needrestart helps).'],
  ],
},
};
