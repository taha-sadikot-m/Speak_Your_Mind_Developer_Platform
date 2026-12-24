/**
 * The API key typed into the Sandbox. The server only ever shows a full key once and the portal must not store it,
 * so it is kept in memory and forgotten when the tab is closed or reloaded.
 */
let key = '';
export const getSandboxKey = () => key;
export const setSandboxKey = (next: string) => { key = next.trim(); };
