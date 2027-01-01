# Indian used electronics sales

None of the individual listings below confirms the final amount paid for a specific used item. Keep these examples out of verified sale prices.

## What the seller confirmed

Budli marks each of these units as sold. The product pages display prices, but they do not say how much the buyer paid at checkout or when the sale closed.

| Item | Price on page | Limit |
| --- | ---: | --- |
| [Apple AirPods, 2nd generation](https://buy.budli.in/products/airpods-2nd-gen-a1602) | ₹999 | The earbuds failed to charge or connect. They cannot stand in for a working pair. |
| [Apple iPhone XR, 128 GB](https://buy.budli.in/products/used-iphone-xr-128gb) | ₹10,999 | The store price does not establish what the previous owner received. |
| [iPad Air with Logitech Ultrathin Keyboard](https://buy.budli.in/products/used-apple-ipad-air-wi-fi-cellular-with-logitech-keyboard?_fid=a4381529d&_pos=8&_ss=c) | ₹4,499 | The price covers the bundle. The keyboard has no separate price. |

## Other sources checked

[ResaleValue’s iPhone 13 page](https://resalevalue.in/prices/iphone-13) says Vingo keeps final prices private, even for listings marked sold. [DiemX’s iPhone chart](https://diemx.in/blogs/iphone-exchange-value-chart-india-2026/) gives estimated exchange values. [WiredNexus’s Keychron V6 Max history](https://wirednexus.in/products/keychron-v6-max-mechanical-keyboard-wireless-red-switches) tracks shop prices for new keyboards.

A useful record would show the model, condition, sale date and final amount in rupees on a completed order or payout statement. Keep buyer payments and seller payouts separate. Omit personal details and device serial numbers.

## What Cashify reported

Cashify published [2024 seller brackets](https://s3n.cashify.in/imageLibrary/Whitepaper_2025_0858d49f7d0d.pdf#page=15) and [January–June 2025 seller brackets](https://s3n.cashify.in/imageLibrary/Whitepaper_2025_0858d49f7d0d.pdf#page=16). Each column lists three leading models per bracket. We used the seller column only. A row means a model appeared in that bracket. A model can appear twice in the same period. Storage and condition are not specified per entry.

The [following report](https://s3n.cashify.in/imageLibrary/Whitepaper_2026_2bd6b3a9ada7.pdf#page=10) identifies the highest bucket as above ₹60,000. It reports market shares by bracket. Those shares cannot tell us how many sales each model had. The Galaxy S22 and Galaxy S24 Ultra names in the app omit the 5G suffix. The app shows the original ranges for six matching phone models in Market prices and sources. No price in the current quote uses this table.

We excluded [Budli sell requests](https://budli.in/how-people-in-india-sell-old-phones/) because an order can stop before payment. The [KumarXAI dataset](https://huggingface.co/datasets/KumarXAI/used-smartphone-price-3000) labels its 3,000 rows as synthetic.

## Reproduce the historical experiment

Run from the repository root with uv installed.

```sh
uv run --with catboost==1.2.10 --python 3.12 python backend/train-buyback.py
npm test
```

The experiment predicts the position of a published price bracket on a scale of zero to six. It uses model family, generation, edition and reporting period. The bands have different widths, so errors in band positions cannot be converted into a rupee error. No synthetic transactions or bracket midpoints enter training.

We fitted on 21 chart entries from 2024 and tested on 21 later entries. The model missed by 1.619 bands on average, compared with 1.714 using the previous median for each model or the overall median for new models. It hit 3 brackets exactly and was within one bracket on 11. The sample is too small and selective to show a reliable improvement. The period field only varies in the final fit.

After testing, the script fits all 42 entries across 25 models and writes the local model to ignored imports/buyback-bands.cbm. The evaluation report and the portable CatBoost model in models/offline-buyback.json are committed. Training checks that the exported model reproduces all fitted predictions. The trained model stays offline. No chart entry is eligible for the sales database, the OLX asking-price training set or current confidence scores.
