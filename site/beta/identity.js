// SPDX-License-Identifier: MIT
export const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
