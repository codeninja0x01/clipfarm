// src/workers/browser-pool.ts
import { openBrowser } from '@remotion/renderer';
import type { HeadlessBrowser } from '@remotion/renderer';

/**
 * Browser pool for Remotion rendering.
 * Reuses a single browser instance across multiple renders to avoid
 * expensive cold starts (5-10x performance improvement).
 *
 * Pattern: Singleton with lazy initialization and graceful cleanup.
 */
class BrowserPool {
  private browser: HeadlessBrowser | null = null;

  /**
   * Get the shared browser instance.
   * Creates new browser on first call, returns existing instance on subsequent calls.
   */
  async getBrowser(): Promise<HeadlessBrowser> {
    if (!this.browser) {
      this.browser = await openBrowser('chrome', {
        chromiumOptions: {
          // Disable web security for local file access during rendering
          disableWebSecurity: true,
          // Enable multi-process on Linux for better performance
          enableMultiProcessOnLinux: true,
        },
      });
    }
    return this.browser;
  }

  /**
   * Close the browser instance and release resources.
   * Safe to call multiple times (no-op if already closed).
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close({ silent: true });
      this.browser = null;
    }
  }
}

/**
 * Singleton browser pool instance.
 * Import this in worker processes to reuse browser across renders.
 */
export const browserPool = new BrowserPool();

/**
 * Graceful shutdown handlers to prevent orphaned Chrome processes.
 * Critical for preventing memory leaks in long-running workers.
 */
process.on('exit', () => {
  // Synchronous cleanup on normal exit
  browserPool.close().catch((error) => {
    console.error('Error closing browser on exit:', error);
  });
});

process.on('SIGTERM', async () => {
  // Graceful shutdown (e.g., Kubernetes pod termination)
  await browserPool.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  // Graceful shutdown (e.g., Ctrl+C in development)
  await browserPool.close();
  process.exit(0);
});
