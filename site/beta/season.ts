// SPDX-License-Identifier: MIT
const NOVEMBER = 10;

export const isFestive = (day = new Date()) => day.getMonth() >= NOVEMBER;
