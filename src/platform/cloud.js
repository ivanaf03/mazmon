import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js';

const PROVIDER = 'google';
const TABLES = Object.freeze({ recruits: 'recruits', progress: 'progress', run: 'saves' });
const ROW_COLUMNS = 'version, state, updated_at';
const RECRUITS_PER_PAGE = 1000;
const UNIQUE_VIOLATION = '23505';

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

function userOf({ user }) {
  return { id: user.id, email: user.email, name: user.user_metadata.full_name ?? user.email };
}

function createRows(client, table) {
  async function insert(row) {
    const response = await client.from(table).insert(row).select('updated_at');
    if (response.error?.code === UNIQUE_VIOLATION) return null;
    return unwrap(response)[0].updated_at;
  }

  async function update(row, seen) {
    const [updated] = unwrap(
      await client
        .from(table)
        .update(row)
        .eq('user_id', row.user_id)
        .eq('updated_at', seen)
        .select('updated_at'),
    );
    return updated?.updated_at ?? null;
  }

  return {
    async read(userId) {
      const [row] = unwrap(await client.from(table).select(ROW_COLUMNS).eq('user_id', userId));
      return row ? { version: row.version, state: row.state, updatedAt: row.updated_at } : null;
    },
    write({ userId, record, seen }) {
      const row = { user_id: userId, ...record };
      return seen === null ? insert(row) : update(row, seen);
    },
    async remove({ userId, seen }) {
      const removed = unwrap(
        await client
          .from(table)
          .delete()
          .eq('user_id', userId)
          .eq('updated_at', seen)
          .select('updated_at'),
      );
      return removed.length > 0;
    },
  };
}

function createRecruits(client) {
  async function readPage(userId, first) {
    const rows = unwrap(
      await client
        .from(TABLES.recruits)
        .select('pokemon_id')
        .eq('user_id', userId)
        .order('pokemon_id')
        .range(first, first + RECRUITS_PER_PAGE - 1),
    );
    return rows.map((row) => row.pokemon_id);
  }

  return {
    async read(userId) {
      const pokemonIds = [];
      let page;
      do {
        page = await readPage(userId, pokemonIds.length);
        pokemonIds.push(...page);
      } while (page.length === RECRUITS_PER_PAGE);
      return pokemonIds;
    },
    async add(userId, pokemonIds) {
      const rows = pokemonIds.map((pokemonId) => ({ user_id: userId, pokemon_id: pokemonId }));
      unwrap(
        await client
          .from(TABLES.recruits)
          .upsert(rows, { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }),
      );
    },
  };
}

function createRanking(client) {
  return {
    async read() {
      const rows = unwrap(await client.rpc('read_ranking'));
      return rows.map((row) => ({
        place: row.place,
        nickname: row.nickname,
        elapsedMs: row.elapsed_ms,
        starterId: row.starter_id,
        isOwn: row.is_own,
      }));
    },
    async submitTime({ elapsedMs, starterId }) {
      const time = { new_elapsed_ms: Math.round(elapsedMs), new_starter_id: starterId };
      unwrap(await client.rpc('submit_time', time));
    },
    async setNickname(nickname) {
      unwrap(await client.rpc('set_nickname', { new_nickname: nickname }));
    },
  };
}

function createSession(client) {
  return {
    async finishSignIn() {
      const { error } = await client.auth.initialize();
      return { failed: Boolean(error) };
    },
    async current() {
      const { data, error } = await client.auth.getSession();
      if (data.session) return { user: userOf(data.session), isUnreachable: false };
      return { user: null, isUnreachable: isAuthRetryableFetchError(error) };
    },
    async signIn(redirectTo) {
      const options = { redirectTo, queryParams: { prompt: 'select_account' } };
      unwrap(await client.auth.signInWithOAuth({ provider: PROVIDER, options }));
    },
    async signOut() {
      unwrap(await client.auth.signOut({ scope: 'local' }));
    },
    async deleteAccount() {
      unwrap(await client.rpc('delete_account'));
    },
  };
}

export function createCloud({ url, publishableKey }) {
  if (!url || !publishableKey) return null;
  const client = createClient(url, publishableKey, { auth: { flowType: 'pkce' } });
  return {
    session: createSession(client),
    recruits: createRecruits(client),
    progress: createRows(client, TABLES.progress),
    run: createRows(client, TABLES.run),
    ranking: createRanking(client),
  };
}
