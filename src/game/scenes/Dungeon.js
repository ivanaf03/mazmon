import Phaser from 'phaser';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { createTeam } from '../../core/run/team.js';
import { createInput, listenNavigation, listenSlotKeys } from '../../platform/input.js';
import { createActorLooks } from '../actors/actorLooks.js';
import { MUSIC_TRACKS, SOUND_EVENTS } from '../audio/soundEvents.js';
import { createBossEncounter } from '../boss/bossEncounter.js';
import { createDungeonCombat } from '../combat/dungeonCombat.js';
import { createFighterDriver } from '../combat/fighterDriver.js';
import { spawnRoomFighters } from '../combat/roomSpawns.js';
import { createWaveDirector } from '../combat/waveDirector.js';
import { createEffectKit } from '../effects/effectKit.js';
import { createGuardianEncounter } from '../guardian/guardianEncounter.js';
import { watchDoors } from '../rooms/doorWatch.js';
import { createNavigator, feetOf } from '../rooms/navigator.js';
import { createRoom } from '../rooms/roomLoader.js';
import { createTerrain } from '../rooms/terrain.js';
import { fadeInThenUnlock, lockAndFadeOut } from '../rooms/transition.js';
import { createBadgeWatch } from '../run/badgeWatch.js';
import { rewardCleanClear } from '../run/cleanClear.js';
import { grantCoins } from '../run/coinDrop.js';
import { createFirstRunHints } from '../run/firstRunHints.js';
import { openPause, pauseOnBlur } from '../run/pauseControl.js';
import { createRecruiting } from '../run/recruiting.js';
import { loadRoomAssets } from '../run/roomAssets.js';
import { roomNameOf, roomTrack, runVisit, testVisit } from '../run/roomVisit.js';
import { RUN_CLOCK_KEY, createRunClock } from '../run/runClock.js';
import { RUN_OUTCOMES, closeRun, createRunFlow } from '../run/runFlow.js';
import { createSquad, newMember } from '../run/squad.js';
import { addBackControl } from '../ui/backControl.js';
import { floorBadgeArea } from '../ui/floorBadge.js';
import { HINT_IDS } from '../ui/hints.js';
import { goTo } from '../ui/sceneTransition.js';
import { createTestRoomInterface } from '../ui/testRoomInterface.js';

const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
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
    this.guardianEncounter = null;
    this.hints = null;
    this.badgeWatch = null;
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
    return this.planner.startRun(seed, createTeam(newMember(starter, this.balance.formulas)));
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
    this.terrain = createTerrain(this.room, this.flow?.onBreak);
    this.navigator = createNavigator(this.room, this.terrain, this.balance.navigation);
    this.controls = createInput(this.input);
    this.createLooks();
    this.createCombat();
    this.spawnFighters();
    this.startBossEncounter();
    this.startGuardianEncounter();
    this.createDoors();
    this.createInterface();
    this.flow?.enter(this.squad);
    if (this.flow?.restedNow()) this.effects.heal(this.player.actor);
    this.listenTeamKeys();
    this.registry.set(RUN_CLOCK_KEY, this.clock);
    this.audio.playMusic(roomTrack(this.visit, MUSIC_TRACKS.boss));
    if (this.flow) this.startRunExtras();
    fadeInThenUnlock(this, this.balance.dungeon.transitionFadeMs);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.guardianEncounter?.end();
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

  createLooks() {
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
  }

  startRunExtras() {
    pauseOnBlur(this);
    this.hints = createFirstRunHints(this, { text: this.text.hints, saves: this.saves });
    if (this.visit.waves.length > 0) {
      rewardCleanClear(this, {
        events: this.combat.events,
        squad: this.squad,
        ratio: this.balance.dungeon.cleanClearHealRatio,
        effects: this.effects,
        text: this.text,
      });
    }
    this.badgeWatch = createBadgeWatch(this, {
      area: floorBadgeArea(this.roomLayout, this.session.plan.grid),
      fighters: this.fighters,
    });
  }

  update(time, rawDelta) {
    this.clock.advance(rawDelta);
    if (this.locked || this.intro) return;
    this.driver.wake();
    const delta = rawDelta * this.speedScale;
    this.navigator.update(delta, feetOf(this.player.actor));
    this.attacks.update(delta);
    this.combat.update(delta);
    this.bossEncounter?.update(delta);
    this.guardianEncounter?.update();
    this.driver.update(this.fighters.living(), delta);
    this.dpsReadout?.update(time);
    this.recruiting?.update(this.player.actor);
    this.badgeWatch?.update();
    this.hints?.observe(this.controls.read(this.cameras.main), this.squad.memberCount());
    if (this.player.alive) this.flow?.update(this.squad);
  }

  createCombat() {
    const { colorOf, fighters, attacks, combat, controller } = createDungeonCombat(this, {
      balance: this.balance,
      pokedex: this.pokedex,
      effects: this.effects,
      terrain: this.terrain,
      roll: this.random.channel(COMBAT_CHANNEL),
      now: () => this.clock.now(),
      audio: this.audio,
      onDefeat: (fighter) => this.onDefeat(fighter),
      onHurt: ({ target, amount }) => this.flow?.countDamage(target.team, amount),
    });
    Object.assign(this, { colorOf, fighters, attacks, combat });
    this.driver = createFighterDriver({
      controller,
      clock: this.clock,
      wakeMs: this.balance.enemy.wakeMs,
    });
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
      immortal: this.testRoom?.immortal ?? false,
      roll: this.random.channel(SPAWN_CHANNEL),
      onContact: (enemy, target) => {
        if (this.driver.isAwake()) this.combat.touch(enemy, target, balance.enemy.contactPower);
      },
    };
    const { player } = spawnRoomFighters(this, this.spawnContext);
    const team = this.flow?.team ?? createTeam(newMember(this.visit.player, balance.formulas));
    this.squad = createSquad(team, {
      pokedex,
      balance,
      fighters,
      immortal: this.testRoom?.immortalPlayer ?? false,
    });
    this.squad.take(player);
    this.waves = createWaveDirector(this, {
      context: this.spawnContext,
      waves: this.visit.waves,
      player: () => this.player,
      effects: this.effects,
    });
  }

  playIntro(encounter) {
    this.intro = true;
    encounter.start(() => {
      this.intro = false;
    });
    return encounter;
  }

  startGuardianEncounter() {
    if (!this.visit.guardian) return;
    this.guardianEncounter = this.playIntro(
      createGuardianEncounter(this, {
        ...this.spawnContext,
        squad: this.squad,
        text: this.text,
        audio: this.audio,
      }),
    );
  }

  startBossEncounter() {
    if (!this.visit.boss) return;
    this.bossEncounter = this.playIntro(
      createBossEncounter(this, {
        visit: this.visit,
        balance: this.balance,
        pokedex: this.pokedex,
        text: this.text,
        fighters: this.fighters,
        looks: this.looks,
        effects: this.effects,
        combat: this.combat,
        attacks: this.attacks,
        squad: this.squad,
        room: this.room,
        layout: this.roomLayout,
        terrain: this.terrain,
        roll: this.random.channel(BOSS_CHANNEL),
        now: () => this.clock.now(),
        audio: this.audio,
        spawnContext: this.spawnContext,
      }),
    );
  }

  createDoors() {
    if (this.flow && this.flow.pendingAlly() !== null) this.recruiting = this.createRecruiting();
    watchDoors(this.room, {
      layout: this.roomLayout,
      sides: this.visit.sides,
      hasFoes: this.fighters.team(ENEMY_TEAM).length > 0,
      events: this.combat.events,
      effects: this.effects,
      audio: this.audio,
      onCleared: () => {
        this.flow?.onCleared();
        this.recruiting?.onCleared();
      },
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
      effects: this.effects,
      layout: this.roomLayout,
      grid: this.session.plan.grid,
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

  onDefeat(fighter) {
    const isLeader = fighter === this.player;
    if (isLeader && this.squad.sendNextIn(this.clock.now())) return;
    this.effects.defeat(fighter.actor, this.colorOf(fighter.combatant.types[0]));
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
    if (fighter === this.guardianEncounter?.guardian) {
      this.flow?.countGuardian();
      this.guardianEncounter.defeat();
    }
    this.onEnemyDefeat();
  }

  onEnemyDefeat() {
    if (this.fighters.team(ENEMY_TEAM).length > 0) return;
    if (this.waves.hasMore()) this.waves.advance();
    else this.emitCleared();
  }

  emitCleared() {
    this.combat.events.emit(COMBAT_EVENTS.roomCleared, {});
  }

  onBossDefeat() {
    if (this.flow) grantCoins(this, { saves: this.saves, amount: this.balance.coins.coinsPerBoss });
    this.audio.playMusic(this.visit.environment.music);
    this.bossEncounter.defeat(() => {
      if (this.fighters.team(ENEMY_TEAM).length === 0) this.emitCleared();
    });
  }

  onPlayerDefeat() {
    this.guardianEncounter?.end();
    if (this.bossEncounter?.isFighting()) {
      this.bossEncounter.triumph(() => this.closeDefeat());
      return;
    }
    this.bossEncounter?.end();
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

  createInterface() {
    if (!this.testRoom) {
      const onPause = () => openPause(this);
      addBackControl(this, { ...BACK_POSITION, label: this.text.pause.button, onBack: onPause });
      return;
    }
    const onBack = () => goTo(this, 'TestSetup');
    addBackControl(this, { ...BACK_POSITION, label: this.text.back, onBack });
    this.dpsReadout = createTestRoomInterface(this, {
      text: this.text.testRoom,
      events: this.combat.events,
      windowMs: this.balance.testRoom.dpsWindowMs,
    });
  }
}
