import { SAVE_KINDS } from '../core/run/saveFormat.js';
import { LINK_KEY, parseLink } from './accountLink.js';
import { UNREADABLE_RECORD } from './cloudRecords.js';
import { isProgress } from './progressKeeper.js';

export const ACCOUNT_STATUS = Object.freeze({
  disabled: 'disabled',
  guest: 'guest',
  syncing: 'syncing',
  synced: 'synced',
  offline: 'offline',
  expired: 'expired',
  outdated: 'outdated',
});

export const SIGN_OUT_RESULTS = Object.freeze({
  done: 'done',
  notSaved: 'notSaved',
  runPending: 'runPending',
});

const PRIVACY_PAGE = '/privacidad.html';

const homeAddress = () => `${window.location.origin}/`;

function forgetAddressParameters() {
  window.history.replaceState(null, '', window.location.pathname);
}

export function createDisabledAccount() {
  return {
    state: () => ({ status: ACCOUNT_STATUS.disabled, user: null }),
    start() {},
    noteSaved() {},
    pendingRun: () => null,
  };
}

export function createAccount({ cloud, sync, ranking, keeper, link, delays, onChange }) {
  let state = {
    status: link.current() ? ACCOUNT_STATUS.syncing : ACCOUNT_STATUS.guest,
    user: null,
    signInFailed: false,
  };
  let queue = Promise.resolve();
  let timer = null;

  function publish(changes) {
    state = { ...state, ...changes };
    onChange(state);
  }

  function schedule(delayMs) {
    window.clearTimeout(timer);
    timer = window.setTimeout(synchronize, delayMs);
  }

  function reportFailure(error) {
    console.warn('Cloud sync failed', error);
    sync.forgetCloud();
    if (error.code === UNREADABLE_RECORD) return publish({ status: ACCOUNT_STATUS.outdated });
    publish({ status: ACCOUNT_STATUS.offline });
    schedule(delays.retryDelayMs);
  }

  function reportMissingSession({ isUnreachable }) {
    publish({ status: isUnreachable ? ACCOUNT_STATUS.offline : ACCOUNT_STATUS.expired });
    if (isUnreachable) schedule(delays.retryDelayMs);
  }

  async function synchronizeOnce() {
    const linked = link.current();
    if (!linked) return false;
    publish({ status: ACCOUNT_STATUS.syncing });
    try {
      const session = await cloud.session.current();
      if (session.user?.id !== linked.userId) {
        reportMissingSession(session);
        return false;
      }
      await sync.synchronize(linked.userId);
      await ranking.publish();
      publish({ status: ACCOUNT_STATUS.synced, user: session.user });
      return true;
    } catch (error) {
      reportFailure(error);
      return false;
    }
  }

  function synchronize() {
    window.clearTimeout(timer);
    queue = queue.then(synchronizeOnce);
    return queue;
  }

  function refresh() {
    sync.forgetCloud();
    synchronize();
  }

  function leaveDevice() {
    window.clearTimeout(timer);
    keeper.clear();
    window.location.reload();
  }

  function enter(user) {
    const linked = link.current();
    if (linked && linked.userId !== user.id) {
      keeper.park();
      leaveDevice();
      return;
    }
    if (linked) keeper.absorbTab();
    else keeper.adoptGuest(user.id);
    publish({ user });
    synchronize();
  }

  function watchBrowser() {
    window.addEventListener('online', refresh);
    window.addEventListener('pageshow', ({ persisted }) => {
      if (persisted) window.location.reload();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refresh();
      else synchronize();
    });
    window.addEventListener('storage', ({ key, newValue }) => {
      if (key !== LINK_KEY) return;
      if (parseLink(newValue)?.userId !== link.current()?.userId) window.location.reload();
    });
  }

  async function finishSignIn() {
    const { failed } = await cloud.session.finishSignIn();
    if (!failed) return;
    forgetAddressParameters();
    publish({ signInFailed: true });
  }

  return {
    state: () => state,
    hasEarlierProgress: () => !link.current() && keeper.hasDeviceProgress(),
    async start() {
      watchBrowser();
      try {
        await finishSignIn();
        const session = await cloud.session.current();
        if (session.user) enter(session.user);
        else if (link.current()) reportMissingSession(session);
      } catch (error) {
        if (link.current()) reportFailure(error);
        else console.warn('Sign-in unavailable', error);
      }
    },
    noteSaved(kind) {
      if (!link.current() || !isProgress(kind)) return;
      if (kind === SAVE_KINDS.run) sync.noteRunEdit();
      schedule(delays.uploadDelayMs);
    },
    synchronize,
    pendingRun: sync.pendingRun,
    takeCloudRun: sync.takeCloudRun,
    keepLocalRun(pending) {
      sync.keepLocalRun(pending);
      synchronize();
    },
    dismissSignInFailure: () => publish({ signInFailed: false }),
    signIn: () => cloud.session.signIn(homeAddress()),
    async signOut() {
      if (!(await synchronize())) return SIGN_OUT_RESULTS.notSaved;
      if (sync.pendingRun()?.isChoice) return SIGN_OUT_RESULTS.runPending;
      await cloud.session.signOut();
      leaveDevice();
      return SIGN_OUT_RESULTS.done;
    },
    async deleteAccount() {
      await queue;
      await cloud.session.deleteAccount();
      await cloud.session.signOut();
      keeper.forgetBackup();
      leaveDevice();
    },
    openPrivacy: () => window.open(PRIVACY_PAGE, '_blank', 'noopener'),
  };
}
