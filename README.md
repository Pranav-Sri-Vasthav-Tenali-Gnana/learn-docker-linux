# Harbor: learn Linux & Docker, one step at a time

An interactive, step-by-step course on Linux and Docker for people who build and ship software: the shell and filesystem, users and permissions, processes, systemd, logs and resources, networking, SSH and firewalls, shell scripting, containers and images, Dockerfiles, volumes and networks, Docker Compose, production containers (security, registries, monitoring, debugging, CI/CD), and four end-to-end capstones.

**Live site:** https://pranav-sri-vasthav-tenali-gnana.github.io/learn-docker-linux/

## What's inside
- **46 lessons in 10 modules**, grouped into tracks: Linux · Docker · Capstone.
- Each lesson is an animated step-by-step story (setup → problem → solution → trade-off → recap) with a diagram, live metrics, "what changed", a recap table, a quiz, and a "Build it" tab with real commands and files (bash, systemd units, Dockerfiles, compose.yaml, GitHub Actions, Kubernetes YAML).
- **Playground:**
  - a simulated Linux terminal on a fake server (files, permissions, sudo, pipes, processes and signals),
  - a Docker CLI simulator (run, ps, logs, exec, inspect, stop, rm, volumes) that reproduces common mistakes such as port clashes, missing env vars and slow stops,
  - a chmod calculator that explains what each mode allows.
- **Dockerfile Lab:** choose base image, instruction order, multi-stage, non-root user, .dockerignore, cache mounts, CMD form and secret handling, and get an estimated image size, rebuild times, a security score, a review with the lesson behind each finding, and the generated Dockerfile.
- **Cheatsheets:** one page per module, generated from the lessons.
- Progress is saved in your browser. No account, no backend.

## Run locally
```
node tools/serve.mjs 5181     # then open http://localhost:5181
node tools/check.mjs          # validate lesson data
```
Sister projects: [learn-rest-api](https://github.com/Pranav-Sri-Vasthav-Tenali-Gnana/learn-rest-api) · [learn-ai-engineering](https://github.com/Pranav-Sri-Vasthav-Tenali-Gnana/learn-ai-engineering).
