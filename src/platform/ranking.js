export function createRanking({ cloud, link, bestWin }) {
  let settledMs = null;

  async function submitBestWin() {
    const win = bestWin();
    if (!link.current() || !win || win.elapsedMs === settledMs) return;
    await cloud.ranking.submitTime(win);
    settledMs = win.elapsedMs;
  }

  async function publish() {
    try {
      await submitBestWin();
    } catch (error) {
      console.warn('Ranking time not published', error);
    }
  }

  return {
    publish,
    async read() {
      await publish();
      return cloud.ranking.read();
    },
    async rename(nickname) {
      await cloud.ranking.setNickname(nickname);
      settledMs = null;
    },
  };
}
