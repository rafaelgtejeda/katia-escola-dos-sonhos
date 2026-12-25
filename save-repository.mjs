/**
 * Repository + Strategy + Adapter: one port for game persistence.
 * The injected storage adapter uses the domain's existing migration rules.
 * Cloud backup is optional; game progress always remains locally available.
 */
import {loadGame, saveGame} from './model.mjs';
import {createCloudAdapter} from './save-tools.mjs';
import {deployment} from './deployment.mjs';

export function createSaveRepository({
  storage = globalThis.localStorage,
  target = deployment,
  fetcher = globalThis.fetch,
  now = Date.now
} = {}) {
  const cloud = target.cloudBackup
    ? createCloudAdapter({fetcher, now})
    : Object.freeze({
        available: false,
        async read() { throw new Error('Backup na nuvem indisponível nesta edição.'); },
        async write() { throw new Error('Backup na nuvem indisponível nesta edição.'); }
      });
  return Object.freeze({
    load: () => loadGame(storage, now()),
    save: state => saveGame(state, storage),
    cloud
  });
}
