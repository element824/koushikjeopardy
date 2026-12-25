"use strict";

(() => {
  function text(value, label, max) {
    if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
      throw new Error(`${label} must be text between 1 and ${max} characters.`);
    }
    return value.trim();
  }

  function validatePack(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The pack must be a JSON object.");
    const title = text(input.title, "Pack title", 80);
    const description = input.description === undefined ? "" : text(input.description, "Description", 240);
    if (!Array.isArray(input.categories) || input.categories.length < 2 || input.categories.length > 6) {
      throw new Error("Include between 2 and 6 categories.");
    }
    let rows;
    const names = new Set();
    const categories = input.categories.map((category, c) => {
      if (!category || typeof category !== "object") throw new Error(`Category ${c + 1} must be an object.`);
      const name = text(category.name, `Category ${c + 1} name`, 32);
      if (names.has(name.toLowerCase())) throw new Error("Category names must be unique.");
      names.add(name.toLowerCase());
      if (!Array.isArray(category.questions) || category.questions.length < 1 || category.questions.length > 5) {
        throw new Error(`${name}: include between 1 and 5 questions.`);
      }
      rows ??= category.questions.length;
      if (category.questions.length !== rows) throw new Error("Every category must have the same number of questions.");
      const questions = category.questions.map((clue, q) => {
        if (!clue || typeof clue !== "object") throw new Error(`${name}, question ${q + 1} must be an object.`);
        const result = {
          question: text(clue.question, `${name}, question ${q + 1}`, 500),
          answer: text(clue.answer, `${name}, answer ${q + 1}`, 300)
        };
        if (clue.note !== undefined) result.note = text(clue.note, `${name}, note ${q + 1}`, 500);
        return result;
      });
      return { name, questions };
    });
    return { title, ...(description ? { description } : {}), categories };
  }

  function createGame(pack, names, timerSeconds = 30) {
    if (!Array.isArray(names) || names.length < 2 || names.length > 6) throw new Error("Enter between 2 and 6 players.");
    const cleanNames = names.map(name => text(name, "Player name", 32));
    if (new Set(cleanNames.map(name => name.toLowerCase())).size !== cleanNames.length) throw new Error("Give each player a different name.");
    if (!Number.isInteger(timerSeconds) || timerSeconds < 1 || timerSeconds > 300) throw new Error("Choose a whole number of seconds between 1 and 300.");
    return { pack: validatePack(pack), players: cleanNames.map(name => ({ name, score: 0 })), timerSeconds, used: [], active: 0, history: [] };
  }

  function recordResult(game, category, row, player, result) {
    const key = `${category}:${row}`;
    if (!Number.isInteger(category) || !Number.isInteger(row) || !game.pack.categories[category]?.questions[row]) throw new Error("That tile does not exist.");
    if (game.used.includes(key)) throw new Error("That tile has already been played.");
    if (!Number.isInteger(player) || !game.players[player] || ![-1, 0, 1].includes(result)) throw new Error("Choose a valid player and result.");
    game.history.push({ scores: game.players.map(p => p.score), used: [...game.used], active: game.active });
    if (game.history.length > 20) game.history.shift();
    game.players[player].score += (row + 1) * 100 * result;
    game.used.push(key);
    game.active = (game.active + 1) % game.players.length;
  }

  function undo(game) {
    const previous = game.history.pop();
    if (!previous) return false;
    game.players.forEach((player, index) => { player.score = previous.scores[index]; });
    game.used = previous.used;
    game.active = previous.active;
    return true;
  }

  function restoreGame(input) {
    if (!input || !Array.isArray(input.players)) throw new Error("Saved game is invalid.");
    const game = createGame(input.pack, input.players.map(player => player?.name), input.timerSeconds === undefined ? 30 : input.timerSeconds);
    const tileKeys = new Set(game.pack.categories.flatMap((category, c) => category.questions.map((_, q) => `${c}:${q}`)));
    const validUsed = used => Array.isArray(used) && new Set(used).size === used.length && used.every(key => tileKeys.has(key));
    const validScores = scores => Array.isArray(scores) && scores.length === game.players.length && scores.every(score => Number.isSafeInteger(score) && score % 100 === 0 && Math.abs(score) <= 15000);
    const validActive = active => Number.isInteger(active) && active >= 0 && active < game.players.length;
    if (!validUsed(input.used) || !validScores(input.players.map(p => p.score)) || !validActive(input.active) || !Array.isArray(input.history) || input.history.length > 20) {
      throw new Error("Saved game data is invalid.");
    }
    for (const move of input.history) {
      if (!move || !validUsed(move.used) || !validScores(move.scores) || !validActive(move.active)) throw new Error("Saved undo history is invalid.");
    }
    game.players.forEach((player, i) => { player.score = input.players[i].score; });
    game.used = [...input.used];
    game.active = input.active;
    game.history = input.history.map(move => ({ scores: [...move.scores], used: [...move.used], active: move.active }));
    return game;
  }

  const api = { validatePack, createGame, recordResult, undo, restoreGame };
  if (typeof module !== "undefined") module.exports = api;
  else globalThis.QuizGame = api;
})();
