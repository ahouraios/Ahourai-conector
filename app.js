/**
 * Entry point for cPanel Node.js Selector (Phusion Passenger) & Production Startup
 * Compatible with `"type": "module"` in package.json while loading the bundled CommonJS server.
 */
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure working directory is always the application root on cPanel / Passenger
try {
  process.chdir(__dirname);
} catch {}

// Default to production mode when launched via app.js / cPanel startup
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

const require = createRequire(import.meta.url);

try {
  require('./dist/server.cjs');
} catch (err) {
  console.error('[Ahourai Link] Failed to launch application from ./dist/server.cjs:', err);
  process.exit(1);
}
