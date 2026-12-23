# Mobility 1 Partner

The app AMAK's partners use to receive and run jobs: service shops (oil change, mechanic, car wash) and tow-truck and designated-driver companies. It's built with Expo (React Native), so one codebase runs on iPhone, Android and the web. It talks to the [Mobility 1 backend](https://github.com/smug9ler505/mobility1-backend).

## What it does

| Who | Screens |
|---|---|
| **Shops** | **Jobs**: new requests to confirm, today, upcoming, done. **Shop**: opening hours, days closed, packages and prices within AMAK's limits. |
| **Tow and driver companies** | **Duty**: go on duty, share location every 10 s, and accept job offers within 60 s (a banner appears on other tabs). **Jobs**: active and done. |
| **Everyone** | **Job detail**: customer, car, addresses, call and Waze buttons, status buttons (confirm → on the way → arrived → start → complete, or cancel), assign to a team member, history. **More**: partner details, language, log out. |
| **Owner and managers** | **Earnings** (month by month, commission, payouts) and **Team** (the owner adds staff by phone number and removes them). |

Who can do what follows the backend: managers confirm and assign jobs and change opening hours; only the owner changes prices and the team.

## Run it

```bash
npm install
npx expo install expo-font @expo-google-fonts/poppins @expo-google-fonts/josefin-sans   # first time: fonts
npx expo start          # press w for web, or scan the QR code with Expo Go
```

With no `.env`, the app runs in **demo mode**: choose "Try as a service shop" or "Try as a tow company" on the sign-in screen. In demo mode as a tow company, go on duty and a job offer arrives within a few seconds.

To use the real server, copy `.env.example` to `.env`, set `EXPO_PUBLIC_API_URL`, and restart with `npx expo start --clear`. Sign in with a phone number that AMAK added as a partner owner (Admin → Partners → New partner) or that an owner added in Team.

**Signing in:** by phone (WhatsApp code) or by email and password. Email sign-in is set up in the app under **More → Email sign-in**; if someone forgets their password, they sign in by phone and confirm the change there with a WhatsApp code.

**Test partners (development):** after the backend's `npm run db:seed`, these owners sign in by phone with code **1234** (no WhatsApp message is sent) or by email with password **12345678**. The sign-in screen lists them, so you can tap one to fill in the details.

| Partner | Type | Number | Email |
|---|---|---|---|
| LubeExpress | oil change shop | 50 111 01 01 | lubeexpress@partner.test |
| Usta Garage | mechanic shop | 50 111 01 02 | ustagarage@partner.test |
| Shine Car Spa | car wash | 50 111 01 03 | shine@partner.test |
| Baku Tow Service | tow (go on duty to get offers) | 50 111 01 04 | bakutow@partner.test |
| SafeRide Drivers | designated driver (go on duty) | 50 111 01 05 | saferide@partner.test |

## Still to do

- **Location on phones:** `npx expo install expo-location` and use it in `currentPosition()` (`src/store.js`). The web version already uses the browser's location. Tracking while the app is in the background also needs `expo-location`'s background mode.
- **Push notifications** for new bookings and job offers (`expo-notifications`, register with `POST /me/devices` and `app: 'partner'`). Until then, the app checks for new jobs every 20 s and for offers every 4–5 s while open.
- **Suggest another time** for a booking request: not in the API yet, so for now shops confirm or cancel.
- Translations: the interface is English; service and package names already follow the chosen language.
