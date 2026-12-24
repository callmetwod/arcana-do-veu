export const $ = (id) => document.getElementById(id);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pickOne = (a) => a[(Math.random() * a.length) | 0];
