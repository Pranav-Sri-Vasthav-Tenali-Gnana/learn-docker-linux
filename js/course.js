// Syllabus: tracks (g), modules and lesson outlines. Lesson content lives in js/lessons/<id>.js.
export const MODULES = [
  { g: 'Linux', id: 'm01', t: 'Linux Foundations', c: '#fbbf24', lv: 'Beginner', d: 'What Linux is and how to get around in the shell.', ls: [
    ['what-is-linux', 'What Linux Is', 'Kernel, distributions, and why servers and containers run Linux.'],
    ['shell-basics', 'The Shell & Commands', 'Prompts, commands, arguments, help and history.'],
    ['filesystem', 'The Filesystem Tree', '/, /etc, /var, /home and finding your way.'],
    ['files-text', 'Working with Files & Text', 'cat, less, grep, find, sed, awk and pipes.'],
    ['editors', 'Editing Files on a Server', 'nano and just enough vim.'] ] },
  { g: 'Linux', id: 'm02', t: 'Users, Permissions & Packages', c: '#f472b6', lv: 'Beginner', d: 'Who can do what, and how software gets installed.', ls: [
    ['users-groups', 'Users & Groups', 'Accounts, groups and least privilege.'],
    ['permissions', 'File Permissions', 'rwx, chmod, chown and umask.'],
    ['sudo-root', 'sudo & root', 'Doing admin work safely.'],
    ['packages', 'Package Managers', 'apt, dnf and keeping systems patched.'] ] },
  { g: 'Linux', id: 'm03', t: 'Processes & Services', c: '#60a5fa', lv: 'Intermediate', d: 'Running programs, keeping them running, and finding out why they stopped.', ls: [
    ['processes', 'Processes & Signals', 'ps, top, kill and what signals do.'],
    ['systemd', 'Services with systemd', 'Units, systemctl, restarts and boot.'],
    ['logs', 'Logs & journalctl', 'Where logs go and how to search them.'],
    ['resources', 'CPU, Memory & Disk', 'Finding the bottleneck with free, df, du, iostat.'],
    ['scheduling', 'Scheduled Jobs', 'cron and systemd timers.'] ] },
  { g: 'Linux', id: 'm04', t: 'Networking & Remote Access', c: '#38bdf8', lv: 'Intermediate', d: 'Getting packets and people onto your server, safely.', ls: [
    ['net-basics', 'IPs, Ports & DNS', 'Addresses, ports, sockets and name resolution.'],
    ['net-tools', 'Network Troubleshooting', 'ss, curl, dig, ping and traceroute.'],
    ['ssh', 'SSH & Keys', 'Logging in with keys, config files and tunnels.'],
    ['firewall', 'Firewalls', 'ufw / firewalld and only opening what you need.'],
    ['shell-scripting', 'Shell Scripting', 'Variables, loops, exit codes and safe scripts.'] ] },

  { g: 'Docker', id: 'm05', t: 'Containers & Images', c: '#2dd4bf', lv: 'Beginner', d: 'What containers are and how images work.', ls: [
    ['why-containers', 'Why Containers', '"Works on my machine" and how containers fix it.'],
    ['containers-vs-vms', 'Containers vs Virtual Machines', 'Namespaces, cgroups and sharing the kernel.'],
    ['images-layers', 'Images & Layers', 'Read-only layers, tags, digests and registries.'],
    ['docker-run', 'Running Containers', 'docker run, ports, env vars, logs and exec.'],
    ['container-lifecycle', 'Container Lifecycle', 'Create, start, stop, restart policies and cleanup.'] ] },
  { g: 'Docker', id: 'm06', t: 'Building Images', c: '#34d399', lv: 'Intermediate', d: 'Writing Dockerfiles that are small, fast to build and safe.', ls: [
    ['dockerfile-basics', 'Dockerfile Basics', 'FROM, COPY, RUN, CMD and ENTRYPOINT.'],
    ['layer-caching', 'Layer Caching', 'Ordering instructions for fast rebuilds.'],
    ['multi-stage', 'Multi-stage Builds', 'Build big, ship small.'],
    ['image-size', 'Smaller Images', 'Base images, .dockerignore and slim runtimes.'],
    ['build-args-secrets', 'Build Args & Build Secrets', 'Configuring builds without leaking secrets.'] ] },
  { g: 'Docker', id: 'm07', t: 'Data & Networking', c: '#a78bfa', lv: 'Intermediate', d: 'Persisting data and connecting containers.', ls: [
    ['volumes', 'Volumes & Bind Mounts', 'Where container data lives and survives.'],
    ['container-networking', 'Container Networking', 'Bridge networks, DNS between containers, published ports.'],
    ['config-env', 'Configuration & Environment', 'Env vars, config files and 12-factor apps.'],
    ['healthchecks', 'Health Checks', 'Telling Docker when your app is really ready.'] ] },
  { g: 'Docker', id: 'm08', t: 'Docker Compose', c: '#c084fc', lv: 'Intermediate', d: 'Multi-container apps defined in one file.', ls: [
    ['compose-basics', 'Compose Basics', 'services, ports, volumes and networks in compose.yaml.'],
    ['compose-dev', 'Compose for Local Development', 'Hot reload, databases and seed data.'],
    ['compose-deps', 'Dependencies & Startup Order', 'depends_on, health checks and retries.'],
    ['compose-profiles', 'Profiles, Overrides & Env Files', 'One stack, many environments.'] ] },
  { g: 'Docker', id: 'm09', t: 'Production Containers', c: '#f87171', lv: 'Advanced', d: 'Running containers securely and reliably.', ls: [
    ['container-security', 'Container Security', 'Non-root users, minimal images, scanning and capabilities.'],
    ['registries', 'Registries & Tagging', 'Pushing, tagging strategies and immutable digests.'],
    ['logging-monitoring', 'Logging & Monitoring Containers', 'stdout logs, metrics and resource limits.'],
    ['debugging', 'Debugging Containers', 'exec, logs, inspect and common failures.'],
    ['ci-cd-docker', 'Docker in CI/CD', 'Building, scanning and pushing images in pipelines.'] ] },

  { g: 'Capstone', id: 'm10', t: 'Ship Real Apps', c: '#94a3b8', lv: 'Capstone', d: 'End-to-end projects with Linux and Docker.', ls: [
    ['containerize-fastapi', 'Containerise a FastAPI + Postgres App', 'Dockerfile, Compose, migrations and health checks.'],
    ['deploy-vps', 'Deploy to a Linux VPS', 'Harden the server, run Compose, add HTTPS with a reverse proxy.'],
    ['zero-downtime-docker', 'Zero-downtime Updates', 'Rolling out new images without dropping requests.'],
    ['intro-kubernetes', 'From Compose to Kubernetes', 'When one server is not enough: pods, deployments, services.'] ] },
];

export const LESSONS = [];
MODULES.forEach((m, mi) => m.ls.forEach(([id, t, sub], li) => LESSONS.push({ id, t, sub, m, mi, li })));
export const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const files = m => m.f || [m.id];
