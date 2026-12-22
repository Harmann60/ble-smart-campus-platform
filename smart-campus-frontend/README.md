# Identa frontend

Use Node 20.19+ or 22.12+ and run these commands in `smart-campus-frontend`.

```sh
npm ci
npm run dev
```

The dashboard opens at `/dashboard`. Set `VITE_API_URL` to the Express server origin if it differs from `http://localhost:5000`. To run the server locally, install its dependencies and run `npm start` in `../smart-campus-backend`. Use test data only. The current backend has a demonstration login and does not authenticate users.

## Dashboard data

- When all four feeds fail on first load, the dashboard offers a retry and links to services. No records are fabricated. A refresh failure preserves the last successful values and displays a warning.
- The student count includes distinct students in saved rosters for the selected period. Attendance divides present records by all roster entries. Late records are separate from present records. Days without records appear as gaps.
- The chart compares consecutive 7, 14 or 30 day periods. Focus a point or hover over it to compare values.
- Library loans count issued books. BLE detections cover the server's one-hour radar window. The canteen page summarizes payments within the latest 50 NFC scans.
- The library lists current loans and due dates from transactions. The quiz API still returns demo results.

## Navigation and motion

Press Ctrl or Command + K to find a page. Use the account menu to choose a theme or sign out. GSAP animates page entries and chart transitions. Lenis shares its animation clock and leaves touch scrolling and dialog content native. Reduced motion disables both.

## Checks

```sh
node --test
npm run lint
npm run build
```
