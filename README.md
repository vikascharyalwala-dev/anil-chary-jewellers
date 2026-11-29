# A. Anil Chary Jewellers — website

Static website for A. Anil Chary Jewellers, Begum Bazar, Hyderabad.

- `index.html` – the whole site (HTML, CSS and JavaScript in one file)
- `images/` – banners, products, categories, collections, premium and model photos

## Gold rate
Open `index.html` and edit the `HYD` line at the top of the script with the morning Hyderabad rate
(Rs per gram) and the matching `BASE_SPOT` values. The site then moves the rate live every 2 minutes
using the free gold-api.com feed.

## Deploy
Plain static site – no build step. On Vercel: Framework preset **Other**, no build command, output directory `.` (root).
