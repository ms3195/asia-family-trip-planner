# Asia Family Vacation Planner

A collaborative planning app for extended family trips to Asia. **No accounts required for family members** — share a unique invite link or invite code so everyone can submit their:

**Live App:** https://asia-family-trip.cloud.run (also at https://asia-family-trip-planner-300008154743.us-west1.run.app)

- **Family size & children's ages**
- **Overall travel timeline & blackout dates**
- **Specific dates needed by location** (e.g., *"Must be in Taiwan June 14 – June 20"*)
- **Things they want to do** (activities & wish list notes)
- **Travel & mobility restrictions** (rental car / private driver, stroller-friendly, step-free access, flights, car seats)
- **Kids & accommodation requirements** (bathtub required, crib, high chair, washer/dryer, full kitchen, Airbnb / whole home vs. hotel)

## Organizer Controls (No Connected Accounts)

Click **Set up Organizer** (first time) or **Organizer** to sign in with a **username/email and password** (salted `scrypt` hash, stored server-side). From **Trip Settings**, you can:
- Customize or regenerate the **family invite code**
- Copy the **unique invite link** (`/?code=...`) to share directly with family
- Edit the trip title, target window, welcome message, and RSVP deadline
- Edit or remove any family's response

## Responses Dashboard

- Summary KPIs (travelers, kids, bathtub needs, car/driver needs, Airbnb preference, best overlap window)
- **Specific Dates Needed by Location** grouped across all families with overlap windows
- **Schedule Overlap Timeline** with location constraint markers
- Activity rankings, filter chips, **Export CSV**, and **Print / PDF** view

## Local Development

```bash
npm install
npm run build
npm start
```

Runs on `http://localhost:8080` (or the `PORT` environment variable).
