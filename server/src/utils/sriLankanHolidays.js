// Public holidays of Sri Lanka, including the religious and cultural festivals.
// Administrators correct or extend this list in the calendar, for example when a date
// moves with the sighting of the moon. Add the next year here once it is gazetted.
const DATES = {
  2026: [
    ['01-03', 'Duruthu Full Moon Poya Day'],
    ['01-15', 'Tamil Thai Pongal Day'],
    ['02-01', 'Navam Full Moon Poya Day'],
    ['02-04', 'Independence Day'],
    ['02-15', 'Mahasivarathri Day'],
    ['03-02', 'Medin Full Moon Poya Day'],
    ['03-21', 'Id-Ul-Fitr (Ramazan Festival Day)'],
    ['04-01', 'Bak Full Moon Poya Day'],
    ['04-03', 'Good Friday'],
    ['04-13', 'Day before Sinhala and Tamil New Year'],
    ['04-14', 'Sinhala and Tamil New Year Day'],
    ['05-01', 'May Day'],
    ['05-28', 'Id-Ul-Alha (Hadji Festival Day)'],
    // Vesak was moved from 1 and 2 May during the year.
    ['05-30', 'Vesak Full Moon Poya Day'],
    ['05-31', 'Day after Vesak Full Moon Poya Day'],
    ['06-29', 'Poson Full Moon Poya Day'],
    ['07-29', 'Esala Full Moon Poya Day'],
    ['08-26', "Milad-Un-Nabi (Holy Prophet's Birthday)"],
    ['08-27', 'Nikini Full Moon Poya Day'],
    ['09-26', 'Binara Full Moon Poya Day'],
    ['10-25', 'Vap Full Moon Poya Day'],
    ['11-08', 'Deepavali Festival Day'],
    ['11-24', 'Ill Full Moon Poya Day'],
    ['12-23', 'Unduvap Full Moon Poya Day'],
    ['12-25', 'Christmas Day'],
  ],
  2027: [
    ['01-15', 'Tamil Thai Pongal Day'],
    ['01-22', 'Duruthu Full Moon Poya Day'],
    ['02-04', 'Independence Day'],
    ['02-20', 'Navam Full Moon Poya Day'],
    ['03-06', 'Mahasivarathri Day'],
    ['03-10', 'Id-Ul-Fitr (Ramazan Festival Day)'],
    ['03-22', 'Medin Full Moon Poya Day'],
    ['03-26', 'Good Friday'],
    ['04-13', 'Day before Sinhala and Tamil New Year'],
    ['04-14', 'Sinhala and Tamil New Year Day'],
    ['04-20', 'Bak Full Moon Poya Day'],
    ['05-01', 'May Day'],
    ['05-17', 'Id-Ul-Alha (Hadji Festival Day)'],
    ['05-19', 'Vesak Full Moon Poya Day'],
    ['05-20', 'Day after Vesak Full Moon Poya Day'],
    ['06-18', 'Poson Full Moon Poya Day'],
    ['07-18', 'Esala Full Moon Poya Day'],
    ['08-15', "Milad-Un-Nabi (Holy Prophet's Birthday)"],
    ['08-16', 'Nikini Full Moon Poya Day'],
    ['09-15', 'Binara Full Moon Poya Day'],
    ['10-15', 'Vap Full Moon Poya Day'],
    ['10-28', 'Deepavali Festival Day'],
    ['11-13', 'Ill Full Moon Poya Day'],
    ['12-13', 'Unduvap Full Moon Poya Day'],
    ['12-25', 'Christmas Day'],
  ],
};

export const SRI_LANKAN_HOLIDAYS = Object.entries(DATES).flatMap(([year, holidays]) =>
  holidays.map(([day, name]) => ({ date: `${year}-${day}`, name })),
);

export function hasHolidayList(year) {
  return year in DATES;
}
