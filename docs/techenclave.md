# TechEnclave cloud access

## What happened

The [hosted diagnostic](https://github.com/Beezsy-del/wealthora/actions/runs/53122679702) received a Cloudflare block page on the first public guide. There was no challenge header or retry time. The identical request from the development computer returned HTTP 200 with one match. Vercel saw HTTP 403 twice. These results locate the failure before price parsing. Only the site owner can confirm the exact rule. See [Cloudflare's 403 guide](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/4xx-client-error/error-403/).

The site offers [membership alerts](https://techenclave.com/t/new-marketplace-for-plus-and-pro-users-price-drop-alerts-new-listing-alerts/418674). Those alerts do not provide the public feed needed here. This branch implements [Web Bot Auth](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/) so the site can identify Wealthora by a verifiable signature. Registration and the site's decision to allow requests are separate. Neither is guaranteed. There is no IP rotation, browser impersonation or retry after refusal in a run.

## Cloud components

GitHub schedules the existing Vercel reader twice daily. A dedicated Ed25519 key on Vercel signs only public TechEnclave guide reads and the public directory response. No database write token is involved in collection. The GitHub publication job checks the exact listing URLs, prices, feeds and timestamps in Supabase after publication. A missing TechEnclave batch fails that check even if Sparexo succeeds. A newer concurrent observation will also fail exact verification, so inspect its timestamp before retrying.

[Vercel reserves the well-known path](https://vercel.com/docs/routing/rewrites). A [free Cloudflare Worker](https://developers.cloudflare.com/workers/platform/pricing/) serves only the public directory there. It reads the signed public response from a fixed Wealthora endpoint. It has no access to the signing key and cannot fetch listings. The Worker origin is the identity presented in the Signature-Agent header.

## Activation after approval

1. Choose the workers.dev subdomain in the owner's Cloudflare account. Set the Vercel production variable `WEALTHORA_BOT_ORIGIN` to `https://wealthora-price-index.<owner-subdomain>.workers.dev` without a trailing slash.
2. Generate a dedicated private key and store it as the sensitive production variable `WEALTHORA_BOT_KEY`. For a linked Vercel CLI project, pipe the key directly without displaying it or writing it to Git.

   ```sh
   openssl genpkey -algorithm ED25519 -outform DER | openssl base64 -A | vercel env add WEALTHORA_BOT_KEY production --sensitive
   ```

3. Deploy the approved Vercel commit and deploy the Worker from `bot-directory` using Wrangler. Check that the Worker serves `/.well-known/http-message-signatures-directory` over HTTPS without a redirect. Confirm the signature using Cloudflare's http-signature-directory validator. A missing key disables the directory. An invalid configuration leaves Sparexo independent.
4. In Cloudflare BotBase register WealthoraPriceIndex with Web Bot Auth using the full Worker directory URL. Disclose the public price comparison use, two daily runs and the repository link. Get permission from TechEnclave if needed. Respect refusals. If they decline, leave the source disabled and allow old quotes to expire.
5. Run the main price workflow with cloud and dry_run enabled. Confirm actual TechEnclave matches in the summary. Then use cloud alone and check the final Supabase verification. No Mac upload is needed. Never use the test key in production.

## Diagnostics

`node tools/check-bot.mjs` uses a disposable key with Cloudflare's test endpoint. HTTP 401 is expected for an unknown key. This does not establish enrollment or access. `node tools/check-techenclave.mjs` makes one unsigned diagnostic request to the public keyboard guide. It prints no cookies or response body. A branch workflow uses sample values and cannot prove live access.

## Suggested access request

We run Wealthora, a non-commercial Indian electronics price comparison demo. Our reader identifies itself as WealthoraPriceIndex/1.0 and uses public asking prices and links from nine price guides twice daily, with at least a second between pages. Our cloud requests currently return HTTP 403. Can you allow this limited access using Web Bot Auth, or provide an approved free feed? We will respect your rate limits and attribution requirements.
