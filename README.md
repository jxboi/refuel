# Spirit Fuel Rewards

A premium mobile-first coffee loyalty app inspired by a paper cafe stamp card. The product turns "buy 8, get 1 free" into a dark-mode digital passport with animated stamps, QR earning, reward redemption, cafe discovery, notifications, and a staff counter console.

## Run

```bash
npm install
npm run dev
```

The dev server defaults to `http://localhost:5173`.

## Test

```bash
npm run lint
npm run test
npm run build
```

## Architecture

- `src/App.tsx` contains the mobile app shell, customer screens, staff mode, motion layers, and reusable UI primitives.
- `src/state/rewardsReducer.ts` owns loyalty state transitions: stamp earning, full-card reward unlock, redemption, referral bonus, preferences, reset, and staff-issued stamps.
- `src/data/sampleData.ts` seeds realistic profile, cafe, purchase, reward, notification, and campaign data.
- `src/hooks/useLocalStorageReducer.ts` persists the reducer state to `localStorage` under `spirit-fuel-rewards-state-v1`.
- `src/state/rewardsReducer.test.ts` covers the main stamp, reward unlock, redemption, and staff issuing flows.

## Product Flows

- Customer onboarding uses the uploaded card image as the visual reference layer.
- Home shows fuel level, streak, active rewards, limited-time bonus stamps, and quick actions.
- Card shows the digital stamp passport, start date, redeem-by date, cycle, and animated stamp fill.
- Scan simulates QR/counter-code earning with loading, error, and success states. Valid demo codes are `SPIRIT-2026`, `FUEL-8842`, and `ALEX-QR`.
- Rewards supports locked, available, and redeemed rewards with redemption dates and codes.
- Staff mode issues stamps, confirms redemptions, and shows campaign stats.

The app is intentionally client-only for this build. A production backend would replace localStorage with authenticated APIs for member identity, stamp issuance, redemption validation, and audit logs.
