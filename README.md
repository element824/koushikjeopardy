# Quiz Night

A family-friendly, Jeopardy-inspired quiz board for a shared screen. Original starter clues mix accessible questions and harder challenges for teens and adults. It is not affiliated with the television show.

**Play:** https://element824.github.io/koushikjeopardy/

## Play together

Open the page, choose **New game**, select 2–6 players or teams, and enter their names. Set the time per question to a whole number from 1 to 300 seconds; the default is 30 seconds. When a tile opens, the countdown starts and the host can reveal the answer at any time; revealing stops the timer. The host then selects the person who answered and awards or deducts points. Both scoring choices finish the tile; **Nobody knows** finishes it without changing scores, even during the countdown. Closing an unanswered tile leaves it available and restarts its countdown the next time it is opened. Each finished tile advances the choosing turn. The host decides whether an answer is equivalent; no special answer phrasing is required.

The highest score wins, including shared wins for ties. Undo reverses up to 20 finished tiles. A new game keeps the question pack but resets scores. The game saves locally in the same browser when storage is available; clearing browser data removes saved progress. The timer setting is saved with the game and retained when importing a pack. An open question is not saved across page reloads. There are no accounts, trackers, external fonts, backend, multiplayer networking, or AI service calls. Imported text is rendered as text, not HTML.

## Add more topics

Choose **Question packs**:

1. Download the small, playable example JSON, or copy the included generation prompt into an AI tool you choose.
2. Replace the prompt's topic, generate a pack, and save only the JSON as a `.json` file (UTF-8; no Markdown fences). Review the questions for accuracy, ambiguity, difficulty, and suitability for your family. AI output is not authoritative.
3. Import the file and confirm the reset. A valid import keeps player names but resets scores and the board; an invalid or cancelled import leaves the game unchanged. Restore the original questions with **Restore starter pack**.

No API key is needed. The site cannot generate questions on its own: generation takes place separately. Do not send private information to an AI tool.

### Pack format

```json
{
  "title": "A tiny quiz",
  "description": "An optional short description",
  "categories": [
    {
      "name": "Space",
      "questions": [
        {
          "question": "Which planet is nicknamed the Red Planet?",
          "answer": "Mars",
          "note": "Optional answer explanation or accepted alternatives"
        }
      ]
    },
    {
      "name": "Numbers",
      "questions": [
        {
          "question": "What is 12 multiplied by 12?",
          "answer": "144"
        }
      ]
    }
  ]
}
```

Packs must contain 2–6 uniquely named categories, each with the same number of questions (1–5). Rows score 100–500 points in order; put easier questions first. File limit: 128 KiB.

| Field | Required | Maximum characters |
|---|---|---|
| `title` | Yes | 80 |
| `description` | No; omit if unused | 240 |
| category `name` | Yes | 32 |
| `question` | Yes | 500 |
| `answer` | Yes | 300 |
| `note` | No; omit if unused | 500 |

Required and supplied optional text must be nonempty after trimming. Extra fields are ignored. Packs contain text only; no image, executable code, or remote-resource fields are supported. Player names are limited to 32 characters and must be distinct.

## Run and check locally

The app is plain HTML, CSS, and JavaScript with no build step or runtime dependencies. Open `index.html` directly, or serve this folder:

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8080`. Clipboard permissions and persistence depend on the browser; manual prompt copying remains available.

Run the game/pack logic tests with Node.js 18 or newer:

```powershell
npm test
```

## GitHub Pages

Publish the repository root from the `main` branch in **Settings → Pages → Deploy from a branch**. No secrets, paid services, or server configuration are needed. Assets use relative paths so the site works under `/koushikjeopardy/`. Updates to the published branch trigger GitHub Pages builds.