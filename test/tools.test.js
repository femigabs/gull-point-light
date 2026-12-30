import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_TOOLS, gameToolSource } from '../src/tools.js';
import { newGame } from '../src/engine.js';
import { CULPRIT } from '../src/world.js';

function memoryStore() {
  let state = newGame();
  const log = [];
  return { read: () => state, write: (next, entry) => { state = next; log.push(entry); }, log, get state() { return state; } };
}

test('the tools list every action with a schema the model can fill', async () => {
  const names = (await gameToolSource(memoryStore()).listTools()).map((tool) => tool.name);
  assert.deepEqual(names, ['look_around', 'go', 'inspect', 'take', 'talk_to', 'accuse', 'hint', 'case_file']);
  for (const tool of GAME_TOOLS) {
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.inputSchema.additionalProperties, false);
  }
});

test('a call changes the stored state and returns JSON the model reads', async () => {
  const store = memoryStore();
  const tools = gameToolSource(store);
  const moved = JSON.parse(await tools.callTool('go', { direction: 'up' }));
  assert.equal(moved.place, 'The foot of the lighthouse');
  assert.equal(store.state.place, 'lighthouse_base');
  assert.equal(store.log[0].tool, 'go');
});

test('a call with a missing argument or an unknown tool is a tool error', async () => {
  const tools = gameToolSource(memoryStore());
  await assert.rejects(tools.callTool('go', {}), /needs direction/);
  await assert.rejects(tools.callTool('give_me_the_answer', {}), /Unknown tool/);
});

test('no tool description or schema names the culprit or the solution', () => {
  const text = JSON.stringify(GAME_TOOLS).toLowerCase();
  assert.equal(text.includes(CULPRIT), false);
  assert.equal(text.includes('brandy'), false);
});
