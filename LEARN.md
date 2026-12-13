# 📘 Learn: How this website + app + POS works and gets online

This is a practice project. Read it top to bottom once. Each section matches something real you'll do for an actual business.

---

## 1. The big picture

```
 You edit code ──► push to GitHub ──► GitHub Actions builds & deploys ──► live at https://<you>.github.io/<repo>/
  (your laptop)     (safekeeping +        (automatic, ~1 minute)              (anyone, any phone)
                     version history)
```

| Term | What it means here |
|---|---|
| **Repository (repo)** | The project folder stored on GitHub, with full history of every change. Your "safe keeping". |
| **Commit** | A saved snapshot of changes, with a message ("changed latte price"). |
| **Push** | Upload your commits from your computer to GitHub. |
| **Hosting** | A computer on the internet that serves your files to visitors. We use **GitHub Pages** (free). |
| **Deployment** | Putting a new version onto the hosting. Here it's automatic on every push. |
| **CI/CD** | The automation that deploys for you — see `.github/workflows/deploy.yml`. |
| **PWA** | *Progressive Web App*: a website that can be installed on a phone home screen, runs full-screen and works offline. No App Store needed. |
| **Static site** | Just HTML/CSS/JS files, no server code. Cheapest and simplest to host (free). |

---

## 2. What's in the folder

```
index.html            ← Customer website (menu, delivery links, pickup ordering)
pos.html              ← Staff POS (sell, online queue, orders, sales report)
assets/menu.js        ← ⭐ THE MENU + brand info. Edit prices/products/links here.
assets/site.js        ← Website logic
assets/pos.js         ← POS logic (cart, payments, receipts, reports, CSV export)
assets/style.css      ← Shared design (colours at the top in :root)
assets/pos.css        ← POS-only layout
manifest.webmanifest  ← Makes it installable (app name, icon, colours)
sw.js                 ← Service worker: caches files so the app works OFFLINE
icons/                ← App icons
.github/workflows/deploy.yml ← Auto-deploy to GitHub Pages
```

**Try this first:** open `assets/menu.js`, change a price, push, wait 1 minute, refresh on your phone. That's the whole deploy loop.

---

## 3. How the three "products" relate

1. **Website** (`index.html`) — marketing + menu. "Order on GrabFood / foodpanda" buttons simply **link** to your store pages on those apps. Put your real store URLs in `menu.js` (`grabUrl`, `foodpandaUrl`).
2. **Mobile app** — it's the same site installed as a PWA. Opening the installed app goes straight to the POS (`start_url` in the manifest).
3. **POS** (`pos.html`) —
   - Choose channel: **Walk-in / Grab / foodpanda**. For delivery apps, payment is "app" (Grab/foodpanda pay you later, minus commission), and you can type their order # in the note.
   - Walk-in payment: Cash (with change calculator), GCash, Card.
   - **Online** tab: pickup orders placed on the website.
   - **Report** tab: today's gross sales, estimated net after Grab/foodpanda commission (editable %), sales by channel, top items, CSV export (open in Excel/Google Sheets).

### ⚠️ Important limitation (on purpose, for learning)
All data is saved in **localStorage = this browser on this phone only**. So:
- A website order placed on *your customer's* phone will **not** reach *your* POS phone.
- Clearing browser data wipes sales. Export CSV regularly.

That's fine for practice. For a real shop you need a **database/backend** — see section 6.

---

## 4. Deploying (what happened, step by step)

1. Created a GitHub repo and pushed this code.
2. In the repo: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml` → watch it under the **Actions** tab (yellow = running, green ✓ = live, red ✗ = failed; click it to read the error).
4. Site is live at `https://<your-username>.github.io/<repo-name>/`.

### Editing without a computer
On github.com open any file → pencil ✏️ icon → edit → **Commit changes**. That commit triggers a deploy too. You can do this from your phone browser.

### Editing on a computer (the normal way)
```bash
git clone https://github.com/<you>/<repo>.git
cd <repo>
python3 -m http.server 8080      # preview at http://localhost:8080
# ...edit files...
git add .
git commit -m "Update latte price"
git push                          # → auto-deploys
```

### Why phones sometimes show the old version
The service worker caches files for offline use. When you change things, bump `VERSION` in `sw.js` (e.g. `midori-v2`) and reopen the app twice.

---

## 5. Install it on your phone

- **iPhone (Safari):** open the link → Share button → **Add to Home Screen**.
- **Android (Chrome):** open the link → ⋮ menu → **Install app** / **Add to Home screen**.

Then turn on airplane mode and open it — it still works (offline cache).

---

## 6. Free hosting options & next steps

| Need | Free option | Notes |
|---|---|---|
| Static site (this project) | **GitHub Pages** ✅ used here | Free, custom domain supported |
| Same, with preview links per change | Netlify, Vercel, Cloudflare Pages | All have generous free tiers, connect to your GitHub repo |
| Real shared database (orders sync across phones) | **Supabase** or **Firebase** | Free tiers; replace `localStorage` calls in `pos.js`/`site.js` |
| Custom domain (midorimatcha.com) | ~₱600–900/yr from a registrar | The only part that usually costs money |
| Online payments for pickup orders | PayMongo / Xendit (PH) | Charge per transaction, no monthly fee |

**Suggested learning path:**
1. ✅ Deploy this static version (done).
2. Change branding, menu, colours to your own. Push. Watch it deploy.
3. Add a custom domain (Settings → Pages → Custom domain).
4. Add Supabase so website orders reach the POS on any device + staff login.
5. Real Grab/foodpanda **order integration** (orders appearing automatically) requires their merchant partner APIs — you apply as a merchant; most small shops use the tablets those apps provide instead. Manual entry in this POS (as built) is how many small shops actually reconcile.

---

## 7. Real-world notes for a PH food business (not legal advice)
- An official POS used for BIR receipts must be **BIR-accredited / have a Permit to Use**. This sample prints a non-official receipt — use it for practice or internal tracking only.
- Senior/PWD discount here is a simple 20%; the real computation also involves VAT exemption.
