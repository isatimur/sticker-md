import kawaii from './kawaii.mjs';
import retro from './retro.mjs';
import holo from './holo.mjs';
import street from './street.mjs';
import planner from './planner.mjs';

export const THEMES = { kawaii, retro, holo, street, planner };
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'kawaii';
