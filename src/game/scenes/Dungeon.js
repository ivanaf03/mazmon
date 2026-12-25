import Phaser from 'phaser';
import { isStunned, speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { createTeam } from '../../core/run/team.js';
import { createInput, listenNavigation, listenSlotKeys } from '../../platform/input.js';
import { loadPokemonSprites, releaseUnusedSprites } from '../assets/pokemonSprites.js';
import { createAttackSystem } from '../attacks/attackSystem.js';
import { createBossEncounter } from '../boss/bossEncounter.js';
import { createAttackController } from '../combat/attackController.js';
import { createCombatRules, createTypeColors } from '../combat/combatRules.js';
import { createCombatSystem } from '../combat/combatSystem.js';
import { createFighters } from '../combat/fighters.js';
import { spawnRoomFighters } from '../combat/roomSpawns.js';
import { createDamageNumbers } from '../effects/damageNumbers.js';
import { createHitFeedback } from '../effects/hitFeedback.js';
import { createStatusTextures } from '../effects/statusIcons.js';
import { createDoors } from '../rooms/doors.js';
import { createNavigator, feetOf } from '../rooms/navigator.js';
import { createRoom, loadRoom } from '../rooms/roomLoader.js';
import { createTerrain } from '../rooms/terrain.js';
import { fadeInThenUnlock, lockAndFadeOut } from '../rooms/transition.js';
import { createRecruiting } from '../run/recruiting.js';
import { floorPokemon, roomNameOf, runVisit, testVisit } from '../run/roomVisit.js';
import { RUN_OUTCOMES, closeRun, createRunFlow } from '../run/runFlow.js';
import { createSquad, newMember } from '../run/squad.js';
import { addBackControl } from '../ui/backControl.js';
import { createDpsReadout } from '../ui/dpsReadout.js';
import { fillTemplate } from '../ui/format.js';
import { showLoadingBar } from '../ui/loadingBar.js';
import { TEXT_STYLES } from '../ui/style.js';

const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
const DPS_POSITION = { x: 476, y: 0 };
const HELP_POSITION = { x: 476, y: 270, origin: [1, 1] };
const COMBAT_CHANNEL = 'combat';
const ROOM_CHANNEL = 'room';
const SPAWN_CHANNEL = 'spawns';
const BOSS_CHANNEL = 'boss';
const GAME_OVER_SCENE = 'GameOver';
const NORMAL_SPEED = 1;

export class Dungeon extends Phaser.Scene {
  constructor() {
    super('Dungeon');
  }

  init(data) {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.roomLayout = this.registry.get('roomLayout');
    this.text = this.registry.get('text');
    this.planner = this.registry.get('floorPlanner');
    this.random = createRandom(seedFromTime(Date.now()));
    this.testRoom = data?.testRoom ?? null;
    this.dpsReadout = null;
    this.flow = null;
    this.recruiting = null;
    this.bossEncounter = null;
    this.intro = false;
    this.speedScale = NORMAL_SPEED;
    this.locked = true;
    const context = { pokedex: this.pokedex, layout: this.roomLayout, balance: this.balance };
    this.session = this.testRoom ? null : this.sessionFrom(data);
    this.visit = this.session
      ? runVisit(context, this.session)
      : testVisit(context, this.testRoom, this.random.channel(ROOM_CHANNEL));
  }

  sessionFrom(data) {
    if (data?.run) return data;
    const seed = this.registry.get('seedOverride') ?? seedFromTime(Date.now());
    const starter = this.pokedex.getPokemon(data.starterId);
    return this.planner.startRun(seed, createTeam(newMember(starter, this.balance.formulas)));
  }

  preload() {
    const { session, visit } = this;
    const testList = [
      visit.player,
      ...new Set(visit.enemies),
      ...(visit.boss ? [visit.boss.pokemon] : []),
    ];
    const pokemonList = session ? floorPokemon(this.pokedex, session) : testList;
    if (!session || session.newFloor) releaseUnusedSprites(this, pokemonList);
    if (session?.newFloor)
      showLoadingBar(this, fillTemplate(this.text.run.loading, { floor: session.run.floor }));
    loadPokemonSprites(this, pokemonList, {
      typeChart: this.pokedex.typeChart,
      fallbackSize: this.balance.actor.fallbackSpriteSize,
    });
    loadRoom(this, this.visit);
  }

  create() {
    this.room = createRoom(this, { ...this.visit, layout: this.roomLayout });
    if (this.session) this.flow = this.createFlow();
    this.terrain = createTerrain(this.room, this.flow?.onBreak);
    this.navigator = createNavigator(this.room, this.terrain, this.balance.navigation);
    this.controls = createInput(this.input);
    this.createCombat();
    this.spawnFighters();
    this.startBossEncounter();
    this.createDoors();
    this.createInterface();
    this.flow?.enter(this.squad);
    this.listenTeamKeys();
    fadeInThenUnlock(this, this.balance.dungeon.transitionFadeMs);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bossEncounter?.end();
      this.combat.destroy();
    });
  }

  get player() {
    return this.squad.fighter;
  }

  createFlow() {
    return createRunFlow(this, {
      session: this.session,
      visit: this.visit,
      room: this.room,
      planner: this.planner,
      layout: this.roomLayout,
      balance: this.balance,
      text: this.text,
      roomName: roomNameOf(this.visit.planned, {
        typeChart: this.pokedex.typeChart,
        text: this.text.run,
      }),
    });
  }

  update(time, rawDelta) {
    if (this.locked || this.intro) return;
    const delta = rawDelta * this.speedScale;
    this.navigator.update(delta, feetOf(this.player.actor));
    this.attacks.update(delta);
    this.combat.update(delta);
    this.bossEncounter?.update(delta);
    for (const fighter of this.fighters.living()) {
      if (fighter.alive) this.driveFighter(fighter, time);
    }
    this.dpsReadout?.update(time);
    this.recruiting?.update(this.player.actor);
    if (this.player.alive) this.flow?.update(this.squad);
  }

  createCombat() {
    const { balance, pokedex } = this;
    const { hurtRadius } = balance.actor;
    const colorOf = createTypeColors(pokedex.typeChart);
    this.fighters = createFighters();
    this.attacks = createAttackSystem(this, {
      visuals: balance.attackVisuals,
      hurtRadius,
      terrain: this.terrain,
      colorOf,
      foesOf: (fighter) => this.fighters.foesOf(fighter),
      strike: (...hit) => this.combat.strike(...hit),
      hurt: (...hurt) => this.combat.hurt(...hurt),
    });
    const { flashes } = this.attacks;
    this.combat = createCombatSystem(this, {
      fighters: this.fighters,
      rules: createCombatRules(balance, pokedex.typeChart),
      roll: this.random.channel(COMBAT_CHANNEL),
      feedback: createHitFeedback(this, { config: balance.feedback, flashes, hurtRadius }),
      colorOf,
      flashes,
      visuals: balance.attackVisuals,
      onDefeat: (fighter) => this.onDefeat(fighter),
    });
    this.controller = createAttackController({
      attacks: this.attacks,
      events: this.combat.events,
      warningMs: balance.enemy.warningMs,
    });
    const damageNumbers = createDamageNumbers(this, balance.feedback.damageNumbers);
    this.combat.events.on(COMBAT_EVENTS.hurt, damageNumbers.show);
    createStatusTextures(this, balance.feedback.statusColors);
  }

  spawnFighters() {
    const { balance, pokedex, fighters } = this;
    const { player } = spawnRoomFighters(this, {
      balance,
      pokedex,
      fighters,
      visit: this.visit,
      entrySide: this.session?.entrySide ?? null,
      room: this.room,
      layout: this.roomLayout,
      controls: this.controls,
      camera: this.cameras.main,
      navigator: this.navigator,
      immortal: this.testRoom?.immortal ?? false,
      roll: this.random.channel(SPAWN_CHANNEL),
      onContact: (enemy, target) => this.combat.touch(enemy, target, balance.enemy.contactPower),
    });
    const team = this.flow?.team ?? createTeam(newMember(this.visit.player, balance.formulas));
    this.squad = createSquad(team, {
      pokedex,
      balance,
      fighters,
      immortal: this.testRoom?.immortalPlayer ?? false,
    });
    this.squad.take(player);
  }

  startBossEncounter() {
    if (!this.visit.boss) return;
    this.bossEncounter = createBossEncounter(this, {
      visit: this.visit,
      balance: this.balance,
      pokedex: this.pokedex,
      text: this.text,
      fighters: this.fighters,
      combat: this.combat,
      attacks: this.attacks,
      squad: this.squad,
      room: this.room,
      layout: this.roomLayout,
      terrain: this.terrain,
      roll: this.random.channel(BOSS_CHANNEL),
    });
    this.intro = true;
    this.bossEncounter.start(() => {
      this.intro = false;
    });
  }

  createDoors() {
    const doors = createDoors(this.room, { layout: this.roomLayout, sides: this.visit.sides });
    doors.lock(this.fighters.team('enemy').length > 0);
    if (this.flow && this.flow.pendingAlly() !== null) this.recruiting = this.createRecruiting();
    this.combat.events.on(COMBAT_EVENTS.roomCleared, () => {
      doors.lock(false);
      this.flow?.onCleared();
      this.recruiting?.onCleared();
    });
  }

  createRecruiting() {
    return createRecruiting(this, {
      flow: this.flow,
      squad: this.squad,
      pokedex: this.pokedex,
      balance: this.balance,
      text: this.text,
      room: this.room,
    });
  }

  listenTeamKeys() {
    const whenFree =
      (action) =>
      (...args) => {
        if (!this.locked && !this.intro && this.player.alive) action(...args);
      };
    const stopSlots = listenSlotKeys(
      this.input.keyboard,
      whenFree((index) => this.squad.switchTo(index, this.time.now)),
    );
    const stopInteract = listenNavigation(this.input.keyboard, {
      interact: whenFree(() => this.recruiting?.open()),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopSlots();
      stopInteract();
    });
  }

  speedOf(fighter) {
    const { speed, statuses } = fighter.combatant;
    if (fighter.warning || isStunned(statuses)) return 0;
    return speed * speedMultiplierOf(statuses);
  }

  driveFighter(fighter, now) {
    const intent = fighter.actor.act(now, this.speedOf(fighter));
    if (fighter.aimsLive) fighter.aim = intent.aim;
    intent.attacks.forEach((wanted, slotIndex) => {
      if (wanted) this.controller.request(fighter, slotIndex, intent.aim, now);
    });
    this.controller.update(fighter, now);
    if (!fighter.alive) return;
    fighter.icons.update(fighter.actor, fighter.combatant.statuses);
    fighter.healthBar.update(fighter.actor, fighter.combatant.health);
  }

  onDefeat(fighter) {
    const isLeader = fighter === this.player;
    if (isLeader && this.squad.sendNextIn(this.time.now)) return;
    fighter.actor.defeat();
    fighter.icons.hide();
    fighter.healthBar.hide();
    if (isLeader) {
      this.onPlayerDefeat();
      return;
    }
    if (fighter.isBoss) {
      this.onBossDefeat();
      return;
    }
    if (this.fighters.team('enemy').length === 0) this.emitCleared();
  }

  emitCleared() {
    this.combat.events.emit(COMBAT_EVENTS.roomCleared, {});
  }

  onBossDefeat() {
    this.bossEncounter.defeat(() => {
      if (this.fighters.team('enemy').length === 0) this.emitCleared();
    });
  }

  onPlayerDefeat() {
    this.bossEncounter?.end();
    if (this.flow) {
      this.flow.onDefeat();
      return;
    }
    lockAndFadeOut(this, this.balance.dungeon.transitionFadeMs, () =>
      closeRun(this, GAME_OVER_SCENE, { outcome: RUN_OUTCOMES.defeat }),
    );
  }

  createInterface() {
    const onBack = this.testRoom
      ? () => this.scene.start('TestSetup')
      : () => closeRun(this, 'Menu');
    addBackControl(this, { ...BACK_POSITION, label: this.text.back, onBack });
    if (this.testRoom) this.createTestInterface();
  }

  createTestInterface() {
    const text = this.text.testRoom;
    this.dpsReadout = createDpsReadout(this, {
      events: this.combat.events,
      position: DPS_POSITION,
      template: text.dps,
      windowMs: this.balance.testRoom.dpsWindowMs,
    });
    this.add
      .text(HELP_POSITION.x, HELP_POSITION.y, text.roomHelp, TEXT_STYLES.muted)
      .setOrigin(...HELP_POSITION.origin);
    const stopListening = listenNavigation(this.input.keyboard, {
      restart: () => this.scene.restart(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
  }
}
