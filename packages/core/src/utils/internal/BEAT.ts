/** How often a server says that it is still there, in milliseconds. Some proxies close a line that is silent for half a minute, and a model may think for longer than that. The client counts in the same beat, so whoever changes it leaves the clients behind that are out there already. */
export const BEAT = 15_000;
