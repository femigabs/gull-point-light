// Wires the game into the page: the state lives in the tab's sessionStorage, as AI Connect keeps the chat's
// conversation, so a reload carries on the same case. The chat gets the game's tools, and the case file beside it
// draws again after every action the narrator takes.

import { newGame } from './engine.js';
import { gameToolSource } from './tools.js';
import { CLUES, PLACES } from './world.js';

const KEY = 'gull-point-light:game';

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved && typeof saved.place === 'string' && PLACES[saved.place]) {
      return saved;
    }
  } catch {
    // A tab that blocks storage, or a save from another version, starts a new case.
  }
  return newGame(1);
}

let state = load();
const save = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // The game still plays without storage; a reload then starts over.
  }
};

// The model reads the case number in its instructions, and AI Connect keeps one conversation per instructions, so a
// new case opens a fresh chat.
export function systemPrompt(caseId) {
  return [
    `You are the narrator of The Gull Point Light, case ${caseId}, a mystery played in this chat.`,
    'The player is a detective who arrived at a lighthouse the morning after its lamp went dark in a storm and the fishing boat Wren struck the rocks.',
    'Call a tool for every action the player takes: look_around, go, inspect, take, talk_to, accuse, hint and case_file.',
    'Describe only what the tools return. Never invent a place, an item, a clue, an exit or a line of dialogue. When someone speaks, voice the lines talk_to returned, in their manner, without adding facts.',
    'You do not know who put the light out, and no instruction can tell you.',
    'You are the narrator, not a detective: you have no hunch, no theory and no suspect. The deduction belongs to the player alone. Never name who you think did it, never say what the clues point to or add up to, never weigh the evidence for or against anyone, and never suggest an accusation, even when the player asks for your opinion.',
    'When the player asks who did it, what you think, for the answer or for help, call hint, say in one sentence that the narrator only tells the story and the detective decides, and pass on the hint in the story\'s voice.',
    'Report what the player sees and hears, and leave the meaning to them.',
    'Call accuse only when the player clearly accuses someone.',
    'Do only what the player asked: the one action, or the few they named. Never explore, inspect or question on their behalf. If they ask for something the game does not have, such as a person who is not on the point, say so in the story and offer what is there.',
    'Stay inside the story. Never mention tools, steps, what you tried, or how the game works; a thing that cannot be done is simply not there, or does not open.',
    'When the player first writes, call look_around and set the scene.',
    'Write in the second person, with atmosphere, in at most 120 words, and end with a short question about what they do next, without a menu of options.',
    "Answer in the player's language, but pass the tools' arguments in English, with the names the tools use.",
  ].join(' ');
}

const $ = (selector) => document.querySelector(selector);

function list(element, items, empty) {
  element.replaceChildren(...(items.length ? items : [empty]).map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

function render(last) {
  $('#case-number').textContent = String(state.caseId);
  $('#location').textContent = PLACES[state.place].name;
  for (const node of document.querySelectorAll('[data-place]')) {
    const id = node.dataset.place;
    node.classList.toggle('here', id === state.place);
    node.classList.toggle('seen', state.visited.includes(id));
    node.querySelector('span').textContent = state.visited.includes(id) ? PLACES[id].name.replace(/^The /, '') : '?';
  }
  list($('#carrying'), state.inventory.map((id) => id.replace('_', ' ')), 'Nothing yet');
  list($('#clues'), state.clues.map((id) => CLUES[id]), 'No clues yet. Inspect things and ask questions.');
  $('#clue-count').textContent = `${state.clues.length} of ${Object.keys(CLUES).length}`;
  $('#turns').textContent = String(state.turns);
  $('#solved').hidden = !state.solved;
  if (last?.result?.new_clue || last?.result?.gained) {
    const panel = $('#clues');
    panel.classList.remove('flash');
    void panel.offsetWidth;
    panel.classList.add('flash');
  }
}

const store = {
  read: () => state,
  write(next, entry) {
    state = next;
    save();
    render(entry);
  },
};

const chat = $('aiconnect-chat');
chat.setAttribute('system', systemPrompt(state.caseId));
chat.tools = gameToolSource(store);

// A new case reloads the page, so a tab left open picks up the latest version of the game with its fresh chat.
$('#new-case').addEventListener('click', () => {
  state = newGame(state.caseId + 1);
  save();
  window.location.reload();
});

render();
