# SultanR Web

Installable web app (PWA) for Sultan Tracker vehicles. It does the same job as the Android app (`com.forbittechnology.sultanr`) for iPhone, iPad, desktop and laptop users.

You sign in with a vehicle code and password. The app then gives you:

- **Live:** a Google Map that updates from Firebase `devices/{id}/geo`. It has an instrument cluster (speed, odometer, ignition, charging and fuel-line lamps, battery, signal), a traffic layer, map types, a follow-vehicle toggle, an editable geofence, the current address, directions, Street View and a call-driver button.
- **Reports:**
  - Daily report: trips, hourly distance and chart, and fuel.
  - Monthly report: per-day rows, with Excel and PDF export.
  - Speed report: timeline and frequency.
  - Route replays for a trip, an hour, a whole day or a date range, with a speedometer, 1–16× speed and seeking.
- **Alerts:** a list, single delete and multi-select delete.
- **Settings:** English or বাংলা, install app, support numbers and sign out.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

The service worker is only active in production builds:

```bash
npm run build && npm start
```

### Environment

See `.env.example` for every variable.

- `SULTAN_API_TOKEN`, `SESSION_SECRET` and `LOCATIONIQ_KEY` are **server-only**. The browser never sees the API token: every API call goes through `/api/sultan/*`. That proxy adds the token and only allows the endpoints the app uses, for the signed-in vehicle.
- The Google Maps key must allow your site's referrer. Add `http://localhost:3000/*` for local development, and your production domain when you deploy.
- Live tracking needs `NEXT_PUBLIC_FIREBASE_DATABASE_URL`, and Realtime Database rules that allow reading `devices/{id}/geo`. The Android app has the same requirement.

## How it maps to the Android app

| Web | Android |
|---|---|
| `src/app/(app)/page.tsx`, `hooks/useLiveTrack.ts`, `components/Cluster.tsx` | `ui/map/MapActivity` |
| `src/app/(app)/playback`, `components/RoutePlayback.tsx` | `TripAnimActivity`, `DailyTravelReport`, `DateRangeReport` |
| `src/app/(app)/reports/daily` | `ui/daily_report/*` |
| `src/app/(app)/reports/monthly`, `lib/exportMonthly.ts` | `ui/monthly_report/*`, `ExcelExporter`, `PdfExporter` |
| `src/app/(app)/reports/speed` | `ui/speed_report/*` |
| `src/app/(app)/alerts` | `ui/alert/*` |

The API has a few quirks the port keeps:

- Request months are 0-based.
- Trip start and end times are sent in Gson's default date format, in Dhaka time.
- A vehicle counts as "running" when its last activity was 30 seconds ago or less.
- Times are shown in `Asia/Dhaka`.

## Installing

- **iPhone / iPad:** open the site in Safari, tap Share, then Add to Home Screen. The app shows this hint once.
- **Chrome / Edge on desktop:** use the install icon in the address bar, or Settings → Install app.

## Not included yet

- **Push notifications.** Android subscribes each vehicle to an FCM topic. On the web this needs a VAPID key (already in `.env.local`), a Firebase service account on the server to subscribe tokens to the topic, and a messaging service worker. Web push only works on iOS 16.4+ once the app is installed to the Home Screen.
