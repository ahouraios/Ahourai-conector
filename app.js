/**
 * Entry point for cPanel Node.js Selector (Phusion Passenger)
 * This file allows seamless one-click startup on cPanel hosts without needing custom startup arguments.
 */
try {
  require('./dist/server.cjs');
} catch (err) {
  console.error('[Ahourai Link] Failed to launch application from ./dist/server.cjs:', err);
  process.exit(1);
}
