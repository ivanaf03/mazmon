import Phaser from 'phaser';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { isEmpty } from '../../core/run/bag.js';
import { HELD_SLOTS, createHeldLookup, holdItem } from '../../core/run/heldItems.js';
import { createTeam } from '../../core/run/team.js';
import { createInput, listenGameKeys, slotHandlers } from '../../platform/input.js';
import { isTouching, watchTouching } from '../../platform/touchMode.js';
import { createActorLooks } from '../actors/actorLooks.js';
import { MUSIC_TRACKS, SOUND_EVENTS } from '../audio/soundEvents.js';
import { createBossEncounter } from '../boss/bossEncounter.js';
import { createTelegraphs } from '../boss/telegraphs.js';
import { createDungeonCombat } from '../combat/dungeonCombat.js';
import { createFighterDriver } from '../combat/fighterDriver.js';
import { createGuardianEncounter } from '../combat/guardianEncounter.js';
import { spawnRoomFighters } from '../combat/roomSpawns.js';
import { createSenses } from '../combat/senses.js';
import { createWaveDirector } from '../combat/waveDirector.js';
import { playBlast } from '../effects/blast.js';
import { createEffectKit } from '../effects/effectKit.js';
import { createTypeMotifs } from '../effects/typeMotifs.js';
import { createRestStop } from '../rest/restStop.js';
import { createAmbience } from '../rooms/ambience.js';
import { createCoverFade } from '../rooms/coverFade.js';
import { watchDoors } from '../rooms/doorWatch.js';
import { createLivingTerrain } from '../rooms/livingTerrain.js';
import { createNavigator, feetOf } from '../rooms/navigator.js';
import { createRoom } from '../rooms/roomLoader.js';
import { createTerrain } from '../rooms/terrain.js';
import { fadeInThenUnlock, lockAndFadeOut } from '../rooms/transition.js';
import { rewardAmuletCoin } from '../run/amuletCoin.js';
import { createBagAccess, openBag } from '../run/bagControl.js';
import { rewardCleanClear } from '../run/cleanClear.js';
import { grantCoins } from '../run/coinDrop.js';
import { createExperienceFlow } from '../run/experienceFlow.js';
import { createFirstRunHints } from '../run/firstRunHints.js';
import { rewardHeldClear } from '../run/heldClear.js';
import { openPause, pauseOnBlur, pauseOnPortrait } from '../run/pauseControl.js';
import { HUD_EVENTS, HUD_KEYS, HUD_SCENE, showHudPanel, toggleHudPanel } from '../run/hudReport.js';
import { createMinimapWatch } from '../run/minimapWatch.js';
import { createRecruiting } from '../run/recruiting.js';
import { DROP_KINDS, createRewardDrop } from '../run/rewardDrop.js';
import { loadRoomAssets } from '../run/roomAssets.js';
import { isPeaceful, roomNameOf, roomTrack, runVisit, testVisit } from '../run/roomVisit.js';
import { RUN_CLOCK_KEY, createRunClock } from '../run/runClock.js';
import { RUN_OUTCOMES, closeRun, createRunFlow } from '../run/runFlow.js';
import { createSquad, newMember } from '../run/squad.js';
import { createWaveWatch } from '../run/waveWatch.js';
import { watchCrack } from '../special/crackWatch.js';
import { createLegendGreeting } from '../special/legendGreeting.js';
import { createSpecialRoom } from '../special/specialRoom.js';
import { addBackControl } from '../ui/backControl.js';
import { HINT_IDS } from '../ui/hints.js';
import { usesLargerText } from '../ui/largerText.js';
import { minimapArea } from '../ui/minimap.js';
import { goTo } from '../ui/sceneTransition.js';
import { createTestRoomInterface } from '../ui/testRoomInterface.js';
import { DEPTHS } from '../ui/theme.js';
import { createTouchControls } from '../ui/touch/touchControls.js';

const BACK_POSITION = { x: 1, y: 0, origin: [0, 0], depth: DEPTHS.interface };
const LARGER_BACK_POSITION = { ...BACK_POSITION, y: -3 };
const COMBAT_CHANNEL = 'combat';
const ROOM_CHANNEL = 'room';
const SPAWN_CHANNEL = 'spawns';
const BOSS_CHANNEL = 'boss';
const EFFECTS_CHANNEL = 'effects';
const TERRAIN_CHANNEL = 'terrain';
const TACTICS_CHANNEL = 'tactics';
const BANTER_CHANNEL = 'banter';
const GAME_OVER_SCENE = 'GameOver';
const NORMAL_SPEED = 1;
const ENEMY_TEAM = 'enemy';
const STARTING_LEVEL = 1;
const TAB_KEY = 'TAB';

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
    this.restStop = null;
    this.bosses = null;
    this.guardian = null;
    this.livingTerrain = null;
    this.hints = null;
    this.experience = null;
    this.itemDrops = [];
    this.doors = null;
    this.special = null;
    this.bagAccess = null;
    this.minimapWatch = null;
    this.waveWatch = null;
    this.intro = false;
    this.speedScale = NORMAL_SPEED;
    this.locked = true;
    this.session = this.testRoom ? null : this.sessionFrom(data);
    this.random = this.session
      ? createRandom(this.session.run.seed, this.session.run.rolls)
      : createRandom(seedFromTime(Date.now()));
    this.clock = createRunClock(this.session?.run.elapsedMs ?? 0);
    const context = { pokedex: this.pokedex, layout: this.roomLayout, balance: this.balance };
    this.visit = this.session
      ? runVisit(context, this.session)
      : testVisit(context, this.testRoom, this.random.channel(ROOM_CHANNEL));
  }

  sessionFrom(data) {
    if (data?.run) return data;
    const seed = data.seed ?? this.registry.get('seedOverride') ?? seedFromTime(Date.now());
    const starter = this.pokedex.getPokemon(data.starterId);
    return this.planner.startRun(
      seed,
      createTeam(newMember(starter, STARTING_LEVEL, this.balance.formulas)),
    );
  }

  preload() {
    loadRoomAssets(this, {
      session: this.session,
      visit: this.visit,
      pokedex: this.pokedex,
      balance: this.balance,
      text: this.text,
      audio: this.audio,
    });
  }

  create() {
    this.room = createRoom(this, {
      ...this.visit,
      layout: this.roomLayout,
      art: this.balance.roomArt,
    });
    if (this.session) this.flow = this.createFlow();
    this.coverFade = createCoverFade(this.room.covers, this.balance.roomArt.coverFade);
    this.terrain = createTerrain(this.room, this.flow?.onBreak);
    this.navigator = createNavigator(this.room, this.terrain, this.balance.navigation);
    this.controls = createInput(this.input, {
      ...this.registry.get('heldKeys'),
      isPointerTaken: () => this.registry.get(HUD_KEYS.pointerTaken) === true,
      sticks: this.registry.get('touchSticks'),
    });
    this.createLooks();
    this.createCombat();
    this.spawnFighters();
    this.startBosses();
    this.startGuardian();
    this.startLivingTerrain();
    this.createDoors();
    this.createInterface();
    this.flow?.enter(this.squad);
    this.listenTeamKeys();
    this.createTouch();
    this.registry.set(RUN_CLOCK_KEY, this.clock);
    this.audio.playMusic(roomTrack(this.visit, MUSIC_TRACKS.boss));
    if (this.session) this.audio.prepareMusic(MUSIC_TRACKS.boss);
    if (this.flow) this.startRunExtras();
    fadeInThenUnlock(this, this.balance.dungeon.transitionFadeMs);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.combat.destroy());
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
      pokedex: this.pokedex,
      layout: this.roomLayout,
      balance: this.balance,
      text: this.text,
      saves: this.saves,
      audio: this.audio,
      now: () => this.clock.now(),
      progress: () => ({
        team: this.squad.team(),
        rolls: this.random.states(),
        elapsedMs: this.clock.now(),
      }),
      roomName: roomNameOf(this.visit, this.text.run),
    });
  }

  createLooks() {
    this.effects = createEffectKit(this, {
      config: this.balance.effects,
      roll: this.random.channel(EFFECTS_CHANNEL),
    });
    this.motifs = createTypeMotifs(this, {
      config: this.balance.effects.motifs,
      isReduced: this.effects.isReduced,
    });
    this.looks = createActorLooks(this, {
      outlineColor: this.room.tones.outlineColor,
      dustColor: this.room.tones.dustColor,
      motion: this.balance.motion,
      effects: this.effects,
    });
    createAmbience(this.effects, {
      visit: this.visit,
      room: this.room,
      layout: this.roomLayout,
      rules: this.balance.ambience,
    });
  }

  startRunExtras() {
    pauseOnBlur(this);
    pauseOnPortrait(this);
    this.experience = createExperienceFlow(this, {
      plan: this.session.plan,
      squad: this.squad,
      pokedex: this.pokedex,
      balance: this.balance,
      effects: this.effects,
      audio: this.audio,
      text: this.text,
    });
    this.hints = createFirstRunHints(this, { text: this.text.hints, saves: this.saves });
    const { bosses, awaitsChallenge } = this.visit;
    if (bosses.length === 0 && !awaitsChallenge && !isPeaceful(this.visit)) {
      rewardCleanClear(this, {
        events: this.combat.events,
        squad: this.squad,
        ratio: this.balance.dungeon.cleanClearHealRatio,
        effects: this.effects,
        text: this.text,
      });
    }
    if (this.visit.planned.roomClass !== ROOM_CLASSES.dojo) {
      rewardHeldClear(this, {
        events: this.combat.events,
        flow: this.flow,
        squad: this.squad,
        effects: this.effects,
        text: this.text,
      });
    }
    if (this.visit.planned.roomClass === ROOM_CLASSES.combat) {
      rewardAmuletCoin(this, {
        events: this.combat.events,
        squad: this.squad,
        run: this.session.run,
        saves: this.saves,
        effects: this.effects,
        amount: this.balance.coins.perAmulet,
        text: this.text,
      });
    }
    this.minimapWatch = createMinimapWatch(this, {
      area: minimapArea(this.roomLayout, this.registry.get(HUD_KEYS.room).cells),
      fighters: this.fighters,
    });
    this.waveWatch = createWaveWatch(this, {
      waves: this.waves,
      fighters: this.fighters,
      isCleared: this.flow.isCleared,
    });
    if (this.session.newFloor) this.showMap(false);
  }

  update(time, rawDelta) {
    this.clock.advance(rawDelta);
    this.coverFade.update(
      this.fighters.living().map(({ actor }) => actor),
      rawDelta,
    );
    this.touchControls.update(this.player);
    if (this.locked || this.intro) return;
    this.driver.wake();
    this.fighters.living().forEach(({ actor }) => this.terrain.contain(actor));
    const delta = rawDelta * this.speedScale;
    this.navigator.update(delta, feetOf(this.player.actor));
    this.attacks.update(delta);
    this.combat.update(delta);
    this.bosses?.update(delta);
    this.guardian?.update(delta);
    this.livingTerrain?.update(delta);
    this.floorMarks.update(delta);
    this.driver.update(this.fighters.living(), delta);
    this.dpsReadout?.update(time);
    this.recruiting?.update(this.player.actor);
    this.restStop?.update(this.player.actor);
    this.itemDrops.forEach((drop) => drop.update(this.player.actor));
    this.special?.update(this.player.actor);
    this.minimapWatch?.update();
    this.waveWatch?.update();
    this.hints?.observe(this.controls.read(this.cameras.main, this.player.actor), {
      teamSize: this.squad.memberCount(),
      isBossFight: this.bosses?.isFighting() ?? false,
      hasItems: this.flow !== null && !isEmpty(this.flow.bag()),
      isRoomCleared: this.flow?.isCalm() ?? false,
    });
    if (this.player.alive) this.flow?.update(this.squad);
  }

  createCombat() {
    const { colorOf, fighters, attacks, combat, controller } = createDungeonCombat(this, {
      balance: this.balance,
      pokedex: this.pokedex,
      effects: this.effects,
      motifs: this.motifs,
      terrain: this.terrain,
      roll: this.random.channel(COMBAT_CHANNEL),
      now: () => this.clock.now(),
      audio: this.audio,
      onDefeat: (fighter) => this.onDefeat(fighter),
      onRetreat: () => this.relieveLeader(),
      onHurt: ({ target, amount }) => this.flow?.countDamage(target.team, amount),
    });
    Object.assign(this, { colorOf, fighters, attacks, combat });
    this.driver = createFighterDriver({
      controller,
      clock: this.clock,
      enemyRules: this.balance.enemy,
      leader: () => this.player,
    });
  }

  testTeam() {
    const { formulas } = this.balance;
    const { maxHealthOf } = createHeldLookup(this.pokedex, formulas);
    const member = newMember(this.visit.player, this.visit.playerLevel, formulas);
    return Object.values(HELD_SLOTS).reduce(
      (team, slot) => holdItem(team, 0, { slot, itemId: this.testRoom[slot], maxHealthOf }),
      createTeam(member),
    );
  }

  spawnFighters() {
    const { balance, pokedex, fighters } = this;
    this.spawnContext = {
      balance,
      pokedex,
      fighters,
      looks: this.looks,
      effects: this.effects,
      roleOf: this.planner.roleOf,
      visit: this.visit,
      entrySide: this.session?.entrySide ?? null,
      room: this.room,
      layout: this.roomLayout,
      controls: this.controls,
      camera: this.cameras.main,
      navigator: this.navigator,
      senses: createSenses({
        attacks: this.attacks,
        fighters,
        now: () => this.clock.now(),
        roll: this.random.channel(TACTICS_CHANNEL),
      }),
      immortal: this.testRoom?.immortal ?? false,
      levelText: this.text.run.level,
      roll: this.random.channel(SPAWN_CHANNEL),
      onContact: (enemy, target) => {
        if (this.driver.isAwake()) this.combat.touch(enemy, target, balance.enemy.contactPower);
      },
    };
    const { telegraphPool, warnAlpha } = balance.livingTerrain;
    this.floorMarks = createTelegraphs(this, {
      visuals: { ...balance.boss.visuals, telegraphPool, warnAlpha },
      lineWidth: balance.attackVisuals.lineWidth,
      hurtRadius: balance.actor.hurtRadius,
      motifs: this.motifs,
    });
    const { player, group } = spawnRoomFighters(this, this.spawnContext);
    this.squad = createSquad(this.flow?.team ?? this.testTeam(), {
      pokedex,
      balance,
      fighters,
      hazard: this.room.hazard,
      settle: this.terrain.settle,
      immortal: this.testRoom?.immortalPlayer ?? false,
    });
    this.squad.take(player);
    this.waves = createWaveDirector(this, {
      context: this.spawnContext,
      waves: this.visit.waves,
      player: () => this.player,
      group,
      effects: this.effects,
      telegraphs: this.floorMarks,
    });
  }

  hasFoes() {
    return this.fighters.team(ENEMY_TEAM).length > 0;
  }

  startGuardian() {
    const { guardian, level } = this.visit;
    if (!guardian) return;
    this.guardian = createGuardianEncounter(this, {
      guardian,
      level,
      balance: this.balance,
      text: this.text,
      effects: this.effects,
      squad: this.squad,
      terrain: this.terrain,
      combat: this.combat,
      roll: this.random.channel(SPAWN_CHANNEL),
      banterRoll: this.random.channel(BANTER_CHANNEL),
      now: () => this.clock.now(),
      audio: this.audio,
      colorOf: this.colorOf,
      spawnContext: this.spawnContext,
      onIntro: (playing) => this.holdForIntro(playing),
    });
    this.guardian.start();
  }

  startLivingTerrain() {
    const { livingTerrain, environment } = this.visit;
    if (!livingTerrain) return;
    this.livingTerrain = createLivingTerrain(this, {
      event: environment.event,
      notice: this.text.run.terrain[environment.event],
      balance: this.balance,
      room: this.room,
      fighters: this.fighters,
      combat: this.combat,
      telegraphs: this.floorMarks,
      player: () => this.player,
      hasFoes: () => this.hasFoes(),
      colorOf: this.colorOf,
      roll: this.random.channel(TERRAIN_CHANNEL),
      audio: this.audio,
    });
  }

  startBosses() {
    if (this.visit.bosses.length === 0) return;
    this.bosses = createBossEncounter(this, {
      opponents: this.visit.bosses,
      balance: this.balance,
      pokedex: this.pokedex,
      text: this.text,
      fighters: this.fighters,
      looks: this.looks,
      effects: this.effects,
      motifs: this.motifs,
      combat: this.combat,
      attacks: this.attacks,
      squad: this.squad,
      room: this.room,
      layout: this.roomLayout,
      terrain: this.terrain,
      roll: this.random.channel(BOSS_CHANNEL),
      speechRoll: this.random.channel(BANTER_CHANNEL),
      now: () => this.clock.now(),
      audio: this.audio,
      spawnContext: this.spawnContext,
      onIntro: (playing) => this.holdForIntro(playing),
    });
    this.bosses.start();
  }

  holdForIntro(playing) {
    this.intro = playing;
    if (!playing) return;
    this.player.actor.setVelocity(0, 0);
    this.showMap(false);
    showHudPanel(this.registry, HUD_KEYS.statsOpen, false);
  }

  createDoors() {
    if (this.flow) this.createRewards();
    this.doors = watchDoors(this.room, {
      layout: this.roomLayout,
      sides: () => this.flow?.sides() ?? this.visit.sides,
      hasFoes: this.hasFoes(),
      events: this.combat.events,
      effects: this.effects,
      audio: this.audio,
      onCleared: () => {
        this.flow?.onCleared();
        this.releaseRewards();
      },
    });
  }

  releaseRewards() {
    if (this.flow && !this.recruiting && this.flow.pendingAlly() !== null)
      this.recruiting = this.createRecruiting();
    this.recruiting?.onCleared();
    this.itemDrops.forEach((drop) => drop.onCleared());
  }

  createRewards() {
    if (this.flow.pendingAlly() !== null) this.recruiting = this.createRecruiting();
    if (this.flow.restLight() !== null) this.restStop = this.createRestStop();
    const dropContext = {
      flow: this.flow,
      pokedex: this.pokedex,
      balance: this.balance,
      room: this.room,
      terrain: this.terrain,
      effects: this.effects,
      audio: this.audio,
      text: this.text,
    };
    this.itemDrops = DROP_KINDS.map((kind) => createRewardDrop(this, dropContext, kind));
    this.createSpecials(dropContext);
    this.bagAccess = createBagAccess(this, {
      flow: this.flow,
      squad: this.squad,
      pokedex: this.pokedex,
      balance: this.balance,
      saves: this.saves,
    });
  }

  createSpecials(dropContext) {
    const context = {
      ...dropContext,
      squad: this.squad,
      layout: this.roomLayout,
      saves: this.saves,
    };
    this.special = createSpecialRoom(this, {
      ...context,
      visit: this.visit,
      arena: this.createArena(),
      releaseRewards: () => this.releaseRewards(),
      openMap: () => this.showMap(true),
      springAmbush: (pace) => {
        this.trapPlayer();
        this.waves.ambush(this.visit.ambush, pace);
      },
    });
    watchCrack(this, { ...context, events: this.combat.events });
  }

  createArena() {
    return {
      spawnContext: this.spawnContext,
      combat: this.combat,
      attacks: this.attacks,
      fighters: this.fighters,
      now: () => this.clock.now(),
      banterRoll: this.random.channel(BANTER_CHANNEL),
      trap: () => this.trapPlayer(),
      vanish: (fighter) => this.vanish(fighter),
      train: (levels) => this.experience.train(levels),
      endFight: () => this.emitCleared(),
    };
  }

  trapPlayer() {
    this.showMap(false);
    this.doors.trap();
  }

  openBag() {
    if (!this.bagAccess) return;
    this.hints?.done(HINT_IDS.bag);
    this.audio.play(SOUND_EVENTS.open);
    openBag(this, this.bagAccess);
  }

  pauseRun() {
    this.audio.play(SOUND_EVENTS.open);
    openPause(this);
  }

  showMap(isOpen) {
    showHudPanel(this.registry, HUD_KEYS.mapOpen, isOpen);
  }

  toggleMap() {
    if (!this.flow) return;
    this.hints?.done(HINT_IDS.map);
    toggleHudPanel(this.registry, HUD_KEYS.mapOpen);
  }

  toggleStats() {
    if (!this.flow) return;
    this.hints?.done(HINT_IDS.stats);
    toggleHudPanel(this.registry, HUD_KEYS.statsOpen);
  }

  swapMembers({ from, to }) {
    if (!this.squad.swap(from, to)) return;
    this.flow.recordTeam();
    this.audio.play(SOUND_EVENTS.switch);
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
      effects: this.effects,
      greeting: createLegendGreeting(this, {
        planned: this.visit.planned,
        pokedex: this.pokedex,
        text: this.text,
        seed: this.session.run.seed,
      }),
    });
  }

  createRestStop() {
    return createRestStop(this, {
      flow: this.flow,
      squad: this.squad,
      pokedex: this.pokedex,
      balance: this.balance,
      text: this.text,
      room: this.room,
      effects: this.effects,
    });
  }

  switchLeader(index) {
    if (!this.squad.switchTo(index, this.clock.now())) return;
    this.audio.play(SOUND_EVENTS.switch);
    this.hints?.done(HINT_IDS.switch);
  }

  relieveLeader() {
    this.squad.sendNextIn(this.clock.now());
    this.audio.play(SOUND_EVENTS.switch);
  }

  interact() {
    this.recruiting?.open();
    this.restStop?.use();
    this.special?.interact();
    this.flow?.confirmExit();
  }

  whenFree(action) {
    return (...args) => {
      if (!this.locked && !this.intro && this.player.alive) action(...args);
    };
  }

  createTouch() {
    this.touchControls = createTouchControls(this, {
      sticks: this.registry.get('touchSticks'),
      typeChart: this.pokedex.typeChart,
      tools: this.touchTools(),
      interact: this.flow && {
        label: this.text.touchNames.interact,
        onPress: this.whenFree(() => this.interact()),
      },
      onChoose: (slot) => this.registry.set(HUD_KEYS.attackSlot, slot),
    });
  }

  touchTools() {
    const { touchNames } = this.text;
    if (this.testRoom)
      return [
        { label: touchNames.back, onPress: () => goTo(this, 'TestSetup') },
        { label: touchNames.restart, onPress: () => this.scene.restart() },
      ];
    return [
      { label: touchNames.map, onPress: this.whenFree(() => this.toggleMap()) },
      { label: touchNames.bag, onPress: this.whenFree(() => this.openBag()) },
      { label: touchNames.stats, onPress: this.whenFree(() => this.toggleStats()) },
      { label: touchNames.pause, onPress: () => this.pauseRun() },
    ];
  }

  listenTeamKeys() {
    const whenFree = (action) => this.whenFree(action);
    this.input.keyboard.addCapture(TAB_KEY);
    const stopKeys = listenGameKeys(this.input.keyboard, {
      interact: whenFree(() => this.interact()),
      bag: whenFree(() => this.openBag()),
      map: whenFree(() => this.toggleMap()),
      stats: whenFree(() => this.toggleStats()),
      ...slotHandlers(whenFree((index) => this.switchLeader(index))),
    });
    const hudEvents = this.scene.get(HUD_SCENE).events;
    const onSwap = whenFree((move) => this.swapMembers(move));
    const onToggleStats = whenFree(() => this.toggleStats());
    const onSwitch = whenFree((index) => this.switchLeader(index));
    hudEvents.on(HUD_EVENTS.switchLeader, onSwitch);
    hudEvents.on(HUD_EVENTS.swapMembers, onSwap);
    hudEvents.on(HUD_EVENTS.toggleStats, onToggleStats);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopKeys();
      hudEvents.off(HUD_EVENTS.switchLeader, onSwitch);
      hudEvents.off(HUD_EVENTS.swapMembers, onSwap);
      hudEvents.off(HUD_EVENTS.toggleStats, onToggleStats);
    });
  }

  onDefeat(fighter) {
    if (fighter.isDecoy) {
      this.vanish(fighter);
      return;
    }
    const isLeader = fighter === this.player;
    if (isLeader && this.squad.sendNextIn(this.clock.now())) return;
    this.vanish(fighter);
    if (isLeader) {
      this.onPlayerDefeat();
      return;
    }
    this.flow?.countDefeat();
    this.experience?.onDefeat(fighter);
    if (fighter.isBoss) {
      this.flow?.countBoss();
      this.onBossDefeat(fighter);
      return;
    }
    if (fighter.isGuardian) this.guardian.onDefeat();
    if (fighter.isRival) {
      this.special.onRivalDefeat(fighter);
      if (this.hasFoes()) return;
    }
    if (fighter.isGuardian || fighter.isRival) this.explodeElite(fighter);
    else this.onEnemyDefeat(fighter);
  }

  explodeElite(fighter) {
    const { actor, combatant } = fighter;
    playBlast(this, {
      target: actor,
      color: this.colorOf(combatant.types[0]),
      effects: this.effects,
      rules: this.balance.boss,
      onDone: () => {
        if (!this.player.alive) return;
        const hasMoreRivals = this.special?.callNextRound() ?? false;
        if (!hasMoreRivals) this.onEnemyDefeat(fighter);
      },
    });
  }

  vanish(fighter) {
    this.effects.defeat(fighter.actor, this.colorOf(fighter.combatant.types[0]));
    fighter.actor.defeat();
    fighter.overhead.hide();
  }

  onEnemyDefeat(fighter) {
    this.waves.onDefeat(this.fighters.team(ENEMY_TEAM).length);
    if (this.hasFoes() || !this.waves.isDone()) return;
    if (this.special?.onLastDefeat) this.special.onLastDefeat(fighter, () => this.emitCleared());
    else this.emitCleared();
  }

  emitCleared() {
    this.combat.events.emit(COMBAT_EVENTS.roomCleared, {});
  }

  onBossDefeat(boss) {
    if (this.flow) grantCoins(this, { saves: this.saves, amount: this.balance.coins.coinsPerBoss });
    this.bosses.onBossDefeat(boss, () => {
      this.audio.playMusic(this.visit.environment.music);
      if (!this.hasFoes()) this.emitCleared();
    });
  }

  onPlayerDefeat() {
    if (this.bosses?.isFighting()) {
      this.bosses.triumph(() => this.closeDefeat());
      return;
    }
    this.bosses?.end();
    this.closeDefeat();
  }

  closeDefeat() {
    if (this.flow) {
      this.flow.onDefeat();
      return;
    }
    lockAndFadeOut(this, this.balance.dungeon.transitionFadeMs, () =>
      closeRun(this, GAME_OVER_SCENE, { outcome: RUN_OUTCOMES.defeat }),
    );
  }

  addCornerButton(config) {
    const button = addBackControl(this, config);
    const refresh = () => button.setVisible(!isTouching());
    refresh();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, watchTouching(refresh));
  }

  createInterface() {
    const position = usesLargerText(this) ? LARGER_BACK_POSITION : BACK_POSITION;
    if (!this.testRoom) {
      this.addCornerButton({
        ...position,
        label: this.text.pause.button,
        sound: SOUND_EVENTS.open,
        onBack: () => openPause(this),
      });
      return;
    }
    const onBack = () => goTo(this, 'TestSetup');
    this.addCornerButton({ ...position, label: this.text.back, onBack });
    this.dpsReadout = createTestRoomInterface(this, {
      text: this.text.testRoom,
      events: this.combat.events,
      windowMs: this.balance.testRoom.dpsWindowMs,
    });
  }
}
