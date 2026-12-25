# Asia Family Vacation Planner

A collaborative planning app for extended family trips to Asia. Share one link with every family so they can submit their:

**Live App:** https://asia-family-trip-planner-300008154743.us-west1.run.app

- **Family size & children's ages**
- **Travel timeline & availability** (with an automatic schedule overlap chart!)
- **Preferred destinations & must-do activities**
- **Travel & mobility restrictions** (rental car/private driver, stroller-friendly, step-free access, flights, dietary allergies)
- **Kids & accommodation requirements** (bathtub required, crib, high chair, washer/dryer, full kitchen, Airbnb/whole home vs. hotel)
- **Privacy choice** (share with the family group or keep private)

## Organizer Dashboard

Once signed in with Google, view:
- Summary KPIs (total travelers, kids, families needing a bathtub, car/driver, or Airbnb/whole home)
- Contiguous **best overlap window** across responding families
- Ranked destination and activity votes
- Filterable family cards (`Needs Bathtub`, `Needs Car/Driver`, `Airbnb / Whole Home`, `Stroller / Step-free`, `Dietary Needs`)
- **Export CSV** and **Print / PDF** summary

## Local Development

```bash
npm install
npm run build
npm start
```

Runs on `http://localhost:8080` (or the `PORT` environment variable).

## Tech Stack

- React 19, TypeScript, Vite, Tailwind CSS
- Express static server (`server.js`)
- Firebase Authentication (Google Sign-In) & Cloud Firestore
- Deployed on Google Cloud Run
