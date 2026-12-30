// The game's actions as an AI Connect ToolSource, which runs in the visitor's page. The model plays narrator and
// calls these tools for every action; the tools hold the state, so a clue, a key or the ending reaches the story only
// when the player earned it.

import { accuse, caseFile, go, hint, inspect, look, take, talk } from './engine.js';

const text = (description) => ({ type: 'string', description });
const object = (properties) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
});

export const GAME_TOOLS = [
  {
    name: 'look_around',
    title: 'Look around',
    description: 'Describes where the player is: the place, the things to inspect, the items, the people and the exits.',
    annotations: { readOnlyHint: true },
    inputSchema: object({}),
  },
  {
    name: 'go',
    title: 'Go',
    description: 'Moves the player through an exit, by its direction (north, south, east, west, up, down) or by the name of the place.',
    inputSchema: object({ direction: text('The direction or the place, such as "up" or "the cottage".') }),
  },
  {
    name: 'inspect',
    title: 'Inspect',
    description: 'Examines a thing, an item or a person where the player is, or an item the player carries. Inspecting is how clues are found.',
    inputSchema: object({ thing: text('What to examine, such as "lamp", "stairs" or "teacup".') }),
  },
  {
    name: 'take',
    title: 'Take',
    description: 'Picks up an item where the player is.',
    inputSchema: object({ item: text('The item to take.') }),
  },
  {
    name: 'talk_to',
    title: 'Talk to',
    description: 'Asks a person where the player is about a topic. Returns the exact lines the person says, which the narrator voices without adding facts.',
    inputSchema: object({ person: text('Who to talk to, such as "Agnes".'), topic: text('What to ask about, in a few words, such as "last night" or "the tea".') }),
  },
  {
    name: 'accuse',
    title: 'Accuse',
    description: 'Names the person the player believes put the light out. The case closes only when the clues the player found prove it. Call it only when the player clearly asks to accuse someone.',
    inputSchema: object({ suspect: text('The person accused.') }),
  },
  {
    name: 'hint',
    title: 'Hint',
    description: 'A nudge toward the next thing worth doing. Call it whenever the player asks who did it, what you think, for the answer, for help or for a hint. It never names a culprit, and neither do you.',
    annotations: { readOnlyHint: true },
    inputSchema: object({}),
  },
  {
    name: 'case_file',
    title: 'Case file',
    description: 'The player’s notes: where they are, what they carry, the clues they found and whom they spoke to.',
    annotations: { readOnlyHint: true },
    inputSchema: object({}),
  },
];

const ACTIONS = {
  look_around: look,
  go,
  inspect,
  take,
  talk_to: talk,
  accuse,
  hint,
  case_file: caseFile,
};

// `store` holds the state: `read()` gives it and `write(state, action)` keeps the next one.
export function gameToolSource(store) {
  return {
    async listTools() {
      return GAME_TOOLS;
    },
    async callTool(name, args) {
      const action = ACTIONS[name];
      if (!action) {
        throw new Error(`Unknown tool ${name}`);
      }
      const tool = GAME_TOOLS.find((each) => each.name === name);
      for (const field of tool.inputSchema.required) {
        if (typeof args?.[field] !== 'string' || !args[field].trim()) {
          throw new Error(`${name} needs ${field}, a short text.`);
        }
      }
      const { state, result } = action(store.read(), args ?? {});
      store.write(state, { tool: name, args, result });
      return JSON.stringify(result);
    },
  };
}
