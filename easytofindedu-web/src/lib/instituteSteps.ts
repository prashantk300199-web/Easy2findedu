// Keep stored draft keys stable across registration and post-approval editing.
export const profileSteps = [1, 2, 3, 6, 7, 8, 11, 12, 13, 14];
export const offeringSteps = [4, 5, 9, 10];
export const profileProgress = (step = 0) => profileSteps.filter(id => id <= step).length;
