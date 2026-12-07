/** Every channel a home can be booked on. `pets: false` means pets are never allowed there, whatever the settings say. */
export const CHANNELS = {
  airbnb: { id: "airbnb", label: "Airbnb", bookingSite: true, pets: true },
  vrbo: { id: "vrbo", label: "Vrbo", bookingSite: true, pets: true },
  booking: { id: "booking", label: "Booking.com", bookingSite: true, pets: false },
  direct: { id: "direct", label: "Direct", bookingSite: false, pets: true },
} as const;
export type Channel = keyof typeof CHANNELS;
