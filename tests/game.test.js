"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validatePack, createGame, recordResult, undo, restoreGame } = require("../game.js");
const starter = require("../starter-pack.js");
const fresh = () => createGame(starter, ["Alex", "Sam", "Taylor"]);

test("starter pack is playable and has six complete five-question categories", () => {
  const pack = validatePack(starter);
  assert.equal(pack.categories.length, 6);
  assert.ok(pack.categories.every(c => c.questions.length === 5));
});

test("pack validation rejects malformed input without altering its source", () => {
  for (const bad of [null, [], {}, { ...starter, categories: [] }, { ...starter, title: " " }]) {
    assert.throws(() => validatePack(bad));
  }
  const input = structuredClone(starter);
  input.categories[1].questions.pop();
  assert.throws(() => validatePack(input), /same number/);
  input.categories[1].questions.push({ question: "Q?", answer: "" });
  assert.throws(() => validatePack(input), /answer/);
  input.categories[1] = structuredClone(input.categories[0]);
  assert.throws(() => validatePack(input), /unique/);
  assert.equal(starter.categories[1].questions.length, 5);
});

test("valid small packs normalize text and remove unknown properties", () => {
  const pack = validatePack({ title: " Small ", categories: [
    { name: "One", questions: [{ question: " Q? ", answer: "<script>not executable</script>", extra: "unused" }] },
    { name: "Two", questions: [{ question: "Q?", answer: "A" }] }
  ], extra: true });
  assert.equal(pack.title, "Small");
  assert.equal(pack.description, undefined);
  assert.equal(pack.extra, undefined);
  assert.deepEqual(pack.categories[0].questions[0], { question: "Q?", answer: "<script>not executable</script>" });
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(createGame(pack, ["A", "B"])))), createGame(pack, ["A", "B"]));
});

test("scoring supports positive, negative, skipped tiles, and turn wraparound", () => {
  const game = fresh();
  recordResult(game, 0, 4, 1, 1);
  assert.deepEqual(game.players.map(p => p.score), [0, 500, 0]);
  assert.equal(game.active, 1);
  recordResult(game, 1, 2, 0, -1);
  recordResult(game, 2, 0, 2, 0);
  assert.deepEqual(game.players.map(p => p.score), [-300, 500, 0]);
  assert.equal(game.active, 0);
  assert.equal(game.used.length, 3);
});

test("repeated or invalid moves cannot mutate scores or history", () => {
  const game = fresh();
  recordResult(game, 0, 0, 0, 1);
  const before = structuredClone(game);
  for (const args of [[0, 0, 0, 1], [-1, 1, 0, 1], [1, 8, 0, 1], [1, 1, 9, 1], [1, 1, 0, 4], ["1", 1, 0, 1]]) {
    assert.throws(() => recordResult(game, ...args));
    assert.deepEqual(game, before);
  }
});

test("undo restores the exact state and is bounded to 20 scored moves", () => {
  const game = fresh();
  recordResult(game, 0, 0, 0, -1);
  assert.ok(undo(game));
  assert.deepEqual(game, fresh());
  assert.equal(undo(game), false);
  for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) recordResult(game, c, r, 0, 1);
  assert.equal(game.players[0].score, 9000);
  assert.equal(game.history.length, 20);
  for (let i = 0; i < 20; i++) undo(game);
  assert.equal(game.used.length, 10);
});

test("save restoration roundtrips and rejects corrupt scores, tiles, and undo data", () => {
  const game = fresh();
  recordResult(game, 0, 2, 2, -1);
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(game))), game);
  for (const change of [
    g => { g.players[0].score = "100"; },
    g => { g.used = ["6:0"]; },
    g => { g.used = ["0:0", "0:0"]; },
    g => { g.active = -1; },
    g => { g.history = [null]; },
    g => { g.history[0].scores = [1]; }
  ]) {
    const invalid = structuredClone(game);
    change(invalid);
    assert.throws(() => restoreGame(invalid));
  }
});

test("player setup enforces unique readable names and limits", () => {
  assert.throws(() => createGame(starter, ["One"]), /2 and 6/);
  assert.throws(() => createGame(starter, ["Same", "same"]), /different/);
  assert.throws(() => createGame(starter, ["", "B"]), /Player name/);
  assert.throws(() => createGame(starter, ["a".repeat(33), "B"]), /32/);
});

test("games with three, four, or five named players score and rotate correctly", () => {
  for (const count of [3, 4, 5]) {
    const names = Array.from({ length: count }, (_, i) => `Player ${i + 1}`);
    const game = createGame(starter, names);
    names.forEach((name, i) => {
      assert.equal(game.active, i);
      recordResult(game, i, 0, i, 1);
      assert.equal(game.players[i].score, 100);
      assert.equal(game.players[i].name, name);
    });

    assert.equal(game.active, 0);
    assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(game))), game);
  }
});

test("timer duration defaults, validates, and survives save restoration", () => {
  assert.equal(fresh().timerSeconds, 30);
  for (const seconds of [1, 45, 300]) {
    const game = createGame(starter, ["Alex", "Sam"], seconds);
    assert.equal(restoreGame(JSON.parse(JSON.stringify(game))).timerSeconds, seconds);
  }
  for (const seconds of [0, -1, 301, 1.5, NaN, "30", null]) {
    assert.throws(() => createGame(starter, ["Alex", "Sam"], seconds), /seconds/);
    assert.throws(() => restoreGame({ ...fresh(), timerSeconds: seconds }), /seconds/);
  }
});

test("old saved games retain progress and default to a 30-second timer", () => {
  const game = fresh();
  recordResult(game, 0, 0, 1, 1);
  delete game.timerSeconds;
  const restored = restoreGame(game);
  assert.equal(restored.timerSeconds, 30);
  assert.equal(restored.players[1].score, 100);
  assert.deepEqual(restored.used, ["0:0"]);
  assert.equal(restored.history.length, 1);
});
