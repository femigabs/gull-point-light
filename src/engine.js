// The rules of the game, with no page and no model: each action takes the state and the player's words, changes the
// state, and returns what the player learns. Everything the narrator says comes from these results, so the game
// cannot be talked into a clue, a key or an ending the player has not earned.

import { ALIASES, CLUES, CULPRIT, DISCOVERIES, ITEMS, LINKS, LINKS_NEEDED, PEOPLE, PLACES, SABOTAGE, START } from './world.js';

export function newGame(caseId = 1) {
  return { caseId, place: START, visited: [START], inventory: [], taken: [], clues: [], met: [], accusations: 0,
    solved: false, turns: 0 };
}

const normal = (text) => String(text ?? '').toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .replace(/\b(the|a|an|mr|mrs|miss|at|to|on|in|with)\b/g, ' ').replace(/\s+/g, ' ').trim();

const has = (list, value) => list.includes(value);
const add = (list, value) => (has(list, value) ? list : [...list, value]);

function itemsHere(state) {
  return (PLACES[state.place].items ?? []).filter((item) => !has(state.taken, item));
}

function peopleHere(state) {
  return PLACES[state.place].people ?? [];
}

// The words a thing answers to: its id, its name and each word of its name.
function answersTo(id, name, words) {
  const all = [id, name, ...(words ?? [])].map(normal);
  return (text) => {
    const wanted = normal(text);
    return wanted !== '' && all.some((each) => each === wanted || each.split(' ').includes(wanted)
      || wanted.split(' ').includes(each));
  };
}

function personNamed(state, text) {
  return peopleHere(state).find((id) => answersTo(id, PEOPLE[id].name)(text));
}

function placeView(state) {
  const place = PLACES[state.place];
  return {
    place: place.name,
    description: place.description,
    things_to_inspect: Object.keys(place.features ?? {}),
    items_here: itemsHere(state).map((id) => ITEMS[id].name),
    people_here: peopleHere(state).map((id) => ({ name: PEOPLE[id].name, who: PEOPLE[id].role, manner: PEOPLE[id].manner })),
    exits: Object.entries(place.exits).map(([direction, to]) => ({
      direction,
      to: has(state.visited, to) ? PLACES[to].name : 'somewhere you have not been',
      ...(PLACES[to].lockedBy && !has(state.inventory, PLACES[to].lockedBy) ? { locked: true } : {}),
    })),
  };
}

function step(state, changes) {
  return { ...state, ...changes, turns: state.turns + 1 };
}

export function look(state) {
  return { state, result: placeView(state) };
}

export function go(state, { direction }) {
  const place = PLACES[state.place];
  const wanted = normal(direction);
  const exit = Object.entries(place.exits).find(([way, to]) => normal(way) === wanted
    || answersTo(to, PLACES[to].name)(direction));
  if (!exit) {
    return { state, result: { moved: false, text: `There is no way "${direction}" from here.`, exits: Object.keys(place.exits) } };
  }
  const to = exit[1];
  const lock = PLACES[to].lockedBy;
  if (lock && !has(state.inventory, lock)) {
    return { state: step(state, {}), result: { moved: false, text: PLACES[to].lockedText } };
  }
  const next = step(state, { place: to, visited: add(state.visited, to) });
  return { state: next, result: { moved: true, ...placeView(next) } };
}

export function inspect(state, { thing }) {
  const place = PLACES[state.place];
  const reachable = [...itemsHere(state), ...state.inventory];
  const item = reachable.find((id) => answersTo(id, ITEMS[id].name)(thing));
  const feature = Object.keys(place.features ?? {}).find((id) => answersTo(id, id, ALIASES[id])(thing));
  const person = personNamed(state, thing);
  const id = item ?? feature;
  if (!id) {
    if (person) {
      const { name, role, manner } = PEOPLE[person];
      return { state: step(state, {}), result: { text: `${name}, ${role}. ${manner}` } };
    }
    return { state, result: { text: `You see no "${thing}" here.`, things_to_inspect: Object.keys(place.features ?? {}),
      items: reachable.map((each) => ITEMS[each].name) } };
  }
  const plain = item ? ITEMS[id].description : place.features[id];
  const discovery = DISCOVERIES[id];
  if (!discovery || (discovery.needs && !has(state.clues, discovery.needs))) {
    return { state: step(state, {}), result: { text: plain } };
  }
  const fresh = !has(state.clues, discovery.clue);
  const next = step(state, { clues: add(state.clues, discovery.clue) });
  return { state: next, result: { text: discovery.text, ...(fresh ? { new_clue: CLUES[discovery.clue] } : {}) } };
}

export function take(state, { item }) {
  const id = itemsHere(state).find((each) => answersTo(each, ITEMS[each].name)(item));
  if (!id) {
    const held = state.inventory.find((each) => answersTo(each, ITEMS[each].name)(item));
    return { state, result: { taken: false, text: held ? `You already carry the ${ITEMS[held].name}.` : `There is no "${item}" here to take.` } };
  }
  const next = step(state, { inventory: add(state.inventory, id), taken: add(state.taken, id) });
  return { state: next, result: { taken: true, text: `You take the ${ITEMS[id].name}.` } };
}

export function talk(state, { person, topic }) {
  const id = personNamed(state, person);
  if (!id) {
    const here = peopleHere(state).map((each) => PEOPLE[each].name);
    return { state, result: { text: here.length ? `${person} is not here. Here: ${here.join(', ')}.` : 'There is nobody here to talk to.' } };
  }
  const who = PEOPLE[id];
  // A topic's word or phrase counts as a whole word of the player's question, so "out" never matches "about".
  const wanted = ` ${normal(topic)} `;
  const found = Object.entries(who.topics).find(([name, { words }]) => (
    [name, ...words].some((word) => wanted.includes(` ${normal(word)} `))));
  let next = step(state, { met: add(state.met, id) });
  if (!found) {
    return { state: next, result: { speaker: who.name, manner: who.manner, says: [`${who.name} has nothing to say about that.`],
      will_talk_about: Object.keys(who.topics) } };
  }
  const says = [];
  const gained = [];
  for (const line of found[1].lines) {
    if (line.needs && !has(next.clues, line.needs)) {
      continue;
    }
    says.push(line.text);
    if (line.gives?.clue && !has(next.clues, line.gives.clue)) {
      next = { ...next, clues: add(next.clues, line.gives.clue) };
      gained.push({ new_clue: CLUES[line.gives.clue] });
    }
    if (line.gives?.item && !has(next.inventory, line.gives.item)) {
      next = { ...next, inventory: add(next.inventory, line.gives.item) };
      gained.push({ new_item: ITEMS[line.gives.item].name });
    }
  }
  return { state: next, result: { speaker: who.name, manner: who.manner, says, ...(gained.length ? { gained } : {}) } };
}

function suspectNamed(text) {
  return Object.keys(PEOPLE).find((id) => answersTo(id, PEOPLE[id].name)(text));
}

export function accuse(state, { suspect }) {
  if (state.solved) {
    return { state, result: { text: 'The case is closed. Start a new case to play again.' } };
  }
  const id = suspectNamed(suspect);
  if (!id) {
    return { state, result: { text: `Nobody called "${suspect}" is part of this case. The people here are ${Object.values(PEOPLE).map((each) => each.name).join(', ')}.` } };
  }
  const next = step(state, { accusations: state.accusations + 1 });
  const links = LINKS.filter((clue) => has(state.clues, clue)).length;
  if (id !== CULPRIT) {
    const cleared = id === 'tomas' && has(state.clues, 'alibi_confirmed');
    return { state: next, result: { correct: false, text: cleared
      ? 'Tomas has an alibi you confirmed yourself: Clara’s mother saw him in the village while the lamp was dark. Think again.'
      : `You lay out your case against ${PEOPLE[id].name}, but it does not hold. Nothing you have found puts them at the valve.` } };
  }
  if (!has(state.clues, SABOTAGE)) {
    return { state: next, result: { correct: false, text: 'Marsh laughs. “Accuse me of what? Lamps go out in storms.” You have not shown the light was put out on purpose.' } };
  }
  if (links < LINKS_NEEDED) {
    return { state: next, result: { correct: false, text: `Marsh folds his arms. “And what ties me to it?” You need more that ties him to the night: ${links} of ${LINKS_NEEDED} so far.` } };
  }
  return {
    state: { ...next, solved: true },
    result: {
      correct: true,
      ending: 'Marsh’s composure breaks. He needed the light dark for twenty minutes so a lugger could land French brandy at the cove unseen: he drugged Agnes’s tea, waited for Tomas to slip away, and shut the valve. He never thought of the Wren. The constable takes him at noon, and Agnes keeps the light that night herself.',
      turns: next.turns,
      clues_found: `${state.clues.length} of ${Object.keys(CLUES).length}`,
    },
  };
}

// One nudge toward the next thing worth doing, chosen from what the player has found so far. It points at a place, a
// thing or a person to ask, and never at the culprit: the narrator answers "who did it?" with this, not a theory.
const HINTS = [
  [(s) => !has(s.clues, 'valve_closed') && !has(s.visited, 'lamp_room'), 'Nobody has searched the lamp room at the top of the tower yet.'],
  [(s) => !has(s.clues, 'valve_closed'), 'The lamp itself may tell you whether it failed or was put out.'],
  [(s) => !has(s.clues, 'boot_prints'), 'The iron stair at the foot of the tower is worth a closer look.'],
  [(s) => !has(s.clues, 'sleeping_draught'), 'Agnes slept through a storm, which she never does. Her cottage may hold a reason.'],
  [(s) => !has(s.clues, 'logbook_torn'), 'The watch logbook in the lamp room should record last night.'],
  [(s) => has(s.clues, 'logbook_torn') && !has(s.clues, 'tomas_alibi'), 'Tomas might tell a different story about last night if he knew what you found in the logbook.'],
  [(s) => !has(s.clues, 'boot_match'), 'Somewhere on the point there may be boots to compare with the prints on the stair.'],
  [(s) => !has(s.inventory, 'gate_key'), 'Tomas keeps the key to the cove gate. He may part with it once he hears about the sand on his stair.'],
  [(s) => !has(s.clues, 'cove_lantern'), 'The cove below the cliffs hasn’t been searched.'],
  [(s) => has(s.clues, 'tomas_alibi') && !has(s.clues, 'alibi_confirmed'), 'Agnes may know whether Tomas’s story about the village holds.'],
];

export function hint(state) {
  const found = HINTS.find(([applies]) => applies(state));
  return {
    state,
    result: {
      hint: found ? found[1] : 'You have found what there is to find. Weigh who had the means, the chance and a reason, and accuse when you are sure.',
      narrator_knows_the_answer: false,
    },
  };
}

export function caseFile(state) {
  return {
    state,
    result: {
      case: state.caseId,
      solved: state.solved,
      location: PLACES[state.place].name,
      carrying: state.inventory.map((id) => ITEMS[id].name),
      clues: state.clues.map((id) => CLUES[id]),
      people_spoken_to: state.met.map((id) => PEOPLE[id].name),
      turns: state.turns,
    },
  };
}
