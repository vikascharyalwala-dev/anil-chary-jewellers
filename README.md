# A. Anil Chary Jewellers — website

Live site: https://anil-chary-jewellers.vercel.app
Gold & ornaments maker · 15-7-131/2, Begum Bazar, Bhagavan Gunj, Beside Mahesh Bank, 117, Afzal Gunj, Hyderabad, Telangana 500012.

## Project structure

```
index.html                     page structure (HTML)
css/style.css                  all styling — maroon & gold theme, responsive layout
js/main.js                     all behaviour — slider, filters, wishlist, live rates, calculator
data/rates.json                today's Hyderabad rate (updated every morning)
images/                        banners, products, categories, collections, premium, models
scripts/update_rates.py        Python: fetches today's Hyderabad rate → data/rates.json
tests/test_update_rates.py     Python tests for the rate script
.github/workflows/update-rates.yml   runs the Python script daily at 9:30 am IST
vercel.json / .vercelignore    Vercel hosting settings
```

Plain static site — no build step and no npm packages.

## How the gold rate works

1. **Every 5 seconds** (only while the page is on screen) `js/main.js` reads the **dP Gold (dpgold.com) bullion feed**:
   24K = "GOLD IMPORTED 999" (Rs per gram), silver = "SILVER 1 KG Bar" (Rs per kg ÷ 1000).
   22K and 18K are worked out by purity (`PURITY` in `js/main.js`: 91.6% and 75%).
   Each rate box also shows dP Gold's day low – high.
2. **Backup:** if dP Gold can't be reached, the site uses `data/rates.json` moved by the world
   spot price from gold-api.com. GitHub Actions refreshes that file every morning at 9:30 am IST
   with `scripts/update_rates.py` (dP Gold first, goodreturns.in as a second choice).

If the morning fetch fails, the script leaves the old rate in place (check the **Actions** tab).

### Set the rate by hand

```bash
python scripts/update_rates.py --g24 12786 --g22 11720 --g18 9589 --silver 170
git add data/rates.json && git commit -m "Update rates" && git push
```

Or run the workflow from GitHub → **Actions → Update Hyderabad gold rate → Run workflow**.

## Edit products

Product lists are at the top of `js/main.js`:

- `ITEMS` — trending / traditional designs (photos in `images/products/product01.jpg` …)
- `PREM` — Premium Edit (photos in `images/premium/premium01.jpg` …)
- `LOOKS` — "Wear it your way" lookbook (photos in `images/models/`)

**After replacing a photo with the same file name**, change `IMG_V` near the top of `js/main.js`
(e.g. to today's date) so visitors' browsers load the new photo instead of an old saved copy.

Weights are typical examples; prices shown are metal value at the live rate (making charges and GST extra).

## Run locally

```bash
python -m http.server 8000      # then open http://localhost:8000
python -m unittest discover tests
```

## Deploy

Every push to `main` deploys automatically on Vercel (project `anil-chary-jewellers`).
