// SPDX-License-Identifier: AGPL-3.0-or-later
// Share the browser and self-hosted transport implementation.
import transport from '../shared/static/sync-client.js';
export const {makePairing,makeSyncClient,SyncConflict,SyncUnavailable}=transport;
