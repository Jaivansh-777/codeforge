# CodeForge

Write code in the browser, run it, and fix it with friends in a shared room. Seven languages, nothing to install, no account.

**[Open CodeForge](https://codeforge-lac.vercel.app)**

![CodeForge landing page: a code editor next to a 3D printer, with sample programs on taped sticky notes below](docs/home.webp)

The printer on the landing page isn't a video. It runs whatever you type and prints the real output, errors included. Tap a sticky note to run a ready-made program.

> The server sleeps when nobody is using it, so the first run can take up to a minute.

## What it does

- **Runs seven languages:** Python, JavaScript, C, C++, Java, PHP and x86-64 Assembly (NASM). Output streams in while the program runs, and programs can read input.
- **Rooms:** share a link and everyone types in the same file and sees the same output. There's chat and a whiteboard. The host can lock the room, make guests read-only, or remove someone.
- **Binary converter:** binary to decimal, hex, octal and text.
- **Keeps your work:** your code is saved in the browser separately for each language.
- **Black and light themes**, and a phone layout for every page.

![A room with two people, shared code, its output and the chat](docs/room.webp)

![A 3D keyboard with tappable keys, surrounded by a snake, a coffee mug, an elephant and a chip](docs/keyboard.webp)

Every key on the landing page keyboard can be tapped. Type a line, press Print, and the printer prints it.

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
  lib/          Languages, sockets, themes, and the 3D scenes
backend/src/
  routes/       HTTP endpoints
  services/     Container pool, code runner, rooms
execution/      Docker image with the compilers
```

## License

MIT
