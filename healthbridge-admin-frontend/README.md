# HealthBridge Admin Frontend

A standalone responsive admin dashboard matching the supplied HealthBridge screenshots.

## Run
Open `index.html` directly in a modern browser, or serve this folder:
```bash
python3 -m http.server 8000
```
Then visit http://localhost:8000.

## Included
- Overview dashboard
- Editable bed types, capacity and daily price ranges
- Add/edit/remove instruments
- Add/edit/remove insurance providers and coverage details
- Ambulance type, base fare and fleet availability management
- Patient directory with filters and double-click patient detail view
- Responsive sidebar and dark mode

## Note
This is a frontend prototype. Changes are held in browser memory and reset on refresh. Connect the forms and data models to your backend/API/database for persistent, real hospital data. The included sample patient records are illustrative, not real patient information.
