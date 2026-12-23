/** Plain lists shared by the server pages and the client parts. Keep them out of 'use client' files:
 *  a server page that imports a value from a client file gets a stand-in, not the real array. */
export const FILTERS = [['all', 'All'], ['bookings', 'Bookings'], ['events', 'Events'], ['ratings', 'Ratings'], ['staff', 'With staff']];
export const TABS = [['best', 'Best rated'], ['work', 'Needs work'], ['new', 'New dishes']];
export const DAYS = [7, 30, 90];
