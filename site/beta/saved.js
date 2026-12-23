// SPDX-License-Identifier: MIT
const PLANT = 'rhizome.plant';

const attempt = (action) => {
  try {
    return action();
  } catch {
    return null;
  }
};

export const rememberPlant = (id) => attempt(() => localStorage.setItem(PLANT, id));
export const rememberedPlant = () => attempt(() => localStorage.getItem(PLANT));
