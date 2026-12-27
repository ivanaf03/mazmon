import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

export function createLookoutStop(scene, context) {
  const { flow, squad, visit, pokedex, effects, audio, text, openMap } = context;
  const labels = text.run.lookout;
  const color = FILLS.minimap.markers.lookout;
  const host = createHost(scene, context, { color });
  showWords();

  function describeBosses() {
    const bosses = flow.special
      .bossTypes()
      .map((types) => types.map((type) => pokedex.typeChart[type].name).join(labels.typeSeparator));
    const template = bosses.length > 1 ? labels.pair : labels.single;
    return fillTemplate(template, { types: bosses.join(labels.bossSeparator) });
  }

  function showWords() {
    const words = flow.special.isFloorSeen()
      ? describeBosses()
      : fillTemplate(labels.prompt, { name: visit.host.name });
    host.setPrompt(words);
  }

  return {
    update: (actor) => host.update(actor),
    interact() {
      if (flow.special.isFloorSeen() || !host.isNear(squad.fighter.actor)) return;
      flow.special.seeFloor();
      showWords();
      effects.reward(host.position, color);
      audio.play(SOUND_EVENTS.revived);
      showNotice(scene, describeBosses());
      openMap();
    },
  };
}
