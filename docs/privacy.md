# Privacy at handover

This demo compares prices and prepares instructions. It has no pickup orders, customer accounts, remote erase service or custody tracking. Checking a task does not verify that any device has been erased.

## Data use

- The pricing form sends only a category, recognised catalogue names, age, condition, optional specification and a general fault description to the pricing service. Free text stays in the tab. Unknown models lose exact price matching. Typed search terms go to the search API. Neither endpoint stores a request history. Vercel may record network and request metadata for hosted traffic. Supabase holds public prices and search vectors only. The hosted app queries this data on the server. It does not send device details, search terms or location to Supabase.
- The market database keeps public price evidence, its numeric search vectors, refresh logs and optional imported sales. Use only de-identified sales. The refresh process contacts fixed public URLs separately from the form.
- Google Maps is optional. Loading it shares network and browser information, the selected store and potentially cookies with Google. Location permission is separate. The browser can use external services to find a position. The app only calculates distances locally. External buyer and support links have their own privacy practices.
- Clear this session resets the tab. The user must delete saved plan files, synced copies and browser history separately. This app cannot control browser extensions, keyboards, screenshots or shared computer backups.

## Before accepting real devices

1. Give the owner a chance to back up, transfer sign-in methods and erase in private. Never collect passwords, unlock codes, one-time codes or backup keys. Pause if the owner cannot verify erasure. Do not view files to check.
2. A factory reset addresses local data. Cloud copies, managed devices, activation locks and damaged storage require separate checks. For failed devices, arrange witnessed specialist sanitization or destruction with the owner's explicit approval. A damaged battery requires specialist safety guidance first.
3. Confirm who will receive each device and whether parts may be reused. Issue a receipt. Document each transfer with a restricted-access reference. Keep unverified devices segregated and locked. Require proof of erasure or destruction before releasing storage for reuse.
4. Before operating a collection service, establish a specific privacy notice, lawful basis, incident response, contact for complaints, retention and deletion rules and written recycler obligations. Have Indian counsel review the actual business and applicable dates under the [Digital Personal Data Protection Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf). This technical review does not certify legal compliance.

## Device guidance

Use [Samsung reset instructions](https://www.samsung.com/in/support/mobile-devices/perform-a-factory-reset-on-samsung-galaxy-device/), [Samsung account removal](https://www.samsung.com/in/support/mobile-devices/remove-accounts-from-your-galaxy-phone-or-tablet/), [Samsung eSIM guidance](https://www.samsung.com/uk/support/mobile-devices/how-to-use-an-esim-with-your-galaxy-phone/), [Apple handover guidance](https://support.apple.com/en-in/109511) and [Android device protection](https://support.google.com/android/answer/9459346). For storage use [NIST media sanitization guidance](https://csrc.nist.gov/pubs/sp/800/88/r2/final). Menu names and supported erase methods vary by model and software version.
