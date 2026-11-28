// Module 04 · Networking & Remote Access (detailed)
export default {
'net-basics': {
  min: 13,
  learn: ['Read IPv4/IPv6 addresses and CIDR ranges', 'Tell private, public and loopback addresses apart', 'Explain ports, sockets and listening vs connecting', 'Understand why 127.0.0.1 vs 0.0.0.0 matters', 'Follow DNS resolution from name to IP', 'Know where Linux keeps network configuration'],
  met: ['Reachable from', 'Listening on', 'DNS answer', 'Exposure'],
  nodes: {
    client: { k: 'user', x: 100, y: 230, l: 'Browser', sub: 'shop.example.com' },
    dns: { x: 330, y: 90, l: 'DNS resolver', i: 'search', sub: 'name → IP', w: 190 },
    net: { x: 330, y: 300, l: 'Internet', i: 'globe', sub: 'routes packets', w: 170 },
    host: { x: 620, y: 300, l: 'VPS 203.0.113.10', i: 'server', sub: 'eth0 · lo', w: 220 },
    ports: { k: 'chips', x: 620, y: 440, w: 300, l: 'SOCKETS', c: [':22 sshd', ':80 nginx', ':8000 api', ':5432 postgres'] },
    note: { k: 'text', x: 880, y: 130, w: 220, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Exposed DB', h: 'A database open to the whole internet',
      p: ['The team’s VPS has public address `203.0.113.10`. nginx serves the site on port 80, the API listens on 8000, and Postgres on 5432. A security researcher emails them: “your Postgres accepts connections from the internet; I counted 4,000 login attempts in your logs today”.', 'Nobody meant to expose it. Postgres was configured with `listen_addresses = \'*\'` during a debugging session. To understand why that mattered and how to prevent it, you need the basics: addresses, ports, which interface a socket listens on, and how names turn into addresses.'],
      c: ['warn', 'Every listening socket on a public interface is a door. Know exactly which doors are open.'],
      show: ['client', 'net', 'host', 'ports', 'note'], o: { ports: { c: [':22 sshd', ':80 nginx', ':8000 api', ':5432 postgres ⚠'] }, note: { t: '0.0.0.0:5432 → reachable by anyone who can reach the VPS' } }, f: [['client', 'net', 'bad', 'tcp :5432'], ['net', 'host', 'bad', 'accepted']], m: ['!anywhere', '!0.0.0.0', '—', '!4 public ports'] },
    { tag: 'CONCEPT', n: 'Addresses', h: 'IP addresses and CIDR',
      p: ['An **IPv4** address is 32 bits written as four numbers (`203.0.113.10`). **CIDR** notation adds a prefix length: `10.0.0.0/24` means the first 24 bits are fixed, so 256 addresses `10.0.0.0`–`10.0.0.255`. `/32` is one host, `/16` is 65,536 addresses, `0.0.0.0/0` is “everything”.', 'Some ranges are special. **Private** ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are not routed on the internet; cloud VPCs and Docker networks use them (Docker’s default bridge is `172.17.0.0/16`). **Loopback** `127.0.0.0/8` (usually `127.0.0.1`, name `localhost`) never leaves the machine. **IPv6** addresses are 128 bits (`2001:db8::10`), with `::1` as loopback.'],
      c: ['tip', '`ip -br addr` lists every interface and its addresses in one compact table.'],
      o: { host: { sub: 'eth0 203.0.113.10 · lo 127.0.0.1 · docker0 172.17.0.1' }, note: { t: '10/8 · 172.16/12 · 192.168/16 private · 127/8 loopback' } }, f: [] },
    { tag: 'CONCEPT', n: 'Ports & sockets', h: 'Ports and sockets: which program gets the packet',
      p: ['An IP address finds a machine; a **port** (0–65535) finds a program on it. A **socket** is one endpoint: address + port + protocol (TCP or UDP). A server **listens** on a socket; a client **connects** from a random high “ephemeral” port. A TCP connection is identified by four values: client IP, client port, server IP, server port.', 'Well-known ports: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 5432 Postgres, 6379 Redis. Ports below 1024 need root (or the `CAP_NET_BIND_SERVICE` capability) to bind, which is why apps often listen on 8000 or 8080 behind a proxy on 80/443.'],
      c: ['key', 'IP picks the machine, port picks the process. Only one process can listen on a given address and port.'],
      o: { note: { t: 'client 198.51.100.7:51544  →  server 203.0.113.10:443' } }, f: [['client', 'net', 'acc2', ':443'], ['net', 'host', 'good', 'nginx']] },
    { tag: 'CONCEPT', n: 'Bind address', h: '127.0.0.1 vs 0.0.0.0: where a server listens',
      p: ['When a server binds, it chooses an address. `127.0.0.1:8000` accepts only connections from the same machine. `0.0.0.0:8000` (or `[::]:8000` for IPv6) means **all interfaces**, including the public one. A specific address like `10.0.0.5:5432` accepts only via that private interface.', '`sudo ss -ltnp` shows every listening TCP socket, its bind address and owning process. This single command would have shown the problem immediately: `0.0.0.0:5432 users:(("postgres",pid=812))`.'],
      c: ['key', 'Bind internal services to 127.0.0.1 or a private IP. Only the reverse proxy should listen on public interfaces.'],
      o: { note: { t: 'ss -ltnp\n0.0.0.0:22  0.0.0.0:80  127.0.0.1:8000  0.0.0.0:5432 ⚠' } } },
    { tag: 'SOLUTION', n: 'Bind locally', h: 'Fix: bind internal services to loopback',
      p: ['Postgres gets `listen_addresses = \'localhost\'` and a restart; the API was already on `127.0.0.1:8000` behind nginx. Now `ss -ltnp` shows only 22 and 80 (and 443 later) on public interfaces. From outside, `nc -vz 203.0.113.10 5432` fails immediately.', 'Defence in depth adds a firewall (lesson 4 of this module) so that even a future misconfiguration does not expose the port. And the 4,000 failed logins mean you should also rotate the database password in case one succeeded.'],
      c: ['tip', 'Check from the outside too: run the port test from your laptop, not just from the server.'],
      o: { ports: { c: [':22 sshd', ':80 nginx', '127.0.0.1:8000 api', '127.0.0.1:5432 postgres'] }, note: { t: 'Public: 22, 80 · Local only: 8000, 5432' } }, f: [['client', 'net', 'acc2', ':5432'], ['net', 'host', 'bad', 'refused']], d: ['+ Postgres and the API reachable only from the host', '- Port 5432 no longer exposed'], m: ['+localhost', '+127.0.0.1', '—', '+2 public ports'] },
    { tag: 'CONCEPT', n: 'DNS', h: 'DNS: from shop.example.com to an IP',
      p: ['Humans use names; packets need IPs. When the browser looks up `shop.example.com`, the OS asks a **resolver** (from `/etc/resolv.conf`; on Ubuntu, systemd-resolved at `127.0.0.53`). The resolver walks the hierarchy (root → `.com` → `example.com`’s nameservers) and caches the answer for its **TTL**.', 'Record types you will use: **A** (IPv4), **AAAA** (IPv6), **CNAME** (alias to another name), **MX** (mail), **TXT** (verification, SPF). Before DNS, Linux checks `/etc/hosts`, handy for testing (`203.0.113.10 shop.example.com`) and a classic source of “works on my machine”.'],
      c: ['tip', 'Lower a record’s TTL a day before migrating servers, so the switch propagates in minutes instead of hours.'],
      add: ['dns'], o: { dns: { sub: 'shop.example.com A 203.0.113.10 (TTL 300)' }, note: { t: '/etc/hosts → resolver → root → .com → example.com NS → A record' } }, f: [['client', 'dns', 'acc2', 'A?'], ['dns', 'client', 'good', '203.0.113.10'], ['client', 'net', 'acc2', ':80'], ['net', 'host', 'good']], m: ['localhost', '127.0.0.1', '+203.0.113.10', '2 public ports'] },
    { tag: 'CONCEPT', n: 'Config files', h: 'Where Linux keeps network settings',
      p: ['`ip addr` and `ip route` show the live state: addresses, and the **default route** (`default via 203.0.113.1 dev eth0`) used for anything not on a local network. On Ubuntu servers, persistent configuration lives in **netplan** YAML (`/etc/netplan/*.yaml`, applied with `netplan apply`); RHEL uses NetworkManager (`nmcli`).', 'Other useful files: `/etc/hostname`, `/etc/hosts`, `/etc/resolv.conf` (usually managed for you), and `/etc/services` (port names). Cloud VMs typically get their address via DHCP from the provider, so you rarely edit addresses by hand.'],
      c: ['warn', 'Changing network config over SSH can cut your own connection. Use `netplan try`, which reverts automatically unless you confirm.'],
      o: { note: { t: 'ip -br addr · ip route · resolvectl status · /etc/netplan/' } } },
    { tag: 'CASE', n: 'Containers', h: 'Case: the same ideas inside Docker',
      p: ['A container has its own network namespace: its own interfaces, its own `127.0.0.1` and its own ports. That causes the most common Docker networking bug: an app inside a container listening on `127.0.0.1:8000` cannot be reached through a published port, because the traffic arrives on the container’s `eth0`, not its loopback. Inside containers, bind to `0.0.0.0`.', 'And on the host side it flips: `docker run -p 5432:5432` publishes on **all** host interfaces. Use `-p 127.0.0.1:5432:5432` for something only the host should reach. You will practise this in the container networking lesson.'],
      c: ['key', 'Inside a container: listen on 0.0.0.0. On the host: publish to 127.0.0.1 unless it must be public.'],
      o: { host: { sub: 'container: 0.0.0.0:8000 · host: -p 127.0.0.1:8000:8000' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: IPs, ports and DNS',
      table: [['Concept', 'Remember'], ['CIDR', '/24 = 256 addresses, /32 = one host, 0.0.0.0/0 = all'], ['Private ranges', '10/8, 172.16/12, 192.168/16'], ['Loopback', '127.0.0.1, ::1 (never leaves host)'], ['Socket', 'IP + port + protocol'], ['Listen address', '127.0.0.1 = local · 0.0.0.0 = all interfaces'], ['Who listens', 'sudo ss -ltnp'], ['DNS records', 'A, AAAA, CNAME, MX, TXT; TTL caches'], ['Containers', 'bind 0.0.0.0 inside, -p 127.0.0.1:… outside']],
      c: ['tip', 'Next: tools for when the network does not do what you expect.'],
      o: { note: { t: 'Know every listening socket and why it is there.' } }, m: ['localhost', '127.0.0.1', '203.0.113.10', '2 public ports'] },
  ],
  code: { title: 'BASH', src: `ip -br addr                    # interfaces and addresses
ip route                       # default gateway
sudo ss -ltnp                  # listening TCP sockets + process
sudo ss -lunp                  # listening UDP sockets

# Postgres: listen only locally
sudo sed -i "s/^#\\?listen_addresses.*/listen_addresses = 'localhost'/" /etc/postgresql/16/main/postgresql.conf
sudo systemctl restart postgresql
sudo ss -ltnp | grep 5432      # 127.0.0.1:5432

# From your laptop: is it closed?
nc -vz 203.0.113.10 5432

# DNS
resolvectl status
dig +short shop.example.com A
getent hosts shop.example.com  # uses /etc/hosts + DNS like apps do

# Docker: publish only to the host
docker run -d -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=dev postgres:16` },
  quiz: [
    ['A server bound to 0.0.0.0:5432 is reachable…', ['Only locally', 'On all interfaces, including public ones', 'Only from Docker'], 1, '0.0.0.0 means every interface.'],
    ['How many addresses does 10.0.0.0/24 contain?', ['24', '256', '65,536'], 1, '32 − 24 = 8 bits = 256.'],
    ['An app in a container listens on 127.0.0.1:8000; -p 8000:8000 fails. Why?', ['Docker is down', 'Traffic arrives on the container’s eth0, not its loopback', 'Port 8000 is reserved'], 1, 'Bind to 0.0.0.0 inside containers.'],
  ],
},

'net-tools': {
  min: 13,
  learn: ['Troubleshoot layer by layer: DNS, route, port, TLS, HTTP', 'Use ping and traceroute/mtr for reachability', 'Use dig for DNS problems', 'Use ss, nc and curl to test ports and HTTP', 'Read curl -v output including TLS', 'Capture packets with tcpdump when all else fails'],
  met: ['Layer checked', 'Result', 'Time spent', 'Root cause'],
  nodes: {
    you: { k: 'user', x: 90, y: 230, l: 'You', sub: 'laptop / server' },
    l1: { x: 300, y: 70, l: '1 DNS', i: 'search', sub: 'dig', w: 150 },
    l2: { x: 300, y: 180, l: '2 Route', i: 'route', sub: 'ping · mtr', w: 150 },
    l3: { x: 300, y: 290, l: '3 Port', i: 'lock', sub: 'nc · ss', w: 150 },
    l4: { x: 300, y: 400, l: '4 TLS + HTTP', i: 'globe', sub: 'curl -v', w: 170 },
    svc: { x: 620, y: 230, l: 'payments.partner.com', i: 'server', sub: 'external API', w: 230 },
    out: { k: 'text', x: 880, y: 230, w: 230, l: 'OUTPUT', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Can’t connect', h: '“The API can’t reach the payment provider”',
      p: ['After moving to a new VPS, every call from the API to `payments.partner.com` fails with `ConnectionError`. The application log says nothing more. The tempting response is to change random things: restart the API, disable the firewall, blame the partner.', 'A network path has layers, and each layer has a tool that answers one yes/no question: does the name resolve, can packets get there, is the port open, does TLS succeed, does HTTP respond correctly? Work through them in order and the failing layer tells you the cause.'],
      c: ['key', 'Debug the network bottom-up, one question per tool. Stop at the first “no”.'],
      show: ['you', 'svc', 'out'], o: { svc: { s: 'bad' }, out: { t: 'requests.exceptions.ConnectionError: Max retries exceeded' } }, f: [['you', 'svc', 'bad', 'HTTPS ✗']], m: ['—', '!failing', '—', '?'] },
    { tag: 'SOLUTION', n: 'DNS', h: 'Layer 1: does the name resolve? (dig)',
      p: ['`dig +short payments.partner.com` should print an IP. `dig payments.partner.com` shows the full answer, the TTL and which server answered. `dig @1.1.1.1 payments.partner.com` asks a specific public resolver, which tells you whether *your* resolver is the problem. `getent hosts name` resolves the way applications do, including `/etc/hosts`.', 'Here DNS returns `198.51.100.20`, matching the partner’s documentation. Layer 1 is fine. If it had returned nothing (`NXDOMAIN`) or an old IP, you would look at `/etc/resolv.conf`, `/etc/hosts` overrides or a recently changed record.'],
      c: ['tip', '`resolvectl query name` on systemd-resolved systems shows which interface and DNS server answered.'],
      add: ['l1'], o: { l1: { s: 'good' }, out: { t: '$ dig +short payments.partner.com\n198.51.100.20' } }, f: [['you', 'l1', 'good', 'A record ✓']], m: ['DNS', '+resolves', '1 min', '?'] },
    { tag: 'SOLUTION', n: 'Route', h: 'Layer 2: can packets get there? (ping, mtr)',
      p: ['`ping -c 3 198.51.100.20` sends ICMP echo requests and reports round-trip times and loss. Many servers block ICMP, so a failed ping is a hint, not proof. `mtr -rwc 20 198.51.100.20` (or `traceroute`) shows every router hop and where loss begins.', 'The ping fails, but `mtr` shows packets reaching the partner’s network edge, so routing is fine and the partner simply drops ICMP. Ambiguous result; move on to test the actual port, which is what matters.'],
      c: ['warn', '“Ping fails” does not mean “host down”. ICMP is often filtered. Test the real port.'],
      add: ['l2'], o: { l2: { s: '' }, out: { t: '$ mtr -rwc 20 198.51.100.20\n… hop 9 partner-edge 0% loss\n10. ???  (ICMP filtered)' } }, f: [['you', 'l1', 'good'], ['you', 'l2', 'acc2', 'reaches edge']], m: ['route', 'inconclusive', '3 min', '?'] },
    { tag: 'SOLUTION', n: 'Port', h: 'Layer 3: is the port reachable? (nc)',
      p: ['`nc -vz -w 3 198.51.100.20 443` tries a TCP handshake. Three possible outcomes: **succeeded** (port open), **connection refused** (host reached, nothing listening, or a firewall actively rejecting), or **timed out** (packets silently dropped somewhere, typically a firewall).', 'The result is a timeout. From a different machine, the same command succeeds. So something between *this* server and the partner drops traffic. Common culprits: an outbound firewall rule on the VPS, a cloud security group, or the partner’s IP allow-list that still contains the **old** server’s IP.'],
      c: ['key', 'Refused = reached but closed. Timeout = dropped on the way. They point to different fixes.'],
      add: ['l3'], o: { l3: { s: 'bad' }, out: { t: '$ nc -vz -w 3 198.51.100.20 443\nnc: connect … port 443 (tcp) timed out' } }, f: [['you', 'l1', 'good'], ['you', 'l2', 'acc2'], ['you', 'l3', 'bad', 'timeout']], m: ['port', '!timeout', '6 min', 'dropped?'] },
    { tag: 'CASE', n: 'Root cause', h: 'Root cause: the partner’s IP allow-list',
      p: ['Your outbound IP is the new VPS address: `curl -s https://ifconfig.me` → `203.0.113.44`. The partner’s dashboard allows only `203.0.113.10`, the old server. Their firewall silently drops everything else, which matches the timeout exactly. Adding the new IP fixes it within a minute.', 'Without the layer-by-layer approach this could take hours: DNS was right, routing was right, the code was right. Only one layer was wrong, and `nc` pointed at it directly.'],
      c: ['tip', 'When migrating servers, list every external system that allow-lists your IP: payment providers, databases, partner APIs, SMTP relays.'],
      o: { l3: { s: 'good' }, svc: { s: 'good' }, out: { t: 'allow-list: + 203.0.113.44\n$ nc -vz … 443 → succeeded!' } }, f: [['you', 'l3', 'good', 'open'], ['l3', 'svc', 'good']], d: ['+ New server IP added to partner allow-list'], m: ['port', '+open', '8 min', '+allow-list'] },
    { tag: 'SOLUTION', n: 'TLS & HTTP', h: 'Layer 4: TLS and HTTP (curl -v)',
      p: ['`curl -v https://payments.partner.com/health` shows everything: resolved IP, TCP connect, TLS handshake (protocol, certificate subject, issuer, expiry), request headers, response status and headers. Most remaining problems show up here: expired or wrong-host certificates, a missing CA bundle in a slim container, a proxy, or a 401 because of a wrong API key.', 'Useful flags: `-I` headers only, `-s -o /dev/null -w "%{http_code} %{time_total}\\n"` for status and timing, `--resolve host:443:IP` to test a specific server without changing DNS, `-k` to skip certificate checks (testing only, never in code).'],
      c: ['warn', 'In minimal containers, “certificate verify failed” usually means the `ca-certificates` package is missing.'],
      add: ['l4'], o: { l4: { s: 'good' }, out: { t: '* SSL connection using TLSv1.3\n* subject: CN=payments.partner.com\n< HTTP/2 200' } }, f: [['you', 'l4', 'good', '200 OK'], ['l4', 'svc', 'good']], m: ['TLS + HTTP', '+200 OK', '9 min', 'allow-list'] },
    { tag: 'CONCEPT', n: 'Your side', h: 'Checking your own server: ss and curl localhost',
      p: ['When clients cannot reach *you*, run the same ladder from the inside out. On the server: is the process listening, and on which address (`sudo ss -ltnp | grep :8000`)? Does it answer locally (`curl -i localhost:8000/health`)? Then through the proxy (`curl -i -H "Host: shop.example.com" localhost`), then from outside.', 'Each step that passes moves the suspect outward: app → bind address → proxy → firewall → cloud security group → DNS.'],
      c: ['tip', 'Work from the app outward on your server, and from the client inward on theirs.'],
      o: { out: { t: 'ss -ltnp → curl localhost → curl via proxy → curl from outside' } }, f: [] },
    { tag: 'SOLUTION', n: 'tcpdump', h: 'When all else fails: look at the packets',
      p: ['`sudo tcpdump -ni eth0 host 198.51.100.20 and port 443` prints every packet to and from that host. If you see SYN packets leaving and nothing returning, the drop is outside your machine. If you see a RST coming back, something actively refused. `-w capture.pcap` saves to a file you can open in Wireshark.', 'Inside containers that lack tools, borrow the namespace: `docker run --rm -it --net container:api nicolaka/netshoot tcpdump -ni eth0` runs tcpdump inside the API container’s network without modifying its image.'],
      c: ['key', 'tcpdump is the ground truth. SYN out and nothing back = dropped beyond your host.'],
      o: { out: { t: '10:04:01 IP 203.0.113.44.51544 > 198.51.100.20.443: Flags [S]\n10:04:02 IP … Flags [S]  (retransmit, no reply)' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: network troubleshooting ladder',
      table: [['Layer', 'Question', 'Tool'], ['DNS', 'Does the name resolve?', 'dig +short, getent hosts'], ['Route', 'Do packets get there?', 'ping, mtr, traceroute'], ['Port', 'Is TCP port open?', 'nc -vz -w 3 host port'], ['Listen', 'Is my server listening?', 'ss -ltnp'], ['TLS/HTTP', 'Does it respond correctly?', 'curl -v, curl -w'], ['Packets', 'What is really on the wire?', 'tcpdump -ni eth0'], ['My IP', 'What do others see?', 'curl ifconfig.me']],
      c: ['tip', 'Next: getting onto servers securely with SSH keys.'],
      o: { out: { t: 'refused ≠ timeout · ping fail ≠ down · check each layer' } }, f: [['you', 'l1', 'good'], ['you', 'l2', 'good'], ['you', 'l3', 'good'], ['you', 'l4', 'good'], ['l4', 'svc', 'good']], m: ['all layers', '200 OK', '9 min', 'allow-list'] },
  ],
  code: { title: 'BASH', src: `# 1 DNS
dig +short payments.partner.com
dig @1.1.1.1 payments.partner.com      # compare with a public resolver
getent hosts payments.partner.com

# 2 Route
ping -c 3 198.51.100.20
mtr -rwc 20 198.51.100.20

# 3 Port
nc -vz -w 3 198.51.100.20 443
curl -s https://ifconfig.me; echo      # my public egress IP

# 4 TLS + HTTP
curl -v https://payments.partner.com/health
curl -s -o /dev/null -w "%{http_code} %{time_total}s\\n" https://payments.partner.com/health
curl --resolve shop.example.com:443:203.0.113.44 https://shop.example.com/

# My own server, inside out
sudo ss -ltnp | grep -E ":(80|443|8000)\\b"
curl -i localhost:8000/health

# Packets
sudo tcpdump -ni eth0 host 198.51.100.20 and port 443
docker run --rm -it --net container:api nicolaka/netshoot` },
  quiz: [
    ['nc reports “connection refused”. This means…', ['Packets were silently dropped', 'The host was reached but nothing accepted on that port (or it was rejected)', 'DNS failed'], 1, 'Timeouts indicate silent drops.'],
    ['Ping fails but HTTPS works. Most likely…', ['The server is down', 'ICMP is filtered', 'DNS is wrong'], 1, 'Many hosts drop ping.'],
    ['“certificate verify failed” in a slim container usually means…', ['Expired cert on the server', 'Missing ca-certificates package', 'Wrong port'], 1, 'Install CA certificates in the image.'],
  ],
},

'ssh': {
  min: 14,
  learn: ['Explain how SSH key authentication works', 'Generate an ed25519 key and install it with ssh-copy-id', 'Use ~/.ssh/config for hosts, users and jump hosts', 'Harden sshd: no passwords, no root', 'Use agent forwarding carefully, or ProxyJump instead', 'Tunnel ports with -L to reach private services'],
  met: ['Auth method', 'Brute-force attempts', 'Typing per login', 'Exposed DB port'],
  nodes: {
    lap: { k: 'user', x: 100, y: 230, l: 'Laptop', sub: '~/.ssh/id_ed25519' },
    bast: { x: 400, y: 120, l: 'bastion', i: 'shield', sub: 'jump host :22', w: 170 },
    web: { x: 700, y: 120, l: 'web-01', i: 'server', sub: 'private 10.0.1.5', w: 180 },
    db: { k: 'db', x: 700, y: 340, l: 'db-01', i: 'grid', sub: 'postgres 10.0.1.9:5432', w: 210, h: 76 },
    keys: { k: 'doc', x: 400, y: 340, l: 'authorized_keys', i: 'key', sub: 'public keys allowed', w: 200 },
    note: { k: 'text', x: 920, y: 260, w: 180, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Passwords', h: 'Password logins and 20,000 guesses a day',
      p: ['`journalctl -u ssh` on the new VPS shows a constant stream: `Failed password for root from 45.x.x.x`, `Invalid user admin from …`, around 20,000 attempts a day. Bots scan every public IP for port 22 and try common passwords. The team still logs in with passwords, some of them reused from other sites.', 'SSH (Secure Shell) encrypts the session, but a guessable password is still a guessable password. Key-based authentication removes that risk entirely and is also more convenient.'],
      c: ['warn', 'Any internet-facing SSH server with password auth enabled is being brute-forced right now.'],
      show: ['lap', 'web', 'note'], o: { web: { sub: 'public :22 · PasswordAuthentication yes', s: 'bad' }, note: { t: 'Failed password for root from 45.155.x.x port 41022' } }, f: [['lap', 'web', 'acc2', 'password']], m: ['!password', '!20,000/day', '!password each time', '—'] },
    { tag: 'CONCEPT', n: 'Keys', h: 'How key authentication works',
      p: ['You generate a **key pair**. The **private key** stays on your laptop, ideally protected by a passphrase. The **public key** goes into `~/.ssh/authorized_keys` on the server. At login, the server sends a challenge that only the holder of the private key can sign; it verifies the signature with the public key. The private key never leaves your machine, and nothing guessable crosses the network.', 'The server also proves *its* identity with a host key. The first time you connect, SSH shows its fingerprint and stores it in `~/.ssh/known_hosts`. If it ever changes unexpectedly, SSH refuses loudly, protecting you from man-in-the-middle attacks. Do not blindly delete the old entry; find out why it changed (a rebuilt server is the usual, harmless reason).'],
      c: ['key', 'Public key on the server, private key only on your device. Lose the private key and you revoke it by deleting one line.'],
      add: ['keys'], o: { web: { s: '', sub: 'private 10.0.1.5' }, keys: { sub: 'ssh-ed25519 AAAA… asha@laptop' }, note: { t: 'server: challenge → laptop: signs with private key → server: verifies with public key' } }, f: [['lap', 'web', 'acc2', 'sign challenge'], ['keys', 'web', 'good', 'verify']] },
    { tag: 'SOLUTION', n: 'Generate', h: 'Generate and install a key',
      p: ['`ssh-keygen -t ed25519 -C "asha@laptop"` creates `~/.ssh/id_ed25519` and `id_ed25519.pub`. Ed25519 keys are short, fast and secure; use RSA (4096 bits) only for very old systems. Choose a passphrase and let `ssh-agent` (or your OS keychain) remember it so you type it once per session.', 'Install it with `ssh-copy-id -i ~/.ssh/id_ed25519.pub asha@203.0.113.10`, which appends the key to the right file with the right permissions. SSH is strict: `~/.ssh` must be `700` and `authorized_keys` `600`, owned by the user, otherwise the key is silently ignored.'],
      c: ['tip', 'One key per device. If your laptop is stolen, you remove that one key everywhere and your other devices keep working.'],
      o: { lap: { sub: 'id_ed25519 (passphrase)' }, note: { t: 'ssh-keygen -t ed25519 · ssh-copy-id user@host · ~/.ssh 700, authorized_keys 600' } }, f: [['lap', 'keys', 'good', 'ssh-copy-id']], d: ['+ Key-based login works'], m: ['+ed25519 key', '20,000/day', '+passphrase once', '—'] },
    { tag: 'SOLUTION', n: 'Harden sshd', h: 'Turn off passwords and root login',
      p: ['Once every admin can log in with a key, harden the server in a drop-in file `/etc/ssh/sshd_config.d/10-hardening.conf`: `PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitRootLogin no`, and optionally `AllowGroups sshusers` so only members of one group may log in at all.', 'Validate with `sudo sshd -t`, reload with `sudo systemctl reload ssh`, and test from a **second terminal** before closing your current session. The brute-force attempts continue, but they now fail immediately with “Permission denied (publickey)”. Add fail2ban or restrict port 22 to known IPs in the firewall to cut the noise further.'],
      c: ['warn', 'Never close your working SSH session until a fresh login has succeeded with the new config.'],
      o: { web: { sub: 'PasswordAuthentication no · PermitRootLogin no', s: 'good' }, note: { t: 'sshd -t && systemctl reload ssh → test in a 2nd terminal' } }, d: ['+ Password guessing no longer possible', '- Root cannot log in over SSH'], m: ['+key only', '+0 successful possible', 'passphrase once', '—'] },
    { tag: 'SOLUTION', n: 'ssh config', h: '~/.ssh/config: stop typing long commands',
      p: ['Instead of `ssh -i ~/.ssh/id_ed25519 -p 2222 asha@203.0.113.10`, define a host block: `Host web` with `HostName 203.0.113.10`, `User asha`, `IdentityFile ~/.ssh/id_ed25519`. Now `ssh web`, `scp file web:/tmp/` and `rsync -av dist/ web:/srv/app/` all use those settings, and so do tools like VS Code Remote and Ansible.', 'Global defaults go under `Host *`: `ServerAliveInterval 30` keeps idle connections from dropping, and `IdentitiesOnly yes` stops SSH offering every key you own to every server.'],
      c: ['tip', '`ssh -G web` prints the final effective settings for a host, useful when config seems ignored.'],
      o: { note: { t: 'Host web\n  HostName 203.0.113.10\n  User asha\n  IdentityFile ~/.ssh/id_ed25519' } } },
    { tag: 'SOLUTION', n: 'Bastion', h: 'Private servers behind a jump host',
      p: ['As the setup grows, only one small **bastion** host has a public SSH port; `web-01` and `db-01` have private addresses only. `ProxyJump` connects through it transparently: `ssh -J bastion web-01`, or in config `Host web-01` → `HostName 10.0.1.5` + `ProxyJump bastion`. The SSH session is end-to-end encrypted from your laptop to web-01; the bastion just forwards bytes.', 'Avoid **agent forwarding** (`ssh -A`) to shared servers: anyone with root there can use your forwarded agent to log in elsewhere as you while you are connected. ProxyJump achieves the same convenience without that exposure.'],
      c: ['key', 'One public SSH entry point; everything else private. Use ProxyJump, not agent forwarding.'],
      add: ['bast', 'db'], o: { note: { t: 'ssh -J bastion web-01   (ProxyJump: encrypted end to end)' } }, f: [['lap', 'bast', 'acc2', ':22'], ['bast', 'web', 'good', 'jump']], m: ['key only', '+bastion only', 'ssh web-01', '—'] },
    { tag: 'SOLUTION', n: 'Tunnels', h: 'Port forwarding: reach the private database safely',
      p: ['Asha needs to inspect production data with a GUI client, and the database is (correctly) not public. A **local forward** creates a tunnel: `ssh -L 15432:10.0.1.9:5432 bastion -N` listens on `localhost:15432` on her laptop and forwards each connection through the bastion to `db-01:5432`. Her client connects to `localhost:15432` as if Postgres were local.', '`-R` (remote forward) does the reverse, exposing a port of your machine on the server, handy for demos and webhooks. `-D 1080` creates a SOCKS proxy. All of it rides inside the encrypted SSH connection; nothing new opens in the firewall.'],
      c: ['tip', 'Tunnels beat “temporarily opening port 5432”. Temporary firewall holes tend to become permanent.'],
      o: { db: { s: 'good' }, note: { t: 'ssh -L 15432:10.0.1.9:5432 -N bastion  →  psql -h localhost -p 15432' } }, f: [['lap', 'bast', 'acc2', 'tunnel :15432'], ['bast', 'db', 'good', ':5432']], d: ['+ Database reachable for admins without a public port'], m: ['key only', 'bastion only', 'ssh web-01', '+none'] },
    { tag: 'CASE', n: 'CI keys', h: 'Case: SSH from CI/CD pipelines',
      p: ['A deploy job that SSHes into servers needs a key too. Create a dedicated key for the pipeline, store the private half in the CI system’s secret store, and pin the server’s host key in the job (`ssh-keyscan` once, commit the result, verify it) instead of `StrictHostKeyChecking no`, which disables man-in-the-middle protection.', 'Restrict the CI key on the server: in `authorized_keys`, prefix it with options such as `from="192.0.2.0/24",command="/usr/local/bin/deploy.sh",no-pty,no-port-forwarding`. Even if the key leaks, it can only run the deploy script from the CI network.'],
      c: ['warn', '`StrictHostKeyChecking no` in CI quietly removes the protection that makes SSH safe.'],
      o: { keys: { sub: 'from="192.0.2.0/24",command="deploy.sh" ssh-ed25519 …' } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: SSH',
      table: [['Task', 'Command / setting'], ['New key', 'ssh-keygen -t ed25519 -C you@device'], ['Install key', 'ssh-copy-id user@host'], ['Permissions', '~/.ssh 700 · authorized_keys 600'], ['Harden', 'PasswordAuthentication no, PermitRootLogin no'], ['Aliases', '~/.ssh/config Host blocks'], ['Jump host', 'ssh -J bastion web-01 / ProxyJump'], ['Tunnel', 'ssh -L 15432:db:5432 -N bastion'], ['CI keys', 'Restricted authorized_keys options, pinned host key']],
      c: ['tip', 'Next: a firewall so only the doors you choose are open.'],
      o: { note: { t: 'Keys only, one entry point, tunnels instead of holes.' } }, m: ['key only', 'bastion only', 'ssh web-01', 'none'] },
  ],
  code: { title: 'BASH + CONFIG', src: `# On your laptop
ssh-keygen -t ed25519 -C "asha@laptop"
ssh-copy-id -i ~/.ssh/id_ed25519.pub asha@203.0.113.10

# ~/.ssh/config
Host *
  ServerAliveInterval 30
  IdentitiesOnly yes
Host bastion
  HostName 203.0.113.10
  User asha
  IdentityFile ~/.ssh/id_ed25519
Host web-01
  HostName 10.0.1.5
  User asha
  ProxyJump bastion

# On the server: /etc/ssh/sshd_config.d/10-hardening.conf
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
AllowGroups sshusers

sudo sshd -t && sudo systemctl reload ssh   # then test from a NEW terminal

# Tunnel to the private database
ssh -L 15432:10.0.1.9:5432 -N bastion
psql -h localhost -p 15432 -U readonly orders

# Copy files
rsync -avz --delete dist/ web-01:/srv/app/static/` },
  quiz: [
    ['Which part of the key pair goes on the server?', ['Private key', 'Public key', 'Both'], 1, 'The private key never leaves your device.'],
    ['Safest way to reach a private server through a bastion?', ['Agent forwarding (ssh -A)', 'ProxyJump (ssh -J)', 'Copy your private key to the bastion'], 1, 'ProxyJump keeps keys on your laptop.'],
    ['ssh -L 15432:10.0.1.9:5432 bastion lets you…', ['Expose your laptop to the internet', 'Connect to localhost:15432 and reach the private DB through the bastion', 'Open port 5432 in the firewall'], 1, 'A local forward through the SSH connection.'],
  ],
},

'firewall': {
  min: 12,
  learn: ['Explain what a host firewall does', 'Write default-deny inbound rules with ufw', 'Use firewalld zones on RHEL-family systems', 'Layer host firewalls with cloud security groups', 'Understand how Docker published ports bypass ufw', 'Rate-limit SSH and verify rules from outside'],
  met: ['Open inbound ports', 'Default policy', 'Exposed by Docker', 'Verified'],
  nodes: {
    inet: { x: 110, y: 230, l: 'Internet', i: 'globe', sub: 'scanners, users', w: 170 },
    sg: { x: 350, y: 230, l: 'Cloud firewall', i: 'shield', sub: 'security group', w: 180 },
    fw: { x: 580, y: 230, l: 'Host firewall', i: 'filter', sub: 'ufw / nftables', w: 180 },
    svc: { k: 'chips', x: 850, y: 230, w: 240, l: 'SERVICES', c: [':22 ssh', ':80 http', ':443 https', ':5432 pg', ':6379 redis'] },
    dock: { x: 580, y: 420, l: 'Docker', i: 'layers', sub: 'writes its own iptables rules', w: 230 },
    note: { k: 'text', x: 350, y: 420, w: 240, l: 'EXPLAINED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'No firewall', h: 'Every service is one mistake away from public',
      p: ['After the database exposure incident, the team fixed Postgres’s bind address. But the server has no firewall, so the next mistake (a Redis started with defaults, a debug server on `0.0.0.0:5000`) is public again the moment it starts. Redis without a password on the internet is a well-known route to full server compromise.', 'A **firewall** is a second, independent safety layer: a short list of ports that may be reached from outside, enforced by the kernel no matter what applications do.'],
      c: ['key', 'Bind addresses are the first layer; the firewall is the second. Never rely on just one.'],
      show: ['inet', 'svc', 'note'], o: { svc: { c: [':22 ssh', ':80 http', ':443 https', ':6379 redis ⚠', ':5000 debug ⚠'] }, note: { t: 'No firewall: whatever listens on 0.0.0.0 is public.' } }, f: [['inet', 'svc', 'bad', 'any port']], m: ['!5', '!allow all', '—', '!no'] },
    { tag: 'CONCEPT', n: 'Netfilter', h: 'How Linux filters packets',
      p: ['The kernel’s **netfilter** framework inspects packets as they arrive, are forwarded and leave. Rules are managed with **nftables** (modern) or iptables (legacy, often a compatibility layer over nftables). Most people use friendlier front-ends: **ufw** on Ubuntu, **firewalld** on RHEL/Fedora.', 'Rules are evaluated in order, and connections are **stateful**: if you allow an outgoing request, its replies are allowed back automatically (`ESTABLISHED,RELATED`). That is why a default policy of “deny inbound, allow outbound” still lets your server fetch updates and call APIs.'],
      c: ['tip', '`sudo nft list ruleset` shows the real rules underneath any front-end.'],
      add: ['fw'], o: { note: { t: 'inbound: deny by default · outbound: allow · replies: allowed (stateful)' } }, f: [['inet', 'fw', 'acc2', 'inspect']] },
    { tag: 'SOLUTION', n: 'ufw', h: 'Default deny with ufw',
      p: ['Set defaults first: `sudo ufw default deny incoming`, `sudo ufw default allow outgoing`. Then allow exactly what is public: `sudo ufw allow OpenSSH` (or `ufw limit 22/tcp` to rate-limit), `sudo ufw allow 80,443/tcp`. Only then `sudo ufw enable`.', 'Order matters on a remote server: allow SSH **before** enabling, or you cut off your own session. `sudo ufw status verbose` shows the active rules; `sudo ufw status numbered` and `sudo ufw delete 3` remove one.'],
      c: ['warn', 'Allow SSH before `ufw enable`. Locking yourself out of a cloud VM means using the provider’s rescue console.'],
      o: { fw: { s: 'good', sub: 'allow 22, 80, 443 · deny rest' }, svc: { c: [':22 ssh', ':80 http', ':443 https', ':6379 redis ✕', ':5000 debug ✕'] }, note: { t: 'ufw default deny incoming · ufw limit 22/tcp · ufw allow 80,443/tcp' } }, f: [['inet', 'fw', 'acc2'], ['fw', 'svc', 'good', '22 · 80 · 443']], d: ['+ Only SSH, HTTP and HTTPS reachable', '- Redis and debug ports blocked from outside'], m: ['+3', '+deny incoming', '—', 'no'] },
    { tag: 'SOLUTION', n: 'Narrow sources', h: 'Allow from specific sources',
      p: ['SSH does not need to be open to the whole world. `sudo ufw allow from 198.51.100.0/24 to any port 22 proto tcp` allows only the office or VPN range. Monitoring can be allowed from a single IP: `ufw allow from 192.0.2.15 to any port 9100`.', 'If admins have changing IPs, put SSH behind a VPN (WireGuard, Tailscale) or a bastion, and allow 22 only from that. Then the brute-force noise in the logs disappears entirely.'],
      c: ['tip', 'For internal ports, allow by source address or private interface: `ufw allow in on eth1 to any port 5432`.'],
      o: { fw: { sub: '22 from VPN only · 80/443 from anywhere' } }, f: [['inet', 'fw', 'acc2'], ['fw', 'svc', 'good', '80 · 443']], m: ['+2 public', 'deny incoming', '—', 'no'] },
    { tag: 'CONCEPT', n: 'Cloud layer', h: 'Cloud security groups: a layer in front',
      p: ['AWS security groups, GCP firewall rules and the firewalls of most VPS providers filter traffic **before** it reaches your VM. Configure them with the same intent: 80/443 from anywhere, 22 from the VPN or bastion, everything else closed. They also protect you if the host firewall is misconfigured or disabled during maintenance.', 'Two layers configured with the same policy is not duplication; it is defence in depth. Keep both in code (Terraform, cloud-init) so they cannot drift silently.'],
      c: ['key', 'Cloud firewall + host firewall + correct bind addresses = three independent layers.'],
      add: ['sg'], o: { sg: { s: 'good', sub: '80/443 any · 22 VPN' } }, f: [['inet', 'sg', 'acc2'], ['sg', 'fw', 'good'], ['fw', 'svc', 'good', '80 · 443']] },
    { tag: 'PROBLEM', n: 'Docker bypass', h: 'Docker published ports bypass ufw',
      p: ['Ravi runs `docker run -d -p 6379:6379 redis` for a quick test. ufw says 6379 is denied, yet a port scan from outside shows it **open**. Docker inserts its own iptables/nftables rules in the `DOCKER` chains for published ports, and those packets are forwarded to the container before ufw’s input rules are consulted.', 'This surprises nearly everyone. A host firewall that you believe is protecting you does not see container ports at all.'],
      c: ['warn', 'With Docker, `-p 6379:6379` publishes to the world even when ufw denies 6379.'],
      add: ['dock'], o: { dock: { s: 'bad', sub: '-p 6379:6379 → DOCKER chain' }, svc: { c: [':22 ssh', ':80 http', ':443 https', ':6379 redis ⚠ open'] } }, f: [['inet', 'sg', 'acc2'], ['sg', 'dock', 'bad', 'bypasses ufw'], ['dock', 'svc', 'bad', ':6379']], m: ['2 public', 'deny incoming', '!redis :6379', 'no'] },
    { tag: 'SOLUTION', n: 'Fix Docker', h: 'Publishing container ports safely',
      p: ['The simplest fix: publish to loopback, `-p 127.0.0.1:6379:6379`, or do not publish at all and let containers talk over a Docker network (Compose does this by default). Only the reverse proxy container should publish 80 and 443.', 'For rules that must apply to containers, add them to the `DOCKER-USER` chain, which Docker evaluates before its own rules. And the cloud security group still blocks 6379, which is exactly why layers matter.'],
      c: ['tip', 'Rule of thumb: in Compose, only the proxy has `ports:`. Everything else uses `expose` or nothing.'],
      o: { dock: { s: 'good', sub: '-p 127.0.0.1:6379:6379' }, svc: { c: [':22 ssh', ':80 http', ':443 https', '127.0.0.1:6379 redis'] } }, f: [['inet', 'sg', 'acc2'], ['sg', 'fw', 'good'], ['fw', 'svc', 'good', '80 · 443']], d: ['+ Redis published only to the host', '+ Cloud firewall blocks it as a backstop'], m: ['2 public', 'deny incoming', '+none', 'no'] },
    { tag: 'SOLUTION', n: 'Verify', h: 'Verify from the outside',
      p: ['A firewall you have not tested is a hope. From a machine outside the network: `nmap -Pn -p 1-65535 --open 203.0.113.10` (only on hosts you own) lists every reachable port. The expected answer here is 80 and 443, plus 22 only from the VPN.', 'Automate it: a weekly CI job that scans your public IPs and fails if anything unexpected is open catches regressions like the Redis test before attackers do.'],
      c: ['key', 'Test the firewall from outside, regularly, and alert on unexpected open ports.'],
      o: { note: { t: 'nmap -Pn --open 203.0.113.10 → 80/tcp open, 443/tcp open' } }, m: ['2 public', 'deny incoming', 'none', '+yes'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: firewalls',
      table: [['Rule', 'How'], ['Default', 'ufw default deny incoming / allow outgoing'], ['Public', 'ufw allow 80,443/tcp'], ['SSH', 'ufw limit 22/tcp or allow from VPN range'], ['RHEL', 'firewall-cmd --add-service=https --permanent'], ['Cloud', 'Security group with the same policy'], ['Docker', 'Publish to 127.0.0.1; DOCKER-USER for rules'], ['Verify', 'nmap from outside, automated']],
      c: ['tip', 'Next: automate all of this with shell scripts that fail safely.'],
      o: { note: { t: 'Default deny, few doors, tested from outside.' } }, m: ['2 public', 'deny incoming', 'none', 'yes'] },
  ],
  code: { title: 'BASH', src: `# ufw (Ubuntu)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw limit 22/tcp                         # or: allow from 198.51.100.0/24 to any port 22
sudo ufw allow 80,443/tcp
sudo ufw enable
sudo ufw status verbose

# firewalld (RHEL, Rocky, Fedora)
sudo firewall-cmd --permanent --add-service=http --add-service=https
sudo firewall-cmd --permanent --add-rich-rule='rule family=ipv4 source address=198.51.100.0/24 service name=ssh accept'
sudo firewall-cmd --reload

# Docker: publish privately, not to the world
docker run -d --name redis -p 127.0.0.1:6379:6379 redis:7
sudo iptables -I DOCKER-USER -i eth0 -p tcp --dport 6379 -j DROP   # extra guard

# Verify from OUTSIDE (only scan hosts you own)
nmap -Pn --open -p- 203.0.113.10` },
  quiz: [
    ['Correct order when enabling ufw over SSH?', ['enable, then allow 22', 'allow 22, then enable', 'Order does not matter'], 1, 'Otherwise you lock yourself out.'],
    ['docker run -p 6379:6379 with ufw denying 6379 results in…', ['Port closed', 'Port reachable: Docker rules bypass ufw', 'Docker refuses to start'], 1, 'Publish to 127.0.0.1 or use DOCKER-USER.'],
    ['Why keep a cloud firewall and a host firewall?', ['Required by Linux', 'Defence in depth: either one alone can be misconfigured', 'Faster networking'], 1, 'Independent layers catch each other’s mistakes.'],
  ],
},

'shell-scripting': {
  min: 14,
  learn: ['Write scripts with a proper shebang and strict mode', 'Quote variables correctly and avoid word-splitting bugs', 'Use conditionals, loops and functions', 'Handle errors and clean up with trap', 'Accept arguments and validate input', 'Lint scripts with shellcheck and know when to switch to Python'],
  met: ['Script outcome', 'Hidden failures', 'Safe to re-run', 'Lint warnings'],
  nodes: {
    script: { k: 'doc', x: 140, y: 230, l: 'deploy.sh', i: 'code', sub: 'bash', w: 180 },
    build: { x: 430, y: 100, l: '1 build', i: 'layers', sub: 'docker build', w: 160 },
    push: { x: 430, y: 230, l: '2 push', i: 'globe', sub: 'registry', w: 160 },
    restart: { x: 430, y: 360, l: '3 restart', i: 'play', sub: 'compose up -d', w: 160 },
    health: { x: 720, y: 230, l: '4 health check', i: 'check', sub: 'curl /health', w: 190 },
    out: { k: 'text', x: 720, y: 420, w: 320, l: 'TERMINAL', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'It said OK', h: 'A deploy script that printed “Deployed!” and deployed nothing',
      p: ['`deploy.sh` builds an image, pushes it, restarts the stack and prints “Deployed!”. Last Friday the build failed on a syntax error, but bash carried on: the push re-sent the old image, the restart restarted the old version, and the script cheerfully printed “Deployed!”. The team spent an hour debugging a fix that had never shipped.', 'Bash, by default, ignores failures and keeps going. That is fine at an interactive prompt and dangerous in automation. A few lines at the top of every script change the default from “carry on” to “stop and say why”.'],
      c: ['warn', 'Without strict mode, a script’s exit code is only that of its last command. Everything before can fail silently.'],
      show: ['script', 'build', 'push', 'restart', 'out'], o: { build: { s: 'bad', sub: 'failed (ignored)' }, out: { t: 'ERROR: failed to solve: syntax error\nPushing old image…\nDeployed!' } }, f: [['script', 'build', 'bad'], ['script', 'push', 'acc2'], ['script', 'restart', 'acc2']], m: ['!“Deployed!” (false)', '!1', '?', '?'] },
    { tag: 'SOLUTION', n: 'Strict mode', h: 'Shebang and strict mode',
      p: ['Start every script with `#!/usr/bin/env bash` and `set -euo pipefail`. `-e` exits when a command fails; `-u` treats unset variables as errors (catching typos like `$IMGAE`); `-o pipefail` makes a pipeline fail if any stage fails, not just the last. Make it executable with `chmod +x deploy.sh`.', 'Now the failed build stops the script with exit code 1 before anything is pushed. The CI job goes red, which is exactly what should happen.'],
      c: ['key', '`set -euo pipefail` is the single most valuable line in any bash script.'],
      o: { build: { s: 'bad', sub: 'failed → script stops' }, out: { t: 'ERROR: failed to solve: syntax error\n(exit 1, nothing pushed)' } }, f: [['script', 'build', 'bad', 'exit 1']], d: ['+ First failure stops the script', '+ CI shows the failure'], m: ['+failed honestly', '+0', '?', '?'] },
    { tag: 'CONCEPT', n: 'Quoting', h: 'Quoting: the most common bash bug',
      p: ['Unquoted variables are split on spaces and expanded as globs. If `DIR="/srv/my app"`, then `rm -rf $DIR/cache` becomes `rm -rf /srv/my` and `app/cache`. Always write `"$DIR"`. The same applies to command substitution: `files="$(ls)"`, and to arrays: `"${args[@]}"`.', 'A famous real-world bug: `rm -rf "$STEAMROOT/"*` with an empty variable deleted users’ home directories. With `set -u` the unset variable is an error; with `${STEAMROOT:?not set}` the script refuses to continue with a helpful message.'],
      c: ['key', 'Quote every expansion: "$var", "$(cmd)", "${arr[@]}". Unquoted is the exception you justify.'],
      o: { out: { t: 'rm -rf "$DIR/cache"       # safe\nrm -rf "${DIR:?unset}/cache"   # refuses if empty' } }, f: [] },
    { tag: 'CONCEPT', n: 'Building blocks', h: 'Conditions, loops and functions',
      p: ['Test with `[[ … ]]`: `[[ -f "$FILE" ]]` (file exists), `[[ -z "$VAR" ]]` (empty), `[[ "$ENV" == prod ]]`, numeric `(( count > 3 ))`. `if command; then` branches on a command’s exit code directly, e.g. `if curl -fs "$URL" >/dev/null; then`.', 'Loops: `for host in web-01 web-02; do …; done`, `while read -r line; do …; done < file`. Functions group steps and use `local` variables: `health_check() { local url=$1; … }`. Keep functions small, named after what they do.'],
      c: ['tip', 'Use `[[ ]]` (bash) over `[ ]` (POSIX): it handles empty variables and patterns more safely.'],
      o: { out: { t: 'for i in {1..10}; do curl -fs "$URL" && break; sleep 3; done' } } },
    { tag: 'SOLUTION', n: 'Arguments', h: 'Arguments and input validation',
      p: ['Positional arguments are `$1`, `$2`, …, all of them `"$@"`, and their count `$#`. Validate early: `TAG=${1:?usage: deploy.sh <tag>}` exits with a usage message when missing. Check formats too, with a regex: `[[ "$TAG" =~ ^v[0-9]+\\.[0-9]+\\.[0-9]+$ ]] || die "bad tag"`.', 'Defaults come from environment variables with fallback: `REGISTRY=${REGISTRY:-ghcr.io/acme}`. A `die() { echo "ERROR: $*" >&2; exit 1; }` helper keeps messages consistent and on stderr.'],
      c: ['tip', 'Print a usage line with `-h`. In six months, you are the user who has forgotten the arguments.'],
      o: { out: { t: '$ ./deploy.sh\n./deploy.sh: line 4: 1: usage: deploy.sh <tag>' } } },
    { tag: 'SOLUTION', n: 'trap', h: 'Cleanup and error reporting with trap',
      p: ['`trap cleanup EXIT` runs a function whenever the script exits, successfully or not: remove temp files (`tmp=$(mktemp -d)`), release locks, stop helper containers. `trap \'echo "failed at line $LINENO" >&2\' ERR` reports exactly where a failure happened.', 'For deploys, the ERR trap is also the place to notify the team or trigger a rollback to the previous image tag.'],
      c: ['key', 'mktemp + trap EXIT = no leftover temp files, even when the script crashes halfway.'],
      o: { out: { t: 'failed at line 27: docker push "$IMAGE"\n(cleanup: removed /tmp/tmp.k2Jd)' } } },
    { tag: 'SOLUTION', n: 'Health gate', h: 'Prove success before saying so',
      p: ['“Deployed!” must mean the new version answers. After `docker compose up -d`, poll the health endpoint with a timeout, and check the version it reports equals the tag you deployed: `curl -fs localhost:8000/health | grep -q "\\"version\\":\\"$TAG\\""`. If it never becomes healthy, roll back to the previous tag and exit non-zero.', 'Make the script **idempotent**: running it twice with the same tag leaves the system in the same state. Then a retry after a network hiccup is always safe.'],
      c: ['tip', 'Exit 0 should mean “verified working”, not “reached the end of the file”.'],
      add: ['health'], o: { build: { s: 'good', sub: 'docker build' }, push: { s: 'good' }, restart: { s: 'good' }, health: { s: 'good', sub: 'version v1.8.2 ✓' }, out: { t: 'build ✓  push ✓  restart ✓  health v1.8.2 ✓\nDeployed v1.8.2' } }, f: [['script', 'build', 'good'], ['script', 'push', 'good'], ['script', 'restart', 'good'], ['restart', 'health', 'good', 'poll']], d: ['+ Success requires a passing health check', '+ Automatic rollback on failure'], m: ['+verified', '0', '+yes', '?'] },
    { tag: 'SOLUTION', n: 'shellcheck', h: 'Lint with shellcheck',
      p: ['`shellcheck deploy.sh` finds unquoted variables, useless `cat`s, `cd` without error handling, and dozens of subtle bugs, each with a code like SC2086 and an explanation. Run it in your editor and in CI; it catches most of the mistakes in this lesson automatically.', 'Know when to stop: once a script grows past roughly 100 lines, needs data structures, JSON parsing or real error handling, rewrite it in Python (or Go). Bash is superb glue for running commands, and poor at everything else.'],
      c: ['key', 'Bash for gluing commands; a real language for logic. shellcheck for whatever stays in bash.'],
      o: { out: { t: '$ shellcheck deploy.sh\n(no issues)' } }, m: ['verified', '0', 'yes', '+0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: safe shell scripts',
      table: [['Practice', 'Snippet'], ['Shebang', '#!/usr/bin/env bash'], ['Strict mode', 'set -euo pipefail'], ['Quote', '"$var" "$(cmd)" "${arr[@]}"'], ['Required arg', 'TAG=${1:?usage}'], ['Default', 'REGISTRY=${REGISTRY:-ghcr.io/acme}'], ['Cleanup', 'tmp=$(mktemp -d); trap "rm -rf $tmp" EXIT'], ['Report', 'trap … ERR with $LINENO'], ['Verify', 'health check before “done”'], ['Lint', 'shellcheck in editor + CI']],
      c: ['tip', 'Linux track complete. Next: containers, starting with why they exist.'],
      o: { out: { t: 'Fails loudly, cleans up, verifies, re-runnable.' } }, m: ['verified', '0', 'yes', '0'] },
  ],
  code: { title: 'DEPLOY.SH', src: `#!/usr/bin/env bash
# Usage: ./deploy.sh v1.8.2
set -euo pipefail

TAG=\${1:?usage: deploy.sh <tag>}
REGISTRY=\${REGISTRY:-ghcr.io/acme}
IMAGE="$REGISTRY/orders-api:$TAG"
HEALTH_URL=\${HEALTH_URL:-http://localhost:8000/health}

die() { echo "ERROR: $*" >&2; exit 1; }
trap 'echo "deploy failed at line $LINENO" >&2' ERR

[[ "$TAG" =~ ^v[0-9]+\\.[0-9]+\\.[0-9]+$ ]] || die "tag must look like v1.2.3"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

PREVIOUS=$(docker compose images api --format json 2>/dev/null | grep -o 'v[0-9.]*' | head -1 || true)

echo "building $IMAGE"
docker build -t "$IMAGE" .
docker push "$IMAGE"

echo "restarting"
TAG="$TAG" docker compose up -d api

for i in $(seq 1 20); do
  if curl -fs "$HEALTH_URL" | grep -q "\\"version\\":\\"$TAG\\""; then
    echo "Deployed $TAG"; exit 0
  fi
  sleep 3
done

echo "health check failed, rolling back to $PREVIOUS" >&2
[[ -n "$PREVIOUS" ]] && TAG="$PREVIOUS" docker compose up -d api
exit 1` },
  quiz: [
    ['What does set -o pipefail change?', ['Pipes run in parallel', 'A pipeline fails if any stage fails', 'Pipes are disabled'], 1, 'Otherwise only the last command counts.'],
    ['DIR="/srv/my app"; rm -rf $DIR/cache deletes…', ['/srv/my app/cache', '/srv/my and ./app/cache', 'Nothing'], 1, 'Unquoted variables are word-split.'],
    ['What is trap … EXIT used for?', ['Exiting faster', 'Running cleanup however the script ends', 'Catching keyboard input'], 1, 'Temp files and locks get cleaned up.'],
  ],
},
};
