# Contributing – FizyoPlan

## Branches
- **`main`**: always working, reviewed code. **Direct pushes are blocked.** Changes go in only through a Pull Request (PR) with the project owner's approval.
- Everyone works on **their own branch**. Branch names (short, English):
  - `feature/<short-description>` – new feature (e.g. `feature/exercise-videos`)
  - `fix/<short-description>` – bug fix (e.g. `fix/survey-age-check`)
  - `docs/...`, `chore/...` – docs / maintenance
  - `<name>/<short-description>` works too (e.g. `fehmi/exercise-videos`); Fehmi's branches use this form.

## Step by step
```bash
# 1) Update main and open your branch
git checkout main
git pull
git checkout -b feature/exercise-videos

# 2) Work, make small, meaningful commits (add files by name)
git add web/src/pages/ExerciseDetailPage.tsx
git commit -m "feat: add video player to exercise detail"

# 3) Push your branch to GitHub
git push -u origin feature/exercise-videos
```
4. Open a **Pull Request** on GitHub (`base: main` ← `compare: your branch`) and fill in the template.
5. **CI** (automated tests) must be green. The project owner reviews, asks for changes if needed and merges into `main` after approval.
6. If `main` moved on before the merge, update your branch:
   ```bash
   git checkout main && git pull
   git checkout feature/exercise-videos && git merge main
   ```

## Rules
- **Never** commit `.env` files, passwords or API keys (templates: `.env.example`).
- Before pushing: `server` → `npm test`, `web` → `npm run build`.
- If you change the API, update `server/API.md`.
- Code, comments, test names and docs are in English; text the user sees (screens, API error messages) is in Turkish.
- Never write health data to logs; call out clinical threshold/rule changes (`server/src/config/clinical.ts`) in the PR description.

## Running the project
See [README.md](README.md).
