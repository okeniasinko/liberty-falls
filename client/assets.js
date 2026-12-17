// tools/pack.mjs swaps this file for one with the model built in.
export const statueData = async () => (await fetch('/client/assets/statue.bin')).arrayBuffer();
