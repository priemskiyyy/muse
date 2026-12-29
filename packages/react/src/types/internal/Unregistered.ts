/** What TypeScript shows to an app that has not registered its client. Without it the hooks would know no prompt, and nobody would know why. */
export type Unregistered =
  'Register your client: declare module "@priemskiyyy/muse-react" { interface Register { muse: typeof muse } }';
