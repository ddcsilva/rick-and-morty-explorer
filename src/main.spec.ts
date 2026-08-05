import { describe, expect, it, vi } from 'vitest';
import type * as PlatformBrowser from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';

const bootstrapApplication = vi.hoisted(() => vi.fn());

vi.mock('@angular/platform-browser', async importOriginal => {
  const platformBrowser = await importOriginal<typeof PlatformBrowser>();
  return { ...platformBrowser, bootstrapApplication };
});

describe('application bootstrap', () => {
  it('starts the root component with the production configuration and reports startup failures', async () => {
    const startupError = new Error('Bootstrap failed');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    bootstrapApplication.mockRejectedValueOnce(startupError);

    await import('./main');
    await vi.waitFor(() => expect(consoleError).toHaveBeenCalledWith(startupError));

    expect(bootstrapApplication).toHaveBeenCalledOnce();
    expect(bootstrapApplication).toHaveBeenCalledWith(App, appConfig);
  });
});
