"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const { validatePack, createGame, recordResult, undo, restoreGame } = globalThis.QuizGame;
  const STORAGE_KEY = "quiz-night-v1";
  const MAX_FILE_BYTES = 128 * 1024;
  let game = createGame(globalThis.STARTER_PACK, ["Sanju", "Maya", "Ria"]);
  let currentClue = null;
  let pendingPack = null;
  let focusTile = null;
  let timerInterval = null;
  let timerDeadline = 0;

  const prompt = `Create an original, family-friendly quiz question pack about [YOUR TOPIC].
Audience: ages 13, 15, and 20, plus adults. Mix accessible questions with satisfying challenges. Avoid graphic, adult, or hateful material.
Return ONLY valid JSON, with no Markdown fences or commentary.
Format:
{"title":"Pack title","description":"Short description","categories":[{"name":"Category","questions":[{"question":"Question?","answer":"Answer","note":"Optional explanation or acceptable alternatives"}]}]}
Requirements:
- 6 uniquely named categories, exactly 5 questions per category.
- Questions in each category go from easier (100 points) to harder (500 points). Do not add a points field.
- Title: 1–80 characters. Description: 1–240 characters. Category names: 1–32 characters.
- Each question: 1–500 characters. Each answer: 1–300 characters. Optional note: 1–500 characters; omit it if not needed.
- Make wording unambiguous. Avoid rapidly changing facts and subjective answers.
- Write original clues, not copied quiz-show material. Verify factual answers using reliable sources; do not invent facts. If uncertain, replace the question.
- Include acceptable alternate answers in the note when useful.
- No personal information, external images, links, or HTML.
Before returning, check that the JSON parses and all 30 answers are correct.`;
  $("generation-prompt").textContent = prompt;

  function notify(message) {
    $("notice").textContent = message;
    $("notice").hidden = false;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    } catch (error) {
      notify(`This game cannot be saved in this browser (${error.name}). Keep this page open to retain your progress.`);
    }
  }

  function openDialog(id) {
    $(id).showModal();
  }

  function render() {
    $("pack-title").textContent = game.pack.title;
    $("pack-description").textContent = game.pack.description || "A fresh set of questions for your next game night.";
    const columns = game.pack.categories.length;
    const rows = game.pack.categories[0].questions.length;
    const total = columns * rows;
    $("pack-meta").textContent = `${columns} CATEGORIES  /  ${total} QUESTIONS  /  EVERYONE’S INVITED`;
    $("players").replaceChildren(...game.players.map((player, index) => {
      const button = document.createElement("button");
      button.className = `player${index === game.active ? " active" : ""}`;
      button.setAttribute("aria-pressed", String(index === game.active));
      button.setAttribute("aria-label", `${player.name}, ${player.score} points${index === game.active ? ", choosing next" : ""}`);
      const avatar = document.createElement("span");
      avatar.className = "avatar";
      avatar.textContent = player.name.slice(0, 1).toUpperCase();
      avatar.setAttribute("aria-hidden", "true");
      const details = document.createElement("span");
      for (const [className, content] of [["player-name", player.name], ["player-score", player.score.toLocaleString()], ["turn", index === game.active ? "YOUR PICK" : "CONTENDER"]]) {
        const span = document.createElement("span");
        span.className = className;
        span.textContent = content;
        details.append(span);
      }
      button.append(avatar, details);
      button.addEventListener("click", () => { game.active = index; save(); render(); $("players").children[index].focus(); });
      return button;
    }));
    const board = $("board");
    board.style.setProperty("--columns", columns);
    board.replaceChildren();
    game.pack.categories.forEach(category => {
      const heading = document.createElement("h3");
      heading.className = "category";
      heading.textContent = category.name;
      board.append(heading);
    });
    for (let row = 0; row < rows; row++) {
      game.pack.categories.forEach((category, column) => {
        const key = `${column}:${row}`;
        const played = game.used.includes(key);
        const tile = document.createElement("button");
        tile.className = "tile";
        tile.dataset.key = key;
        tile.textContent = played ? "✓" : (row + 1) * 100;
        tile.disabled = played;
        tile.setAttribute("aria-label", `${category.name}, ${(row + 1) * 100} points${played ? ", played" : ""}`);
        tile.addEventListener("click", () => showClue(column, row));
        board.append(tile);
      });
    }
    $("progress-label").textContent = `${game.used.length} of ${total} played`;
    $("progress-percent").textContent = `${Math.round(game.used.length / total * 100)}%`;
    $("progress").max = total;
    $("progress").value = game.used.length;
    $("undo-button").disabled = game.history.length === 0;
    $("finish").hidden = game.used.length !== total;
    if (game.used.length === total) {
      const top = Math.max(...game.players.map(p => p.score));
      const winners = game.players.filter(p => p.score === top).map(p => p.name);
      $("winner").textContent = `${winners.join(" & ")} ${winners.length === 1 ? "wins" : "share the win"} with ${top.toLocaleString()} points!`;
    }
  }

  function showClue(category, row) {
    stopTimer();
    currentClue = { category, row };
    focusTile = `${category}:${row}`;
    const clue = game.pack.categories[category].questions[row];
    $("clue-category").textContent = game.pack.categories[category].name;
    $("clue-value").textContent = `${(row + 1) * 100} POINTS`;
    $("clue-question").textContent = clue.question;
    // Keep unrevealed answers out of the dialog's accessibility tree and DOM text.
    $("clue-answer").textContent = "";
    $("clue-note").textContent = "";
    $("answer-area").hidden = true;
    $("reveal-button").hidden = false;
    $("reveal-button").disabled = true;
    $("timer-status").textContent = `You have ${game.timerSeconds} seconds. The answer can be revealed when time is up.`;
    $("answer-player").replaceChildren(...game.players.map((player, index) => new Option(player.name, String(index))));
    $("answer-player").value = String(game.active);
    openDialog("clue-dialog");
    timerDeadline = Date.now() + game.timerSeconds * 1000;
    updateTimer();
    timerInterval = setInterval(updateTimer, 100);
  }

  function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerDeadline = 0;
  }

  function updateTimer() {
    const remaining = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
    $("timer-display").textContent = `${remaining} s`;
    if (remaining === 0) {
      stopTimer();
      $("timer-status").textContent = "Time’s up! The answer can now be revealed.";
      $("reveal-button").disabled = false;
    }
  }

  function finishClue(result) {
    if (!currentClue || (result !== 0 && $("answer-area").hidden)) return;
    recordResult(game, currentClue.category, currentClue.row, Number($("answer-player").value), result);
    stopTimer();
    $("clue-dialog").close();
    currentClue = null;
    save();
    render();
    const next = $("board").querySelector("button:not(:disabled)");
    if (next) next.focus();
    else $("play-again").focus();
  }

  function showSetup() {
    $("player-count").value = String(game.players.length);
    $("timer-seconds").value = String(game.timerSeconds);
    $("player-name-fields").replaceChildren(...Array.from({ length: 6 }, (_, index) => {
      const field = document.createElement("div");
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.id = `player-name-${index + 1}`;
      input.type = "text";
      input.maxLength = 32;
      input.required = true;
      input.value = game.players[index]?.name || "";
      label.htmlFor = input.id;
      label.textContent = `Player or team ${index + 1}`;
      field.append(label, input);
      return field;
    }));
    updatePlayerFields();
    $("setup-error").textContent = "";
    openDialog("setup-dialog");
  }

  function updatePlayerFields() {
    const count = Number($("player-count").value);
    [...$("player-name-fields").children].forEach((field, index) => {
      field.hidden = index >= count;
      field.querySelector("input").disabled = index >= count;
    });
  }

  function proposePack(pack) {
    pendingPack = pack;
    $("confirm-description").textContent = `“${pack.title}” — ${pack.categories.length} categories, ${pack.categories.length * pack.categories[0].questions.length} questions.`;
    openDialog("confirm-dialog");
  }

  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
  $("clue-dialog").addEventListener("close", () => {
    if ($("clue-dialog").open) return;
    stopTimer();
    currentClue = null;
    const tile = [...$("board").querySelectorAll("button")].find(button => button.dataset.key === focusTile);
    if (tile && !tile.disabled) tile.focus();
  });
  $("confirm-dialog").addEventListener("close", () => { pendingPack = null; });
  $("help-button").addEventListener("click", () => openDialog("help-dialog"));
  for (const id of ["packs-button", "explore-packs"]) $(id).addEventListener("click", () => { $("pack-error").textContent = ""; openDialog("packs-dialog"); });
  for (const id of ["new-button", "play-again"]) $(id).addEventListener("click", showSetup);
  $("player-count").addEventListener("change", updatePlayerFields);
  $("setup-form").addEventListener("submit", event => {
    event.preventDefault();
    try {
      const names = [...$("player-name-fields").querySelectorAll("input:not(:disabled)")].map(input => input.value.trim());
      const next = createGame(game.pack, names, $("timer-seconds").valueAsNumber);
      game = next;
      $("setup-dialog").close();
      save();
      render();
    } catch (error) {
      $("setup-error").textContent = error.message;
    }
  });
  $("reveal-button").addEventListener("click", () => {
    if (!currentClue || $("reveal-button").disabled) return;
    stopTimer();
    const clue = game.pack.categories[currentClue.category].questions[currentClue.row];
    $("clue-answer").textContent = clue.answer;
    $("clue-note").textContent = clue.note || "";
    $("answer-area").hidden = false;
    $("reveal-button").hidden = true;
    $("answer-player").focus();
  });
  $("correct-button").addEventListener("click", () => finishClue(1));
  $("wrong-button").addEventListener("click", () => finishClue(-1));
  $("skip-button").addEventListener("click", () => finishClue(0));
  $("undo-button").addEventListener("click", () => { if (undo(game)) { save(); render(); $("undo-button").disabled ? $("new-button").focus() : $("undo-button").focus(); } });
  $("pack-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    $("pack-error").textContent = "";
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error("This pack is too large. Choose a JSON file smaller than 128 KB.");
      const content = await file.text();
      let parsed;
      try { parsed = JSON.parse(content.replace(/^\uFEFF/, "")); }
      catch { throw new Error("This file is not valid JSON. Remove Markdown fences and check commas and quotation marks."); }
      proposePack(validatePack(parsed));
    } catch (error) {
      $("pack-error").textContent = `Couldn’t load that pack: ${error.message} Your current game is unchanged.`;
    } finally {
      event.target.value = "";
    }
  });
  $("starter-button").addEventListener("click", () => proposePack(validatePack(globalThis.STARTER_PACK)));
  $("confirm-load").addEventListener("click", () => {
    if (!pendingPack) return;
    game = createGame(pendingPack, game.players.map(player => player.name), game.timerSeconds);
    $("confirm-dialog").close();
    $("packs-dialog").close();
    save();
    render();
    notify(`Loaded “${game.pack.title}”. Fresh board, fresh start!`);
  });
  $("download-example").addEventListener("click", () => {
    const example = {
      title: "A quick warm-up",
      description: "A tiny, ready-to-play example. Add more categories and questions to make it your own.",
      categories: [
        { name: "Kitchen corner", questions: [
          { question: "Which fruit is dried to make raisins?", answer: "Grapes" },
          { question: "What is the Japanese word for the savoury fifth basic taste?", answer: "Umami" }
        ] },
        { name: "Number crunch", questions: [
          { question: "How many sides does a hexagon have?", answer: "Six" },
          { question: "What is the smallest prime number greater than 10?", answer: "11" }
        ] }
      ]
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(example, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "quiz-night-example.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("copy-prompt").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      $("copy-prompt").textContent = "Copied!";
      setTimeout(() => { $("copy-prompt").textContent = "Copy prompt"; }, 2000);
    } catch {
      $("pack-error").textContent = "Clipboard access is unavailable. Select and copy the prompt text manually.";
    }
  });

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) game = restoreGame(JSON.parse(saved));
  } catch (error) {
    notify(`Saved progress could not be restored (${error.message}). A fresh starter game is shown. Browser storage may be unavailable.`);
  }
  render();
})();
