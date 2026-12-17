import { solo } from './solo.js';
const run = solo((m) => postMessage(m)); onmessage = (e) => run(e.data);
