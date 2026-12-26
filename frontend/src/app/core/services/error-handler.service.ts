import { ErrorHandler, Injectable } from '@angular/core';

const RELOADED_AT = 'estatepro.reloadedAt';

/**
 * Pages load their code on demand. After a new release the old files are gone, so a tab left open
 * fails on its next page. Reloading once fetches the new release; the time check prevents a loop.
 */
@Injectable()
export class AppErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    const text = String((error as Error)?.message ?? error);
    const last = Number(sessionStorage.getItem(RELOADED_AT));
    if (/Loading chunk \S+ failed|ChunkLoadError/.test(text) && Date.now() - last > 60_000) {
      sessionStorage.setItem(RELOADED_AT, String(Date.now()));
      this.reload();
      return;
    }
    console.error(error);
  }

  protected reload(): void { window.location.reload(); }
}
