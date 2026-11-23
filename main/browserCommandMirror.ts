import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

// Device-local: these bindings belong to this browser, not the synced account.
const KEY = 'local:__fluento_browser_commands';
type CommandBinding = { name: string; shortcut: string };

let pending = Promise.resolve();

export function mirrorBrowserCommands(): Promise<void> {
    // A second rebind must not be overwritten by a slower first refresh.
    pending = pending.then(async () => {
        const commands = (await browser.commands.getAll()).flatMap(({ name, shortcut }) =>
            name && shortcut ? [{ name, shortcut }] : [],
        );
        if (JSON.stringify(await storage.getItem(KEY)) !== JSON.stringify(commands)) {
            await storage.setItem(KEY, commands);
        }
    }).catch((error) => { console.debug('Could not refresh browser shortcuts', error); });
    return pending;
}

export function watchBrowserCommands(onChange: (commands: CommandBinding[]) => void): void {
    let changed = false;
    const apply = (value: unknown) => {
        const commands = Array.isArray(value) ? value.filter((entry): entry is CommandBinding =>
            typeof entry?.name === 'string' && typeof entry?.shortcut === 'string',
        ) : [];
        onChange(commands);
    };
    try {
        storage.watch(KEY, (value) => {
            changed = true;
            apply(value);
        });
        void storage.getItem(KEY).then((value) => {
            if (!changed) apply(value);
        }).catch(() => { /* No binding available; leave native shortcuts alone. */ });
    } catch { /* The extension context was invalidated. */ }
}
