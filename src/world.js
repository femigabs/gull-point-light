// The world of The Gull Point Light: its places, the things in them, the people and what each one knows. Nothing here
// reaches the model until a tool hands it over, so the narrator cannot tell a player what the player has not found.

export const START = 'shore_path';

// What a player needs for the case to close: the proof the lamp was put out on purpose, and two of the three things
// that tie the culprit to it.
export const CULPRIT = 'marsh';
export const SABOTAGE = 'valve_closed';
export const LINKS = ['boot_match', 'sleeping_draught', 'cove_lantern'];
export const LINKS_NEEDED = 2;

export const CLUES = {
  valve_closed: 'The lamp’s fuel valve was screwed shut by hand. The light did not fail: someone put it out.',
  boot_prints: 'Wet, sandy boot prints climb the lighthouse stairs, with a ring of hobnails at the heel.',
  logbook_torn: 'Last night’s page of the watch logbook has been torn out.',
  sleeping_draught: 'Agnes’s teacup smells of laudanum. Someone drugged her tea, and Agnes says Mr Marsh brought it.',
  boot_match: 'The hobnails on Lionel Marsh’s boots match the prints on the lighthouse stairs.',
  cove_lantern: 'A signal lantern scratched “L.M.” sits beside crates of untaxed brandy at the cove.',
  tomas_alibi: 'Tomas says he left his watch from half past one to ten past two to meet Clara in the village, and never touched the valve.',
  alibi_confirmed: 'Clara’s mother caught Tomas at her door in the village at a quarter to two, while the lamp was dark.',
};

// Other words a player may use for a thing to inspect.
export const ALIASES = {
  wren: ['wreck', 'boat', 'ship'],
  boots: ['boot', 'hobnails'],
  case: ['travelling case', 'suitcase', 'ledgers', 'ledger', 'tide table', 'shirt', 'bed'],
  stairs: ['stair', 'staircase', 'prints', 'sand', 'steps'],
  drums: ['oil drums', 'oil', 'drum'],
  lamp: ['valve', 'fuel valve', 'light'],
  lens: ['glass'],
  crates: ['crate', 'brandy', 'tarpaulin'],
};

export const PLACES = {
  shore_path: {
    name: 'The shore path',
    description: 'A path of crushed shell along the bay, still wet from the storm. The lighthouse stands up ahead, its lamp lit again. Out on the rocks lies the fishing boat Wren, broken in two.',
    exits: { north: 'keepers_cottage', east: 'cove', up: 'lighthouse_base' },
    features: {
      wren: 'The Wren lies on the rocks, her mast snapped. Her crew got ashore at dawn, soaked but alive. They swear the lighthouse was dark when they struck.',
    },
  },
  keepers_cottage: {
    name: 'The keeper’s cottage',
    description: 'A low stone cottage, warm with peat smoke. A kettle hangs over the fire and a teacup sits on the table by Agnes’s chair.',
    exits: { south: 'shore_path', west: 'guest_room' },
    items: ['teacup'],
    people: ['agnes'],
  },
  guest_room: {
    name: 'The guest room',
    description: 'A narrow room off the cottage, let to visitors. A travelling case lies open on the bed, and a pair of boots stands by the door.',
    exits: { east: 'keepers_cottage' },
    features: {
      boots: 'Heavy boots, still damp, sand caked in the welts. A ring of hobnails is set into each heel.',
      case: 'Ledgers from the harbour office, a tide table with tonight’s low water circled in pencil, and a clean shirt.',
    },
    people: ['marsh'],
  },
  lighthouse_base: {
    name: 'The foot of the lighthouse',
    description: 'A round stone room at the foot of the tower. Oil drums line the wall, and an iron stair spirals up into the dark.',
    exits: { down: 'shore_path', up: 'lamp_room' },
    features: {
      stairs: 'The iron stair is streaked with wet sand.',
      drums: 'Lamp oil, enough for a month. None of the drums is empty.',
    },
    people: ['tomas'],
  },
  lamp_room: {
    name: 'The lamp room',
    description: 'The glass room at the top of the tower. The great lens turns slowly around the lamp. The watch logbook lies on a shelf by the door.',
    exits: { down: 'lighthouse_base' },
    items: ['logbook'],
    features: {
      lamp: 'The lamp burns steadily now. Its brass fuel valve sits at its base.',
      lens: 'The lens is clean and whole.',
    },
  },
  cove: {
    name: 'Smugglers’ cove',
    description: 'A sheltered cove below the cliffs, reached by a gated path. Fresh keel marks score the sand at the waterline.',
    exits: { west: 'shore_path' },
    lockedBy: 'gate_key',
    lockedText: 'The gate to the cove path is locked with a heavy padlock. Tomas keeps the key.',
    items: ['lantern'],
    features: {
      crates: 'A stack of crates under a tarpaulin, stencilled with a French distiller’s mark. Brandy, and no customs seal on any of them.',
    },
  },
};

export const ITEMS = {
  teacup: { name: 'teacup', description: 'Agnes’s teacup, with a brown ring of cold tea in the bottom.' },
  logbook: { name: 'watch logbook', description: 'The lighthouse’s watch logbook, one page for each night.' },
  lantern: { name: 'signal lantern', description: 'A small lantern with a shutter, made for signalling a boat.' },
  gate_key: { name: 'gate key', description: 'An iron key to the padlock on the cove gate.' },
};

// What inspecting a thing reveals, and the clue it gives. `needs` names a clue the player must hold first: without it
// the thing shows only its plain description.
export const DISCOVERIES = {
  lamp: { clue: 'valve_closed', text: 'You kneel by the lamp. The fuel valve has fresh scratches, as if someone forced it shut with pliers and opened it again this morning. The lamp never failed. Someone put it out.' },
  stairs: { clue: 'boot_prints', text: 'You crouch on the stair. The sand is pressed into prints, a man’s boots, with a ring of hobnails at each heel. They climb toward the lamp room.' },
  logbook: { clue: 'logbook_torn', text: 'You leaf to the end. The pages for every night are there except last night’s: it has been torn out, leaving a ragged edge.' },
  teacup: { clue: 'sleeping_draught', text: 'You lift the cup to your nose. Under the tea is a bitter, medicinal smell: laudanum. Agnes did not sleep through the storm by chance.' },
  boots: { clue: 'boot_match', needs: 'boot_prints', text: 'You turn a boot over. The ring of hobnails at the heel is the same pattern you saw pressed into the sand on the lighthouse stairs.' },
  lantern: { clue: 'cove_lantern', text: 'You turn the lantern in your hands. The initials “L.M.” are scratched into its base. Its wick is burned down: it was lit last night.' },
};

// What each person says on a topic. A topic is found by any of its words. A line with `needs` is said only once the
// player holds that clue; a line with `gives` hands the player a clue or an item.
export const PEOPLE = {
  agnes: {
    name: 'Agnes Pell',
    role: 'the head keeper, seventy years old and thirty of them on this rock',
    manner: 'Sharp, proud and shaken. She has never lost a ship before.',
    topics: {
      night: { words: ['night', 'storm', 'sleep', 'slept', 'bed', 'last night', 'happened'], lines: [
        { text: 'I went to bed at ten. I slept like the dead, which I never do in a storm. I didn’t wake until Tomas hammered on my door at dawn.' },
      ] },
      tea: { words: ['tea', 'cup', 'teacup', 'drink', 'laudanum', 'drug'], lines: [
        { text: 'Mr Marsh made me a cup of tea before bed. Kind of him, I thought.' },
        { needs: 'sleeping_draught', text: 'Laudanum? In my tea? Then it was no kindness. He wanted me asleep.' },
      ] },
      tomas: { words: ['tomas', 'assistant', 'reyes'], lines: [
        { text: 'Tomas is a good lad, but his head has been in the village since the summer fair. There is a girl, Clara.' },
      ] },
      clara: { words: ['clara', 'village', 'alibi', 'girl', 'mother'], lines: [
        { text: 'Clara Bryce, the baker’s girl down in the village. She doesn’t come out to the point.' },
        { needs: 'tomas_alibi', gives: { clue: 'alibi_confirmed' }, text: 'Off meeting Clara, was he? Then that’s what her mother meant. She came up the path at first light, cross as a gull: she caught Tomas at her door at a quarter to two, soaked through. So the lad was in the village when the light went out.' },
      ] },
      marsh: { words: ['marsh', 'lionel', 'clerk', 'guest', 'visitor'], lines: [
        { text: 'Lionel Marsh, a clerk from the harbour office. He came two days ago to count our stores. He asks a good deal about the tides for a man who counts oil drums.' },
      ] },
      lamp: { words: ['lamp', 'light', 'dark', 'lens', 'valve', 'out'], lines: [
        { text: 'Tomas had the watch. That lamp has not gone out once in thirty years under me.' },
        { needs: 'valve_closed', text: 'Shut by hand? No keeper would do that. Not Tomas, not ever. That is murder on the water.' },
      ] },
      cove: { words: ['cove', 'gate', 'key', 'smuggle', 'brandy', 'crates'], lines: [
        { text: 'The cove path is kept locked. Smugglers used it in my father’s day. Tomas has the key.' },
      ] },
      wren: { words: ['wren', 'boat', 'ship', 'wreck', 'crew'], lines: [
        { text: 'The Wren’s crew are alive, thank God. Their skipper says the light was dark when they struck, a little before two.' },
      ] },
    },
  },
  tomas: {
    name: 'Tomas Reyes',
    role: 'the assistant keeper, twenty-two, who had the watch last night',
    manner: 'Pale and jumpy. He will not meet your eye.',
    topics: {
      night: { words: ['night', 'watch', 'storm', 'where', 'alibi', 'gallery', 'happened', 'clara', 'village'], lines: [
        { text: 'I was up on the gallery all night, I swear it. I don’t know how the lamp went out.' },
        { needs: 'logbook_torn', gives: { clue: 'tomas_alibi' }, text: 'You found the logbook. All right. I left at half past one to meet Clara in the village, and I was back by ten past two. The lamp was dark when I got back. I lit it and tore out the page, because I’d have lost my post. I never touched the valve. Clara’s mother caught me at her door. Agnes will have heard by now.' },
      ] },
      lamp: { words: ['lamp', 'light', 'dark', 'valve', 'lens', 'out'], lines: [
        { text: 'When I checked it, it was dark, and I lit it again. That’s all.' },
      ] },
      logbook: { words: ['logbook', 'log', 'page', 'torn', 'book'], lines: [
        { text: 'The logbook is in the lamp room where it always is.' },
        { needs: 'logbook_torn', text: 'Yes, I tore it out. I’ll tell you why if you ask me about last night.' },
      ] },
      cove: { words: ['cove', 'gate', 'key', 'padlock', 'prints', 'boots'], lines: [
        { text: 'Nobody goes to the cove at night. There is no reason to.' },
        { needs: 'boot_prints', gives: { item: 'gate_key' }, text: 'Sandy prints on my stair? That sand is from the cove, there’s none like it on the shore path. Here, take the gate key, and see for yourself.' },
      ] },
      marsh: { words: ['marsh', 'lionel', 'clerk', 'guest', 'visitor'], lines: [
        { text: 'Mr Marsh? He came out to the tower at midnight to ask me about the tide. Odd hour for it.' },
      ] },
      agnes: { words: ['agnes', 'keeper', 'pell'], lines: [
        { text: 'Agnes slept through the whole storm. She never does that.' },
      ] },
    },
  },
  marsh: {
    name: 'Lionel Marsh',
    role: 'a clerk from the harbour office, staying in the guest room',
    manner: 'Smooth, polite and quick to be offended. He keeps glancing at his boots.',
    topics: {
      night: { words: ['night', 'storm', 'sleep', 'slept', 'where', 'alibi', 'happened'], lines: [
        { text: 'I slept soundly, thank you. The sea air.' },
      ] },
      tea: { words: ['tea', 'cup', 'teacup', 'laudanum', 'drug', 'agnes'], lines: [
        { text: 'I made the old woman a cup of tea. Is that a crime now?' },
        { needs: 'sleeping_draught', text: 'Laudanum? I keep a little for my nerves. It must have got into the cup by accident.' },
      ] },
      boots: { words: ['boots', 'boot', 'prints', 'hobnails', 'stairs', 'sand'], lines: [
        { text: 'My boots are my own business.' },
        { needs: 'boot_match', text: 'Plenty of men wear hobnails. I went up to look at the storm, that’s all.' },
      ] },
      cove: { words: ['cove', 'brandy', 'crates', 'lantern', 'smuggle', 'smuggling', 'boat'], lines: [
        { text: 'I’ve no idea what goes on at the cove.' },
        { needs: 'cove_lantern', text: 'Those crates aren’t mine. Anyone could scratch two letters on a lantern.' },
      ] },
      lamp: { words: ['lamp', 'light', 'dark', 'valve', 'out'], lines: [
        { text: 'A ghastly business. A faulty wick, I expect. These old towers.' },
      ] },
      tides: { words: ['tide', 'tides', 'tide table', 'low water', 'case', 'ledgers'], lines: [
        { text: 'I study the tides for the harbour office. That is my work.' },
      ] },
    },
  },
};
