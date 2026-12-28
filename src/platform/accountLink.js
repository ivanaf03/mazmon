import { z } from 'zod';

export const LINK_KEY = 'mazmon.account';

const linkSchema = z.object({
  userId: z.string(),
  runSeen: z.string().nullable(),
  runDirty: z.boolean(),
});

export function parseLink(raw) {
  if (!raw) return null;
  try {
    return linkSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}

export function createAccountLink(storage) {
  let link = parseLink(storage.load(LINK_KEY));

  function set(value) {
    link = value;
    storage.save(LINK_KEY, JSON.stringify(link));
  }

  return {
    current: () => link,
    start: ({ userId, runSeen, runDirty }) => set({ userId, runSeen, runDirty }),
    update: (changes) => set({ ...link, ...changes }),
    clear() {
      link = null;
      storage.remove(LINK_KEY);
    },
  };
}
