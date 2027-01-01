# Wealthora

Open [the local site](http://127.0.0.1:4173) after running `npm start` from this directory. Use Node.js 24 or newer. For a fresh install run `npm ci` first. Run `npm test` to test the calculator, the actual language model, offline rules, input checks and local database.

The homepage and sample calculator also work by opening index.html. That mode skips the trained models and local market records. The loading screen waits for styles and the first rendered frames. On a slow connection it offers a reload after 20 seconds. The language model loads on the first request with damage notes.

## Releasing changes

Start each change on a fresh branch from main. Push the branch and open a pull request. The verify check runs tests and builds the static assets without publishing. Obtain the owner’s explicit approval before merging into main or deploying manually. Only main is enabled for automatic Vercel deployments. Price refreshes run separately and do not deploy code.

The OLX feed reader requires curl on the refresh machine. Run `node tools/check-olx.mjs` to test three public listing pages without writing prices. Add `--all` to check all configured OLX feeds. A page with no matching items cannot replace previous prices. A failed request never extends a price’s lifetime.

## Indian accessory prices

Run `node backend/refresh.mjs --accessories --force` for the M185, K380 and PowerCore OLX searches, TechEnclave guides and Sparexo reference. This updates the local database only. Use the category and source filters in the price guide to inspect the rows.

Only live TechEnclave asking prices with matching models or supported accessory specifications can contribute to the resale median. The guide also shows a few devices outside the quotation catalogue. OLX listings are counted once by listing ID across searches. Three distinct exact matches are required for a used-price median. The two closed TechEnclave ads appear as dated examples in device results only. The Sparexo Series 3 open-box price is a separate reference and expires at the earlier of the offer deadline or two days after retrieval. These examples never replace a used-device quote.

### Scheduled resale collection

TechEnclave currently refuses unsigned hosted requests. See [cloud identity and verification](docs/techenclave.md) for setup, limits and the separate Supabase check. A successful Sparexo refresh does not establish TechEnclave access.

The cloud schedule runs at 07:11 and 19:11 India time (01:41 and 13:41 UTC). GitHub Actions may start late. Once deployed, the schedule runs with the laptop off. It uses standard [GitHub Actions runners](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) in this public repository and the existing [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) within its limits for personal, non-commercial use. GitHub can [disable schedules after 60 days of inactivity](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

GitHub-hosted machines received HTTP 403 from both sources. The cloud job asks Wealthora's Vercel function in Mumbai to read only the ten configured public pages. The function verifies a short-lived GitHub identity for this repository's main price workflow. It accepts no source URL or credentials from a visitor. The domain in backend/cloud-auth.mjs and repository identifiers must match the production project. Only the separate GitHub publishing job has the Supabase write token.

After an approved deployment, run the main price workflow with both cloud and dry_run selected. Check the real source counts before relying on the schedule. A branch cloud run checks the GitHub signature and uses sample prices, so it cannot confirm access from Vercel. Run cloud alone on main to publish. Compare the checked times in market_prices with the workflow start and allow up to 15 minutes for the site cache.

If a site blocks public reads or has no matches, old observations keep their expiry. A missing source raises a workflow warning and two empty sources fail the cloud run. The other scheduled price run remains independent. The optional Mac collector can stay enabled during verification. Supabase keeps the newest observations per feed.

#### Optional Mac fallback

The Mac needs Node 24.2+ and a GitHub CLI login with permission to run workflows for Beezsy-del/wealthora. The Supabase write key stays in GitHub. Workflow inputs and prices are public. Never send customer data.

- Run `node backend/resale-sync.mjs` to check both sources locally without sending anything.
- After approval and merge, run `node tools/resale-schedule.mjs --install` once on the Mac from the updated main branch. This starts collection immediately and at 08:05 and 20:05 local time. The site can be closed. Repeat installation after changing the reader, as it uses a standalone copy under ~/Library/Application Support/Wealthora/resale.
- The Mac needs an active login, internet and GitHub access. Missed sleep intervals run on wake. Check `~/Library/Logs/com.wealthora.resale.log` and GitHub Actions for results. Use `node tools/resale-schedule.mjs --remove` to stop it.
- GitHub validates the feed, device, amount and time, builds the vectors and publishes only from main. Empty feeds keep their previous expiry. The regular workflow warns when either source has no new price for 30 hours. A missing match can also mean no current offers.
- For a test on a pushed fix branch, `node backend/resale-sync.mjs --verify-branch` sends fresh public matches to that branch with database writes disabled.

## Choosing a route

The main comparison starts with a device and its condition. Explore parts opens the same journey with recovery selected. Step 2 carries the highlighted estimate through to Step 3. Phone resale shows phone buyers. Accessory resale provides a message to copy because the directory has no verified accessory resale outlets. Recycling shows drop-offs. Parts recovery separates buyer enquiries from drop-off options. Switching routes rebuilds the checklist. Returning to the same route keeps progress. The app never sends a buyer message.

Run `node tools/journey-check.mjs` and `node tools/privacy-check.mjs` with the local server running and Chrome installed.

## Device previews

Choose a device on the homepage and select **Compare values**. The selected device moves into Step 1 with the homepage ribbons. Reduced motion skips the transition. Use the age slider for half-year steps or enter an exact age. Select a condition, then tap optional fault suggestions to add or remove them from your notes. The progress bar tracks required details.

For accessories, a brand selection shows a labelled example until you choose the model. **Inspect** opens a larger view. Drag or use the arrow keys to turn the device, use + or − to zoom, and press Escape to return to the form. Browsers without WebGL show a fixed view with zoom. The drawings are illustrative and do not identify a device or affect its price.

**Other tech** asks for an item type instead of a brand and model. Choose **Something else** to enter a name. A generic circuit board represents unknown items. The local quote API receives a recognised category name or “Unspecified”. For storage, hubs, chargers and cables, the form shows which comparison is selected. The price guide lists the asking prices and recycling rates separately. Run `node backend/refresh.mjs --other --force` for a targeted update of these listings and the shared recycling catalogues.

## Handover and locations

Read [Privacy at handover](docs/privacy.md) before using the demo with another person. The form sends only recognised names and fault signals to the local quote API. Custom text stays in the tab. The direct API still accepts raw notes for local tests. Do not put personal data in requests or market searches.

After checking a value, open the chosen plan. Mark each task done or jump between tasks using the progress bar. The second tab shows buyers or recycling options. Battery warnings hide store directions and show safety advice. **Save my plan** downloads a local text file. It makes no booking.

The offline directory in handover.js uses official listings for [New BEL Road](https://store.croma.com/croma-new-bel-road-electronics-retail-and-repair-shop-mathikere-bengaluru-263681/Contact-Us), [Yeshwanthpur](https://store.croma.com/croma-bangalore-yeshwanthpur-electronics-retail-and-repair-shop-yeshwantpur-bengaluru-343185/Home), [Mantri Mall](https://www.cashify.in/offline-stores/cashify-store-mantri-mall-in-bengaluru) and [Sahakar Nagar](https://www.cashify.in/offline-stores/cashify-store-sahakar-nagar-in-bengaluru). Call to confirm acceptance. Cashify appears for phones only. [Croma describes its collection programme here](https://www.croma.com/lp-croma-e-waste).

Step 3 loads Google Maps only after you press **Load Google Maps**. Closing the map or leaving the step unloads it. Branch addresses are static. The optional distance check runs in the browser. Wealthora passes only the store coordinates to the map and directions links. Google handles map requests. Store details and phone numbers remain available when the map cannot load.

Parts & metals reads the current local `/api/market` index each time it opens. It prices intact items by count, graded boards by weight and sorted metals by weight. These are separate transactions. Board and metal references from MetalMandi and IBJA do not increase a device quote. The [Zolopik enquiry](https://zolopik.com/services/sell-e-waste-online/) opens an external site. Confirm minimum quantities, fees and acceptance with the buyer.

## Local Indian market index

Start the server with `npm start`. Open **Price guide** to browse prices or search across categories. Search for “phone circuit board”, “desktop processor”, “Apple mouse” or “silver”. Links open the source website. Every row shows when Wealthora checked the page. A check date is not necessarily the date a seller changed their price.

On startup and hourly the server checks which pages are due. Successful pages are due after 12 hours. Failed reads retry after an hour. To fetch all sources now run `npm run refresh`. The refresh uses public pages and needs internet access. Install Google Chrome for the two pages that build their tables in JavaScript. The refresh opens a temporary headless browser with its own profile. Quoting and searching use the local index. To skip scheduled network reads run `WEALTHORA_OFFLINE=1 npm start`.

### What is in the database

The SQLite file wealthora.sqlite is generated locally and excluded from Git. It contains a current price index, an observation history, a refresh log and optional manually imported sales and rates. Each price record has a source URL, rupee value or range, unit, category, source type and timestamp. A successful page update replaces its previous index rows in one transaction and records the observations in price_history. A failed page or empty parser result retains previous data until expiry. Marketplaces change layout and listings may disappear between checks.

BGE Small converts each record into 384 numbers representing its meaning. SQLite stores those vectors beside the prices. Search compares the query vector with each normalized vector using a dot product, which here measures cosine similarity. This exact search is suitable for a small local index. It runs in memory and returns the eight closest records. Device checks limit results to the relevant category and metals. The brand and model must match before a public price can become the resale reference. Neither searches, damage descriptions nor personal contact details enter the price index or leave the computer during a check.

- [Cashify](https://www.cashify.in/sell-old-mobile-phone/used-apple-iphone-13-4-gb-128-gb) and [Budli](https://budli.in/sell-used-othergadgets/apple/apple-magic-mouse/) provide maximum buyback prices. Phone quotes use a listed memory and storage variant, shown in the results. The final offer depends on inspection.
- [OLX India](https://www.olx.in/en-in/accessories_c1457/q-mi-powerbank) provides asking prices. An exact model with at least three distinct matching listing URLs can use their median. Smaller sets are shown only for comparison. Listing titles cannot confirm authenticity, condition or completed sales.
- [ReTech India](https://retechindia.in/) supplies per-piece estimates. Earphones are an approximate reference for earbuds. [HakimiEco](https://www.hakimieco.in/) publishes regional ranges for Pune. The guide shows these separately. A midpoint is used for fallback ranges and the screen shows the bounds.
- [MetalMandi](https://www.metalmandi.in/scrap-rate) supplies New Delhi scrap prices for circuit boards, battery types, copper and aluminium grades per kilogram. [IBJA](https://ibjarates.com/) provides dated Indian gold and silver closing rates per 10 grams and kilogram respectively. The calculator converts these to rupees per gram. Bulk component rates are never added to the whole-device payout. Gold content, lithium value, processing cost and recovery percentages still include assumptions. Silver is a guide reference only.
- Metals, components and asks expire after 48 hours without a successful check. Other quotes expire after seven days. Dated bullion records also expire seven days after publication. GET /api/market returns current records without their vectors. POST /api/search accepts a JSON object with a query string of 1 to 90 characters.

### Board recovery

Choose Parts & metals from the homepage or device form, or switch to it in the results. The WebGL preview separates phones, keyboards, mice, earbuds, power banks and all eight listed Other tech designs. A custom entry uses a generic board. Board layouts and highlighted metal locations illustrate the parts. They are not exact diagrams for servicing a device.

The local quote uses only unexpired prices. The [smartphone study](https://www.sciencedirect.com/science/article/pii/S0921344925006184) reports typical amounts of 4 mg gold, 19 mg silver and about 5.2 g copper. Keyboard and mouse examples assume boards weighing 10 g and 8 g. [Table 5 of the computing equipment guidance](https://api.globalewaste.org/publications/file/226/Guidelines-on-Environmentally-Sound-Material-Recovery-and-Recycling-of-End-of-Life-Computing-Equipment.pdf) gives 70 mg gold and 700 mg silver per kg for both. The [20% copper figure](https://www.mdpi.com/2075-163X/16/5/513) is a general board estimate. The amount in any specific unit is unknown.

The buyer method subtracts fees from one mobile motherboard price. The share method multiplies the value of the three metals by the user's share, then deducts fees. The starting 40% share and zero fees are editable examples. A negative result means a cost. Neither method includes a payment for individual chips or adds a board price to a whole-device quote.

Use `node backend/refresh.mjs --recovery --force` to refresh the recovery feeds and Galaxy S24 Ultra comparison. ReTech prices for mixed boards, copper windings, bare copper wire and lithium-ion packs are per kilogram. The calculator uses an editable 10 g example for one selected grade. The grade must match what a recycler accepts. Never weigh the entire item as one material. For these accessories the gold, silver and copper controls display per-gram prices only. The microSD comparison uses the bulk proxy below.

### Calculation order

Eligible imported sales take priority. Next come model-specific buyback limits or supported asking-price medians. These already describe used products, so another age discount is skipped. If none qualify, the sample age calculation applies outside Other tech. The damage deduction is separate in every case. The price guide distinguishes estimates from published references. A metal recovery example remains separate from a recycler's listed whole-device price. No actual device assays or verified transaction feed are included.

### Other tech comparisons

All eight listed types use the local index. [OLX India](https://www.olx.in/en-in/computer-accessories_c1515/q-64gb-pendrive) supplies asking prices. The importer filters titles and removes overlapping listing IDs. The quote uses at least three comparable ads, grouped by the selected storage size, charger wattage, cable type or hub type where applicable. USB receivers use Wi-Fi adapters as a reference and controllers use gamepads. Accessories can vary widely in quality and brand. The median describes advertised prices and does not establish a completed sale.

[ReTech India](https://retechindia.in/) supplies per-item recycling references for seven types. Memory cards use the [MetalMandi](https://www.metalmandi.in/scrap-rate) New Delhi e-waste rate per kilogram multiplied by a [0.25 g microSD example](https://www.samsung.com/ca/memory-storage/memory-card/memory-card-pro-endurance-64gb-mb-mj64ka-am/) and divided by 1,000. The results label this as a bulk estimate. A recycler might pay nothing for one card.

The extra API field `spec` uses a string. Examples include `"64"` for 64 GB, `"1024"` for 1 TB, `"25"` for 25 W, `"basic"` or `"multi"` for hubs and `"standard"` or `"apple"` for cables. Defaults are shown in the form. To import completed sales for a specific comparison, use the form item name followed by the displayed comparison, for example `Pen drive (USB flash drive) · 64 GB`. Use brand `Unspecified`. The app can show one side of the comparison when the other has expired. Unknown custom items are left for review, while recognised entries such as Wi-Fi router, USB microphone and webcam use their own indexed prices.

## How quotes work

The browser posts only the device fields to `/api/quote`. A typical request is

```json
{"kind":"keyboard","brand":"Logitech","model":"K380","age":2,"condition":"Working","notes":"keys sometimes fail"}
```

- Use phone, keyboard, mouse, earbuds, power or other. Age is in years from 0 to 15. Conditions are Working, Damaged and Battery risk. Notes are optional in the form. Send an empty string for no notes.
- A battery warning, a damaged power bank or an unsafe classification stops pricing. This is a precaution. Text detection can miss hazards or flag harmless notes. Follow [battery handling guidance](https://www.epa.gov/recycle/used-lithium-ion-batteries) and contact a qualified recycler. Check the [Indian battery portal](https://eprbattery.cpcb.gov.in/) and [e-waste portal](https://eprewaste.cpcb.gov.in/). The [guide to keyboards and mice](https://recycleyourelectricals.org.uk/how-to-recycle-electronics/what-electronics-can-be-recycled/recycle-gaming-equipment/) gives reuse examples.
- For supported categories the server takes the median of up to 51 recent matching sales when it has at least 3. It matches the brand, model and category within 3 months of age and 30 days of sale.
- Outside Other tech, without enough sales or public price evidence it uses the sample price in pricing.js or a category default. Accessories use sample yearly depreciation. Phones mix 80% of the sample age rule with 20% of a learned trend. The phone model was trained on normalized scores from 91 to 1,094 days of use. Price tiers and converting score differences to multipliers are demo assumptions. After year three the model contribution decays at the same annual rate as the sample rule.
- Cosmetic wear takes 15% off, wear affecting use 30%, control or audio faults 50%, missing essential parts 65%, and severe damage 80%. Selecting Damaged takes at least 70% off. Only the largest deduction applies. These percentages are assumptions. The language model classifies notes and cannot generate a price.
- The recovery example sums grams times rupees per gram, then assumes 80% recovery and deducts 40% for costs. The homepage tour explains the checks that affect resale and recovery without assigning prices to individual phone parts. Weights, costs and default rates are illustrative. The [metal dataset](https://www.kaggle.com/datasets/abhaynb/precious-metal-content-in-e-waste) had conflicting rows for the same item. The [electronics listings](https://www.kaggle.com/datasets/manishkc06/electronics-product-pricing-dataset) mix conditions and currencies. Neither was used as verified Indian market data.

## Bringing in real observations

The optional sales and rate import tables start empty. Public sources refresh separately. Keep private imports inside the ignored imports folder. Use only authorized working-device sale records with no personal details. Each source_id must identify a unique transaction. Rates use INR per gram. Use the observation date in UTC. The following is a format example with invented values.

```json
{
  "sales":[{"source_id":"example-1","kind":"phone","brand":"Apple","model":"iPhone 14","age_months":24,"inr":15000,"observed_on":"2026-01-01"}],
  "rates":[{"metal":"copper","inr_gram":0.85,"source":"example","observed_on":"2026-01-01"}]
}
```

Run `node backend/import.mjs imports/observations.json`. A duplicate sale ID or duplicate metal and day rolls back the batch. Rates older than seven days fall back to sample values. The importer supports gold, copper, aluminium and lithium. The server does not save quotes. The final step lets users download their checklist and store details as a text file.

## Reproducing training

Run `sh backend/download.sh` to download both pinned encoders, then `npm run train`. The selected BGE files are already present for inference. The [BGE Small English model](https://huggingface.co/BAAI/bge-small-en-v1.5) uses the MIT license. [MiniLM](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) uses Apache 2.0. The script uses quantized versions from Xenova, which store the weights in fewer bits. It trains a classifier on top of each frozen text encoder using 48 hand-written English phrases. The model comparison uses 24 more examples and gives battery warnings extra weight. BGE got 23 right and MiniLM got 21. BGE got 19 of 20 on a separate small test. These are raw classifier results before the rules and confidence checks. Real customer accuracy is unknown.

Download the [used device ZIP](https://www.kaggle.com/datasets/ahsan81/used-handheld-device-data). In a Python environment with scikit-learn 1.10.0 and NumPy run `python3 backend/train.py /path/to/used-handheld-device-data.zip`. The script exports small monthly curves in backend/curves.json. On 691 held-out rows the average absolute error was 0.231 normalized units with age, 0.249 using new price alone and 0.441 for a constant median. This does not measure error in rupees. Restart the server after training.

## Hosting boundary

The Vercel build publishes only the assets listed in tools/build.mjs. The deployed API reads 384-dimensional price vectors from Supabase and caches them in read-only SQLite for up to 15 minutes. On connection failure it keeps the last working cache or loads the bundled public snapshot. The X-Market-Source header identifies the source. GitHub Actions checks most public pages twice daily. TechEnclave and Sparexo use the separate collector described above. Each successful feed replaces its old rows in one transaction. Failed feeds expire normally.

For a separate deployment, apply the migration in supabase/migrations after replacing WRITE_DIGEST with a SHA-256 digest of a fresh high-entropy token. Save the original token only as the GitHub Actions secret MARKET_WRITE_TOKEN. Set MARKET_URL and MARKET_KEY to the project URL and publishable key in both Actions variables and Vercel production settings. The web server has no publishing token. Supabase stores public prices only. Prices expire using the same checks as the local site. Run `node backend/export-market.mjs` after refreshing to generate backend/prices.json.gz. This excludes private imports, history and logs. Never commit the working SQLite files or customer data. This is a demonstration, not a collection or payment service.

### How the 3D previews work

In **Inspect**, drag sideways to see the back of an accessory. Select **Reset** to return to the starting view. Browsers without WebGL draw the same shapes as still images. Some reflections and surface details need WebGL.

The models are original illustrations. Visual references included [AirPods Pro](https://superhivemarket.com/products/airpods-pro-2-2024), [Galaxy Buds2 Pro](https://sketchfab.com/3d-models/galaxy-buds-2-pro-bora-purple-36cbd9fdd6744da09325f4d35d777ea9), [a mechanical keyboard](https://sketchfab.com/3d-models/computer-mechanical-keyboard-75d5e488a04d4571a7f8392b8378fbf4), [MX Master 3S](https://grabcad.com/library/logitech-mx-master-3s-1), [a compact adapter](https://grabcad.com/library/mini-usb-wifi-adapter-1), [a USB-C charger](https://grabcad.com/library/apple-eu-20w-usb-c-power-adapter-1), [a portable drive](https://www.turbosquid.com/3d-models/3d-model-samsung-t7-shield-ssd-hard-drive-2tb-2003257) and [a game controller](https://sketchfab.com/3d-models/dualsense-controller-86e26337a3a34239bd9b5b863e5ac393). Capacities and markings on generic items are examples.

The homepage renders the phone without downloading any accessory geometry. The build and local server split sculpts.js into seven lossless, independently cached binary files. Each file stores the changes in ten sample channels and uses gzip. Its filename changes whenever its contents change. Keep the files as binary data without an HTTP Content-Encoding header because the browser decodes them in model-loader.js.

The homepage prepares common shapes after the first frames. Variant shapes load on demand. A slow download leaves the last complete model visible. Direct file access and older browsers use the original sculpts.js on demand. With the local server running, use `node tools/preview-check.mjs` to check delayed transfers, quick switches and retry behavior.

To rebuild the shells after changing tools/sculpt.cpp, run these commands from the project folder. The normal site startup does not need a compiler.

```sh
c++ -std=c++17 -O3 tools/sculpt.cpp -o /tmp/wealthora-sculpt
/tmp/wealthora-sculpt > /tmp/wealthora-shells.js && cp /tmp/wealthora-shells.js sculpts.js
npm test
```


## Indian asking price model

The scheduled collector also searches OLX India for 17 phones at their reference capacities. Migration 002 saves the latest daily price per hashed OLX listing ID in India time. The private history excludes free text. The separate verified sales table starts empty and requires independent evidence before import. The public quote service reads live offers and the reviewed model snapshot. It cannot write sales or retrain from visitor inputs.

To rebuild from fresh local records and the current public Supabase feed, use Node 24 and uv. The raw extract and native model stay under the ignored imports directory.

```sh
mkdir -p imports
node backend/training-rows.mjs > imports/asks.json
uv run --with catboost==1.2.10 --python 3.12 python backend/train-asking.py
npm test
```

Training uses distinct listing IDs, at least five per product group. The test set reserves about one in five ads within each group by hashed ID. It measures unseen ads for known products in the same period. It cannot measure future prices or completed transactions. Other tech groups may span different brands. The model has no reliable age or condition labels.

Compare the model and median errors in backend/asking-model.json before publishing. The final fit uses all eligible ads and stores one prediction for each supported combination. Keep a copy of the report in private.asking_models under a unique version. Predictions expire after 30 days and need at least five matching current asks. A moderate confidence label requires five listings, a check within 24 hours and an upper quartile no more than 1.6 times the lower quartile. This label describes listing evidence only.

See [Indian used electronics sales](docs/verified-sales-research.md) for the separate historical buyback experiment and its limits.
