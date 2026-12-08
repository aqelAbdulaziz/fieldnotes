# Fieldnotes

A responsive notes manager built for the SuDu AI full-stack internship pre-task. Notes have a title and content. The interface supports creating, browsing, searching, editing, and deleting notes, with a confirmation dialog before deletion.

**Live demo** · https://fieldnotes-aqel.onrender.com/

The free demo may take a moment to wake up. Its SQLite storage is temporary across host restarts and redeploys.

## Run it locally

Install Node.js 24 and run:

```bash
npm ci
npm run build
npm start
```

Open http://localhost:3000. The server creates `data/notes.sqlite` automatically. For development, run `npm run dev:api` and `npm run dev` in separate terminals and open the URL printed by Vite.

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/notes` | List notes, latest update first |
| POST | `/api/notes` | Create a note from `title` and `content` |
| PUT | `/api/notes/:id` | Replace a note's title and content |
| DELETE | `/api/notes/:id` | Delete a note |

The Express server serves both the API and the Vue production build, so deployment needs one service. The SQLite file stores notes across server restarts. SQL statements use parameters, and the API validates text fields independently of the browser.

## Deploy

Configure a Node.js 24 web service with build command `npm ci && npm run build` and start command `npm start`. The server uses the host's `PORT`. Attach persistent storage and set `DATABASE_PATH` to a file on that mount so notes survive redeployment. Without a persistent mount, the host may discard notes on restart or redeploy. The app is a shared demo without user accounts. Use sample text only.

The live demo was checked in a browser for create, persistence across a page reload, edit, and confirmed deletion.

## Development Process

ChatGPT generated the initial implementation in response to this prompt: “okay can you do that for me make th esystem and put it on my git hub public and as they asked or shall i make the system in the visual studio or you can do it here”. Two aspects of that generated output and their verification are recorded below.

| AI output | How it was verified and why |
| --- | --- |
| An Express REST API backed by Node's SQLite module | An HTTP smoke test exercised create, list, update, and delete. It also checked that a blank title returns 400 and an unknown note returns 404, so the API can be used independently of the frontend. |
| A Vue single-page interface with a native confirmation dialog | The Vue production build was compiled and served through Express. The delete handler is wired to the dialog's confirmation button, while Cancel closes the dialog. This keeps destructive actions behind an explicit confirmation. |

Both examples came from the same initial prompt. Add any further AI prompts and your own verification or changes here as you review the project.
