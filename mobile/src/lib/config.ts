// Base URL of the WAASW API.
//
// On a physical Android phone, "localhost" points to the phone, not your PC.
// Set EXPO_PUBLIC_API_URL in mobile/.env to your computer's LAN IP, e.g.:
//   EXPO_PUBLIC_API_URL=http://192.168.1.50:4000
// (find it with `ipconfig` -> IPv4 Address). The phone and PC must share Wi‑Fi.

const fromEnv = process.env.EXPO_PUBLIC_API_URL;

export const API_URL =
  fromEnv && fromEnv.length > 0 ? fromEnv : "http://192.168.1.100:4000";
