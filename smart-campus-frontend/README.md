# Identa

The dashboard opens at `/dashboard` with the simulation already running. All people, transactions, quiz scores and attendance records in demo mode are fictional. The browser needs no API server, account or physical ESP32.

Use Node 20.19+ or 22.12+ and run these commands in `smart-campus-frontend`.

```sh
npm ci
npm run dev
```

## Present the demo

- Click **Demo** in the top bar to pause. Use **Next event** to advance one step or **Paused** to resume. Reload to start over. Each tab has independent state.
- Every three seconds the simulator updates classroom readings and quiz responses. Payments and library events alternate. The dashboard and detail pages share the same records.
- Open **Classroom radar** to see signal strength and detections. Start a new session, change a student's status, save and open the matching roster in **Attendance logs**. The CSV export uses the displayed roster.
- The Library shows the simulated number of students inside and the remaining seats across the front (60 seats) and back (40 seats) study areas. The dashboard uses the same counts. Occupancy is independent of loans and only available in demo mode.
- Search the library logs by book, student or ID. Clearing a fine affects only this demo. The canteen summarizes the most recent 50 scans and excludes declined payments from revenue.
- Compare attendance over 7, 14 or 30 days. The chart counts present records across the selected rosters. Focus a point to compare values.
- Press Ctrl or Command + K to navigate. GSAP and Lenis respect reduced motion.

## Optional Express connection

Set `VITE_DEMO_MODE=false` and set `VITE_API_URL` to your server origin (default `http://localhost:5000`) before starting Vite or building. This disables the browser simulator. The existing server uses demo authentication and sample quiz results. Use test data only.

## Assets

The [SIT Pune entrance photograph](https://www.indiatoday.in/impact-feature/story/sit-pune-prepares-students-for-the-future-with-cutting-edge-programs-2352990-2023-03-29) is from India Today. The [Espressif mark](https://cdn.simpleicons.org/espressif) comes from Simple Icons. This is a student demonstration.

## Checks

```sh
node --test
npm run lint
npm run build
```
