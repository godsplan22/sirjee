# Sirjee download site: local preview

**Status: LOCAL PREVIEW.** Don't host it, don't share it, and don't send it to the client until the licence has been verified.

## Open it
- In the Claude app: ask Claude to open the Sirjee preview. It runs on `127.0.0.1` only, so no other device can reach it.
- Or open `index.html` in any browser.

## Files
| File | What it is |
|---|---|
| `index.html` | The page |
| `assets/css/styles.css` | The design |
| `assets/js/config.js` | Every detail to fill in: licence, operator, support, legal links |
| `assets/js/main.js` | Interactions: age gate, Dubai clock, 3D tilt, install steps |
| `downloads/sirjee-v1.0.apk` | The app file behind every Download button |

## Before this goes anywhere, in this order
1. **Verify the licence on the regulator's own public register.** The regulator and licence number must be real. The licence holder must be exactly the operator named on the site. It must cover lotteries and every country where players are.
2. **Rebuild the app for release.**
   - The server must use HTTPS on a real domain. Today it uses `http://187.127.165.27:8000`.
   - Turn off cleartext traffic and `allowBackup`.
   - Keep the release key safe.
   - Replace the APK, then update `app.sha256` in `config.js` (get it with `shasum -a 256 <file>`).
3. **Fill in `config.js`.**
   - Licence and countries.
   - Operator name and address, matching the licence.
   - Support email, phone and helpline.
   - Terms and Privacy links.
   - Then set `draft: false`.
4. **Get the legal pages.** Terms, Privacy Policy and responsible gambling, written by the operator's lawyer.
5. **Set up hosting in the operator's name**, both the domain and the hosting account. Block countries outside the licence at the host, because a static page can't do it on its own.
6. **Remove the `noindex` line** in `index.html`, and only at launch.
7. **Register with Android developer verification.** From 2027, apps installed outside Play must come from a developer verified in Google's Android Developer Console, with accurate details.

## Illustrations, not real data
The ticket numbers, serials, points balance and ledger shown in the mock-ups are examples.
