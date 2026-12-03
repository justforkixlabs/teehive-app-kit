/**
 * Talking to Designer when the app runs inside it.
 *
 * Designer shows a hosted app in a sandboxed iframe: the app has no Designer cookie and can't
 * touch the page around it. It gets a short-lived token for the logged-in user from the hosting
 * page by postMessage, and the theme with it. The client in this kit does all of this for you;
 * use these directly only for `navigate()` or to react to theme changes.
 */
export interface HostUser {
    name: string;
    role: string;
}
export interface HostTheme {
    mode: 'dark' | 'light';
    vars: Record<string, string>;
}
/** Is this page running inside Designer's app frame? */
export declare function inDesigner(): boolean;
/** Apply Designer's theme to this page: its --th- variables and a dark/light class on <html>. */
export declare function applyTheme(theme: HostTheme): void;
/**
 * The user's token for this app, from Designer: reused until five minutes before it expires.
 * `fresh` forces a new one (after a 401).
 */
export declare function hostToken(fresh?: boolean): Promise<string>;
/** Who is using the app (after the first API call, or call `hostToken()` first). */
export declare function hostUser(): HostUser | null;
/** Run `fn` when the user changes Designer's theme (it is applied to this page already). */
export declare function onThemeChange(fn: (t: HostTheme) => void): () => void;
/** Open a Designer page (a path such as "/production/board"); the app can't navigate Designer itself. */
export declare function navigate(path: string): void;
