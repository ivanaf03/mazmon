import Phaser from 'phaser';
import { isStunned, speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { createTeam } from '../../core/run/team.js';
import { createInput, listenNavigation, listenSlotKeys } from '../../platform/input.js';
import { loadPokemonSprites, releaseUnusedSprites } from '../assets/pokemonSprites.js';
import { createActorLooks } from '../actors/actorLooks.js';
import { createAttackSystem } from '../attacks/attackSystem.js';
import { connectSoundCues } from '../audio/soundCues.js';
import { MUSIC_TRACKS, SOUND_EVENTS } from '../audio/soundEvents.js';
import { createBossEncounter } from '../boss/bossEncounter.js';
import { createAttackController } from '../combat/attackController.js';
import { createCombatRules, createTypeColors } from '../combat/combatRules.js';
import { createCombatSystem } from '../combat/combatSystem.js';
import { createFighters } from '../combat/fighters.js';
import { spawnRoomFighters } from '../combat/roomSpawns.js';
import { createDamageNumbers } from '../effects/damageNumbers.js';
import { createEffectKit } from '../effects/effectKit.js';
import { createHitFeedback } from '../effects/hitFeedback.js';
import { createStatusTextures } from '../effects/statusIcons.js';
import { createDoors } from '../rooms/doors.js';
import { createNavigator, feetOf } from '../rooms/navigator.js';
import { createRoom, loadRoom } from '../rooms/roomLoader.js';
import { createTerrain } from '../rooms/terrain.js';
import { fadeInThenUnlock, lockAndFadeOut } from '../rooms/transition.js';
import { createBadgeWatch } from '../run/badgeWatch.js';
import { createFirstRunHints } from '../run/firstRunHints.js';
import { openPause, pauseOnBlur } from '../run/pauseControl.js';
import { createRecruiting } from '../run/recruiting.js';
import {
  floorPokemon,
  floorTracks,
  roomNameOf,
  roomTrack,
  runVisit,
  testVisit,
} from '../run/roomVisit.js';
import { RUN_CLOCK_KEY, createRunClock } from '../run/runClock.js';
import { RUN_OUTCOMES, closeRun, createRunFlow } from '../run/runFlow.js';
import { createSquad, newMember } from '../run/squad.js';
import { addBackControl } from '../ui/backControl.js';
import { createDpsReadout } from '../ui/dpsReadout.js';
import { floorBadgeArea } from '../ui/floorBadge.js';
import { fillTemplate } from '../ui/format.js';
import { HINT_IDS } from '../ui/hints.js';
import { showLoadingScreen } from '../ui/loadingScreen.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { SCREEN } from '../ui/viewport.js';

const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
const EDGE_MARGIN = 4;
const DPS_POSITION = { x: SCREEN.width - EDGE_MARGIN, y: 0 };
const HELP_POSITION = { x: SCREEN.width - EDGE_MARGIN, y: SCREEN.height, origin: [1, 1] };
const COMBAT_CHANNEL = 'combat';
const ROOM_CHANNEL = 'room';
const SPAWN_CHANNEL = 'spawns';
const BOSS_CHANNEL = 'boss';
const EFFECTS_CHANNEL = 'effects';
const GAME_OVER_SCENE = 'GameOver';
const NORMAL_SPEED = 1;
const ENEMY_TEAM = 'enemy';

export class Dungeon extends Phaser.Scene {
  constructor() {
    super('Dungeon');
    this.fullScreen = true;
  }

  init(data) {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.roomLayout = this.registry.get('roomLayout');
    this.text = this.registry.get('text');
    this.planner = this.registry.get('floorPlanner');
    this.saves = this.registry.get('saves');
    this.audio = this.registry.get('audio');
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
    this.random = this.session
      ? createRandom(this.session.run.seed, this.session.run.rolls)
      : createRandom(seedFromTime(Date.now()));
    this.clock = createRunClock(this.session?.run.elapsedMs ?? 0);
    this.hints = null;
    this.badgeWatch = null;
    this.awakeAt = null;
    this.visit = this.session
      ? runVisit(context, this.session)
      : testVisit(context, this.testRoom, this.random.channel(ROOM_CHANNEL));
  }

  sessionFrom(data) {
    if (data?.run) return data;
    const seed = data.seed ?? this.registry.get('seedOverride') ?? seedFromTime(Date.now());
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
      showLoadingScreen(this, {
        title: fillTemplate(this.text.run.loading, { floor: session.run.floor }),
        caption: this.text.loading.caption,
        tips: this.text.loading.tips,
      });
    loadPokemonSprites(this, pokemonList, {
      typeChart: this.pokedex.typeChart,
      fallbackSize: this.balance.actor.fallbackSpriteSize,
    });
    this.queueMusic();
    loadRoom(this, this.visit);
  }

  queueMusic() {
    const { session, audio } = this;
    if (session?.newFloor) {
      const tracks = floorTracks(this.pokedex, session.plan, MUSIC_TRACKS.boss);
      audio.releaseMusicExcept(tracks);
      tracks.forEach((track) => audio.queueMusic(this.load, track));
    }
    audio.queueMusic(this.load, roomTrack(this.visit, MUSIC_TRACKS.boss));
  }

  create() {
    this.room = createRoom(this, {
      ...this.visit,
      layout: this.roomLayout,
      art: this.balance.roomArt,
    });
    if (this.session) this.flow = this.createFlow();
    this.terrain = createTerrain(this.room, this.flow?.onBreak);
    this.navigator = createNavigator(this.room, this.terrain, this.balance.navigation);
    this.controls = createInput(this.input);
    this.effects = createEffectKit(this, {
      config: this.balance.effects,
      roll: this.random.channel(EFFECTS_CHANNEL),
    });
    this.looks = createActorLooks(this, {
      outlineColor: this.room.tones.outlineColor,
      dustColor: this.room.tones.dustColor,
      motion: this.balance.motion,
      effects: this.effects,
    });
    this.createCombat();
    this.spawnFighters();
    this.startBossEncounter();
    this.createDoors();
    this.createInterface();
    this.flow?.enter(this.squad);
    this.listenTeamKeys();
    this.registry.set(RUN_CLOCK_KEY, this.clock);
    this.audio.playMusic(roomTrack(this.visit, MUSIC_TRACKS.boss));
    if (this.flow) this.startRunExtras();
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
      saves: this.saves,
      audio: this.audio,
      progress: () => ({
        team: this.squad.team(),
        rolls: this.random.states(),
        elapsedMs: this.clock.now(),
      }),
      roomName: roomNameOf(this.visit.planned, {
        typeChart: this.pokedex.typeChart,
        text: this.text.run,
      }),
    });
  }

  startRunExtras() {
    pauseOnBlur(this);
    this.hints = createFirstRunHints(this, { text: this.text.hints, saves: this.saves });
    this.badgeWatch = createBadgeWatch(this, {
      area: floorBadgeArea(this.roomLayout, this.session.plan.grid),
      fighters: this.fighters,
    });
  }

  update(time, rawDelta) {
    this.clock.advance(rawDelta);
    if (this.locked || this.intro) return;
    const now = this.clock.now();
    this.awakeAt ??= now + this.balance.enemy.wakeMs;
    const delta = rawDelta * this.speedScale;
    this.navigator.update(delta, feetOf(this.player.actor));
    this.attacks.update(delta);
    this.combat.update(delta);
    this.bossEncounter?.update(delta);
    for (const fighter of this.fighters.living()) {
      if (fighter.alive) this.driveFighter(fighter, { now, delta });
    }
    this.dpsReadout?.update(time);
    this.recruiting?.update(this.player.actor);
    this.badgeWatch?.update();
    this.hints?.observe(this.controls.read(this.cameras.main), this.squad.memberCount());
    if (this.player.alive) this.flow?.update(this.squad);
  }

  createCombat() {
    const { balance, pokedex } = this;
    const { hurtRadius } = balance.actor;
    const colorOf = createTypeColors(pokedex.typeChart);
    this.fighters = createFighters();
    this.attacks = createAttackSystem(this, {
      visuals: balance.attackVisuals,
      effects: this.effects,
      effectRules: balance.effects,
      hurtRadius,
      terrain: this.terrain,
      colorOf,
      foesOf: (fighter) => this.fighters.foesOf(fighter),
      strike: (...hit) => this.combat.strike(...hit),
      hurt: (...hurt) => this.combat.hurt(...hurt),
    });
    const { flashes } = this.attacks;
    const now = () => this.clock.now();
    this.combat = createCombatSystem({
      fighters: this.fighters,
      rules: createCombatRules(balance, pokedex.typeChart),
      roll: this.random.channel(COMBAT_CHANNEL),
      now,
      feedback: createHitFeedback(this, { config: balance.feedback, flashes, hurtRadius, now }),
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
    this.combat.events.on(COMBAT_EVENTS.hurt, ({ target, amount }) =>
      this.flow?.countDamage(target.team, amount),
    );
    connectSoundCues(this.combat.events, this.audio);
    createStatusTextures(this, balance.feedback.statusColors);
  }

  spawnFighters() {
    const { balance, pokedex, fighters } = this;
    const { player } = spawnRoomFighters(this, {
      balance,
      pokedex,
      fighters,
      looks: this.looks,
      visit: this.visit,
      entrySide: this.session?.entrySide ?? null,
      room: this.room,
      layout: this.roomLayout,
      controls: this.controls,
      camera: this.cameras.main,
      navigator: this.navigator,
      immortal: this.testRoom?.immortal ?? false,
      roll: this.random.channel(SPAWN_CHANNEL),
      onContact: (enemy, target) => {
        if (this.isAwake()) this.combat.touch(enemy, target, balance.enemy.contactPower);
      },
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
      looks: this.looks,
      combat: this.combat,
      attacks: this.attacks,
      squad: this.squad,
      room: this.room,
      layout: this.roomLayout,
      terrain: this.terrain,
      roll: this.random.channel(BOSS_CHANNEL),
      now: () => this.clock.now(),
      audio: this.audio,
    });
    this.intro = true;
    this.bossEncounter.start(() => {
      this.intro = false;
    });
  }

  createDoors() {
    const doors = createDoors(this.room, { layout: this.roomLayout, sides: this.visit.sides });
    const hasFoes = this.fighters.team('enemy').length > 0;
    doors.lock(hasFoes);
    if (this.flow && this.flow.pendingAlly() !== null) this.recruiting = this.createRecruiting();
    this.combat.events.on(COMBAT_EVENTS.roomCleared, () => {
      if (hasFoes) this.audio.play(SOUND_EVENTS.door);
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
      saves: this.saves,
      audio: this.audio,
    });
  }

  switchLeader(index) {
    if (!this.squad.switchTo(index, this.clock.now())) return;
    this.audio.play(SOUND_EVENTS.switch);
    this.hints?.done(HINT_IDS.switch);
  }

  listenTeamKeys() {
    const whenFree =
      (action) =>
      (...args) => {
        if (!this.locked && !this.intro && this.player.alive) action(...args);
      };
    const stopSlots = listenSlotKeys(
      this.input.keyboard,
      whenFree((index) => this.switchLeader(index)),
    );
    const stopInteract = listenNavigation(this.input.keyboard, {
      interact: whenFree(() => this.recruiting?.open()),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopSlots();
      stopInteract();
    });
  }

  isAwake() {
    return this.awakeAt !== null && this.clock.now() >= this.awakeAt;
  }

  speedOf(fighter) {
    const { speed, statuses } = fighter.combatant;
    if (fighter.warning || isStunned(statuses)) return 0;
    return speed * speedMultiplierOf(statuses);
  }

  driveFighter(fighter, { now, delta }) {
    const intent = fighter.actor.act(now, this.speedOf(fighter), delta);
    if (fighter.aimsLive) fighter.aim = intent.aim;
    const resting = fighter.team === ENEMY_TEAM && !this.isAwake();
    intent.attacks.forEach((wanted, slotIndex) => {
      if (wanted && !resting) this.controller.request(fighter, slotIndex, intent.aim, now);
    });
    this.controller.update(fighter, now);
    if (!fighter.alive) return;
    fighter.icons.update(fighter.actor, fighter.combatant.statuses);
    fighter.healthBar.update(fighter.actor, fighter.combatant.health);
  }

  onDefeat(fighter) {
    const isLeader = fighter === this.player;
    if (isLeader && this.squad.sendNextIn(this.clock.now())) return;
    fighter.actor.defeat();
    fighter.icons.hide();
    fighter.healthBar.hide();
    if (isLeader) {
      this.onPlayerDefeat();
      return;
    }
    this.flow?.countDefeat();
    if (fighter.isBoss) {
      this.flow?.countBoss();
      this.onBossDefeat();
      return;
    }
    if (this.fighters.team('enemy').length === 0) this.emitCleared();
  }

  emitCleared() {
    this.combat.events.emit(COMBAT_EVENTS.roomCleared, {});
  }

  onBossDefeat() {
    this.audio.playMusic(this.visit.environment.music);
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
    if (this.testRoom) {
      const onBack = () => goTo(this, 'TestSetup');
      addBackControl(this, { ...BACK_POSITION, label: this.text.back, onBack });
      this.createTestInterface();
      return;
    }
    const onPause = () => openPause(this);
    addBackControl(this, { ...BACK_POSITION, label: this.text.pause.button, onBack: onPause });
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
