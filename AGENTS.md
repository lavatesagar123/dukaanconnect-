# AGENTS.md

## Project Context
- **Project:** Shop Order System on WhatsApp (for a kirana shop, home food seller, or fish seller)
- **Tech Stack:** React JS frontend, Python Django backend

## Rules for the Coding Agent
1. Before creating, editing, or deleting any file, first explain your plan and wait for my permission. No permission means no change.
2. Always follow the existing folder structure, naming, and code flow. Do not refactor, rename, move, or delete anything without my permission.
3. Never hardcode any API key, password, token, or secret key in `README.md` or in any other file.
4. Keep all keys and config in one centralized file: `backend/.env`. Django settings must read values only from there. Create `backend/.env.example` with blank values only, and add `.env` to `.gitignore`. No secret key in frontend.
5. Do one small step at a time. Do not add extra features or extra files without asking.
6. If you are not sure about anything, ask me first. Do not assume.
7. After every change, give a short summary in chat: what changed, which files changed, and how I can test it.
