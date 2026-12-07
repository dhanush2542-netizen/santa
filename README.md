# 🎅 Secret Santa

A Christmas-themed Secret Santa site. Each person enters their name and private PIN to see who they are gifting. No database is needed.

## 1. Fill in participants.json

One entry per person:

```json
{ "name": "Priya", "pin": "161277", "assignment": "Meera", "wish": "Scented candles" }
```

- `pin`: that person's private PIN.
- `assignment`: who they are the Secret Santa for.
- `wish`: their own wishlist, shown to whoever is gifting them (optional).

The site refuses to work (and says why) if a name is missing or duplicated, someone is assigned to themselves, or someone gets more than one Secret Santa.

Event name, budget and date are in `public/config.js`.

## 2. Deploy to Vercel

Push this folder to a **private** GitHub repo (it contains everyone's PINs) and import it in Vercel, or run `npx vercel` from this folder. No settings are needed: `vercel.json` serves `public/` and the `api/` folder becomes the backend. `participants.json` is only read by the backend and is never sent to browsers.

After changing `participants.json`, push or redeploy.

## Run locally

Needs Node.js 18 or newer, with no packages to install.

```sh
npm start
```

Then open http://localhost:3000.
