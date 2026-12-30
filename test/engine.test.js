import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accuse, caseFile, go, hint, inspect, look, newGame, take, talk } from '../src/engine.js';
import { CLUES } from '../src/world.js';

// Runs actions in order and returns the last state and every result.
function play(actions, state = newGame()) {
  const results = [];
  for (const [action, args] of actions) {
    const out = action(state, args ?? {});
    state = out.state;
    results.push(out.result);
  }
  return { state, results, last: results.at(-1) };
}

test('the game opens on the shore path with the lighthouse up ahead', () => {
  const { result } = look(newGame());
  assert.equal(result.place, 'The shore path');
  assert.deepEqual(result.exits.map((each) => each.direction), ['north', 'east', 'up']);
  assert.equal(result.exits.find((each) => each.direction === 'east').locked, true);
});

test('a full playthrough solves the case', () => {
  const { state, last } = play([
    [go, { direction: 'up' }],
    [inspect, { thing: 'stairs' }],
    [talk, { person: 'Tomas', topic: 'the cove gate' }],
    [go, { direction: 'up' }],
    [inspect, { thing: 'the lamp' }],
    [go, { direction: 'down' }],
    [go, { direction: 'down' }],
    [go, { direction: 'the cove' }],
    [inspect, { thing: 'lantern' }],
    [go, { direction: 'west' }],
    [go, { direction: 'north' }],
    [inspect, { thing: 'teacup' }],
    [accuse, { suspect: 'Lionel Marsh' }],
  ]);
  assert.equal(last.correct, true);
  assert.equal(state.solved, true);
  assert.ok(['valve_closed', 'boot_prints', 'cove_lantern', 'sleeping_draught'].every((clue) => state.clues.includes(clue)));
});

test('accusing the culprit before proving anything does not close the case', () => {
  const { state, last } = play([[accuse, { suspect: 'Marsh' }]]);
  assert.equal(last.correct, false);
  assert.equal(state.solved, false);
});

test('proof of sabotage alone is not enough to convict', () => {
  const { last } = play([[go, { direction: 'up' }], [go, { direction: 'up' }], [inspect, { thing: 'lamp' }],
    [accuse, { suspect: 'marsh' }]]);
  assert.equal(last.correct, false);
  assert.match(last.text, /0 of 2/);
});

test('the cove stays locked until Tomas hands over the key, and he does only once the prints are found', () => {
  const early = play([[go, { direction: 'east' }]]);
  assert.equal(early.last.moved, false);
  const refused = play([[go, { direction: 'up' }], [talk, { person: 'tomas', topic: 'give me the key to the cove' }]]);
  assert.equal(refused.state.inventory.includes('gate_key'), false);
  const given = play([[go, { direction: 'up' }], [inspect, { thing: 'stairs' }], [talk, { person: 'tomas', topic: 'key' }]]);
  assert.deepEqual(given.last.gained, [{ new_item: 'gate key' }]);
});

test('the boots match the prints only once the prints were seen', () => {
  const blind = play([[go, { direction: 'north' }], [go, { direction: 'west' }], [inspect, { thing: 'boots' }]]);
  assert.equal(blind.state.clues.includes('boot_match'), false);
  const seen = play([[go, { direction: 'up' }], [inspect, { thing: 'stairs' }], [go, { direction: 'down' }],
    [go, { direction: 'north' }], [go, { direction: 'west' }], [inspect, { thing: 'boots' }]]);
  assert.equal(seen.last.new_clue, CLUES.boot_match);
});

test('Tomas confesses his alibi only when shown the torn logbook, and Agnes confirms it', () => {
  const lying = play([[go, { direction: 'up' }], [talk, { person: 'Tomas', topic: 'where were you last night' }]]);
  assert.equal(lying.last.says.length, 1);
  const confessed = [[go, { direction: 'up' }], [go, { direction: 'up' }], [inspect, { thing: 'logbook' }],
    [go, { direction: 'down' }], [talk, { person: 'Tomas', topic: 'last night' }]];
  const unconfirmed = play([...confessed, [accuse, { suspect: 'Tomas' }]]);
  assert.ok(unconfirmed.state.clues.includes('tomas_alibi'));
  assert.doesNotMatch(unconfirmed.last.text, /alibi/);
  const { state, last } = play([...confessed, [go, { direction: 'down' }], [go, { direction: 'north' }],
    [talk, { person: 'Agnes', topic: 'Clara' }], [accuse, { suspect: 'Tomas' }]]);
  assert.ok(state.clues.includes('alibi_confirmed'));
  assert.match(last.text, /alibi you confirmed/);
});

test('Agnes knows of Clara before the confession, but confirms nothing', () => {
  const { state, last } = play([[go, { direction: 'north' }], [talk, { person: 'Agnes', topic: 'who is Clara?' }]]);
  assert.equal(last.says.length, 1);
  assert.equal(state.clues.includes('alibi_confirmed'), false);
});

test('a thing answers to the other words a player uses for it', () => {
  const room = [[go, { direction: 'north' }], [go, { direction: 'west' }]];
  assert.match(play([...room, [inspect, { thing: 'the ledgers' }]]).last.text, /tide table/);
  assert.match(play([...room, [inspect, { thing: 'tide table' }]]).last.text, /Ledgers/);
  assert.match(play([[inspect, { thing: 'the wreck' }]]).last.text, /mast/);
  const prints = play([[go, { direction: 'up' }], [inspect, { thing: 'prints' }]]);
  assert.ok(prints.state.clues.includes('boot_prints'));
});

test('a person talks only where they are, and a topic matches whole words', () => {
  assert.match(play([[talk, { person: 'Marsh', topic: 'night' }]]).last.text, /nobody here/);
  const { last } = play([[go, { direction: 'north' }], [talk, { person: 'Agnes', topic: 'what about the weather' }]]);
  assert.ok(last.will_talk_about.includes('lamp'));
});

test('an item taken leaves its place and can be inspected anywhere', () => {
  const { state, last } = play([[go, { direction: 'north' }], [take, { item: 'teacup' }], [go, { direction: 'south' }],
    [inspect, { thing: 'teacup' }]]);
  assert.equal(last.new_clue, CLUES.sleeping_draught);
  assert.deepEqual(caseFile(state).result.carrying, ['teacup']);
  assert.equal(play([[go, { direction: 'north' }], [take, { item: 'teacup' }], [take, { item: 'teacup' }]]).last.taken, false);
});

test('a place shows a name only once the player has been there', () => {
  const { result } = look(newGame());
  assert.ok(result.exits.every((exit) => exit.to === 'somewhere you have not been'));
});

test('a hint points at the next thing to do, and never names the culprit, from the first move to the last', () => {
  const route = [
    [go, { direction: 'up' }], [inspect, { thing: 'stairs' }], [talk, { person: 'Tomas', topic: 'the cove gate' }],
    [go, { direction: 'up' }], [inspect, { thing: 'lamp' }], [inspect, { thing: 'logbook' }], [go, { direction: 'down' }],
    [talk, { person: 'Tomas', topic: 'last night' }], [go, { direction: 'down' }], [go, { direction: 'cove' }],
    [inspect, { thing: 'lantern' }], [go, { direction: 'west' }], [go, { direction: 'north' }], [inspect, { thing: 'teacup' }],
    [talk, { person: 'Agnes', topic: 'Clara' }], [go, { direction: 'west' }], [inspect, { thing: 'boots' }],
  ];
  let state = newGame();
  const hints = [hint(state).result.hint];
  for (const [action, args] of route) {
    state = action(state, args).state;
    hints.push(hint(state).result.hint);
  }
  assert.match(hints[0], /lamp room/);
  assert.match(hints.at(-1), /accuse when you are sure/);
  assert.ok(hints.every((text) => !/marsh|lionel|brandy|smuggl/i.test(text)), hints.join('\n'));
  assert.equal(hint(state).result.narrator_knows_the_answer, false);
});
