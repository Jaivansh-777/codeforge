<h1 align="center">CodeForge</h1>

<p align="center">Write code in the browser, run it, and fix it with friends in a shared room.<br>Seven languages, nothing to install, no account.</p>

<p align="center">
  <a href="https://codeforge-lac.vercel.app"><b>Open CodeForge</b></a> &nbsp;|&nbsp;
  <a href="https://codeforge-lac.vercel.app/compiler">Full editor</a> &nbsp;|&nbsp;
  <a href="#run-it-yourself">Run it yourself</a> &nbsp;|&nbsp;
  <a href="#api">API</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_14-000000?logo=nextdotjs&logoColor=white" alt="Next.js 14">
  <img src="https://img.shields.io/badge/TypeScript-2242CC?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/Socket.IO-EE4A26?logo=socketdotio&logoColor=white" alt="Socket.IO">
  <img src="https://img.shields.io/badge/Docker-2242CC?logo=docker&logoColor=white" alt="Docker">
</p>

![CodeForge landing page: a code editor next to a 3D printer, with sample programs on taped sticky notes below](docs/home.webp)

The printer isn't a video. It runs whatever you type and prints the real output, errors included. Tap a sticky note to run a ready-made program.

> The server sleeps when nobody is using it, so the first run can take up to a minute.

## What it does

- **Runs seven languages:** Python, JavaScript, C, C++, Java, PHP and x86-64 Assembly (NASM). Output streams in while the program runs, and programs can read input.
- **Rooms:** share a link and everyone types in the same file and sees the same output. There's chat and a whiteboard. The host can lock the room, make guests read-only, or remove someone.
- **Binary converter:** binary to decimal, hex, octal and text.
- **Keeps your work:** your code is saved in the browser separately for each language.
- **Black and light themes**, and a phone layout for every page.

### The editor

![The editor with a Python program on the left and its output on the right](frontend/public/editor.webp)

### Rooms

![A room with two people, shared code, its output and the chat](docs/room.webp)

### A keyboard you can tap

![A 3D keyboard with tappable keys, surrounded by a snake, a coffee mug, an elephant and a chip](docs/keyboard.webp)

Type a line, press Print, and the printer prints it. The coloured keys and the toys switch the language. Further up the landing page, eight 3D switches turn binary into a number and a letter.

## How it works

```
Browser (Next.js)  <-- Socket.IO -->  Backend (Express)  -->  Docker container
                                            |
                                            +--> no Docker? runs the program directly
```

1. The editor sends your code over a socket.
2. The backend takes a ready container from a pool. It keeps three warm per language, so a run doesn't wait for one to start.
3. Output goes back as it's printed. In a room, everyone gets it.

| Part | Built with |
|---|---|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS, Monaco Editor, Three.js |
| Backend | Node.js, Express, Socket.IO, Dockerode |
| Hosting | Vercel (frontend), Render (backend) |

The 3D models are built in code from simple shapes, so there are no model files to download. Scenes load as you scroll to them and stop drawing when they're off screen.

## Run it yourself

You need Node.js 20 or newer, and Docker for the sandbox.

```bash
git clone https://github.com/Jaivansh-777/CodeForge.git
cd CodeForge

# Image with all the compilers
docker build -t codeforge-executor:latest ./execution

# Backend on port 4000
cd backend
npm install
npm run dev
```

In a second terminal:

```bash
cd CodeForge/frontend
npm install
npm run dev
```

Open http://localhost:3000.

> **Keep Docker running.** If the backend can't reach Docker, it runs programs directly on your machine with no sandbox. Only do that with code you trust.

## Sandbox limits

These apply when Docker is running:

| Limit | Value |
|---|---|
| Network | None |
| User | Non-root |
| Files | Read-only, except a 64 MB temp folder |
| Memory | 256 MB |
| CPU | 1 core |
| Processes | 50 |
| Time | 10 seconds |

### Known issues in Docker mode

- C, C++ and Assembly compile but fail with "Permission denied", because the temp folder doesn't allow programs to run from it.
- A program that passes the time limit crashes the backend instead of being stopped.

## Settings

Backend environment variables, all optional:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `4000` | Backend port |
| `EXECUTION_TIMEOUT` | `10` | Seconds a program may run |
| `EXECUTION_MEMORY_LIMIT` | `256` | Memory in MB |
| `EXECUTION_CPU_LIMIT` | `1` | CPU cores |
| `EXECUTION_OUTPUT_LIMIT` | `65536` | Longest output |
| `EXECUTION_MAX_FILE_SIZE` | `65536` | Longest program |
| `POOL_SIZE_PER_LANG` | `3` | Warm containers per language |

The frontend reads `NEXT_PUBLIC_API_URL`, the backend's address. It defaults to `http://localhost:4000` in development.

## API

The site uses sockets, but you can also run code over HTTP. The limit is 30 requests a minute per IP address.

```bash
curl -X POST http://localhost:4000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"language": "python", "code": "print(input()[::-1])", "input": "hello"}'
```

| Endpoint | Does |
|---|---|
| `POST /api/execute` | Runs `code` in `language`, with optional `input` |
| `GET /api/languages` | Lists the languages |
| `POST /api/binary` | Converts a `binary` string |
| `GET /api/health` | Health check |

## Where things are

```
frontend/src/
  app/          Pages: landing, compiler, room
  components/   Editor, output, room and whiteboard UI
  lib/          Languages, sample programs, sockets, themes, and the 3D scenes
backend/src/
  routes/       HTTP endpoints
  services/     Container pool, code runner, rooms
execution/      Docker image with the compilers
```

## License

MIT
