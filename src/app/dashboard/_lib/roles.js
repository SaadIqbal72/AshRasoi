/** Roles a person can pick on Create account. Same names as the staff_role type in the database. */
export const ROLES = [
  ['owner', 'Owner', 'Sets up the restaurant'],
  ['manager', 'Manager', 'Runs a branch'],
  ['cashier', 'Cashier', 'Takes payments at the till'],
  ['waiter', 'Waiter', 'Serves tables and takes orders'],
  ['chef', 'Chef', 'Cooks in the kitchen'],
  ['rider', 'Rider', 'Delivers orders'],
];
export const ROLE_IDS = ROLES.map(([id]) => id);
export const roleName = (id) => ROLES.find(([r]) => r === id)?.[1] ?? 'Team member';
