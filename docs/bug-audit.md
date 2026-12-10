# Website audit: bugs and hardcoded content

Audited 28 November 2026, commit `26f38b6`. Frontend only (the backend code is not in this repo).

How each item was checked:

- **[live]** seen on the local dev server, which talks to the live backend (`ssj-backend-seven.vercel.app`).
- **[code]** read in the source, not reproduced.
- **[verify]** very likely from the code, but depends on the backend, Razorpay or Vercel. Test before fixing.

Type check passes. Lint shows 3 warnings, no errors. No horizontal overflow on the 16 pages tried at 375px. No form was submitted and no payment was made, so signup, login, profile and payment flows were reviewed from code only.

`R/` below means `src/app/(site)/(registrations)/`, and `S/` means `src/app/(site)/`.

---

## 1. Fix first

- [ ] **Admin events never appear on the website.** [live] `GET /api/v1/events` returns the published event "गुरुग्राम संकीर्तन महोत्सव 2026" (19 Dec 2026), but the site never calls it. `S/events/page.tsx:127` and `S/events/[slug]/page.tsx:31` read the fixed array in `src/lib/events.ts`. The event's own address `/events/gurugram-shyam-sankirtan-mahotsav-2026` gives 404. If you fixed this, the fix is not in this commit.
  - API fields: `id, title, slug, description (HTML), image, location, venueAddress, startDate, endDate, type, organizerName, contactNumber, registrationLimit, isPublished, metaTitle, metaDescription, focusKeywords, isIndexed`.
  - Sanitise `description` before showing it as HTML.
  - `RegularCalendar.tsx` links to the three fixed slugs, so keep those pages or update the links.
- [ ] **Home page contact form throws the message away.** [code] `S/page.tsx:113-124` only shows an "alert: Thank you" and clears the fields. Use `contactApi.send`, as `S/contact/page.tsx:34` does. It also has no validation.
- [ ] **Upload boxes on the standalone registration pages do nothing.** [code] They have no file input and no click handler, and several are marked required.
  - Artist, dancer, musician "Upload Your Work": `R/artist-registration/page.tsx:550` (same line in dancer and musician)
  - Temple primary photo and gallery: `R/temple-registration/page.tsx:370-525`
  - Dharamshala, all 3 documents: `R/dharamshala-registration/page.tsx:488-500`
  - Mandal logo and certificate: `R/mandal-registration/page.tsx:572-580`
  - Only the artist/dancer/musician profile photo works. The signup wizard (`/signup?register=...`) has working uploads.
- [ ] **Standalone registration pages skip email verification and payment.** [verify] `src/components/registration/RegistrationAccount.tsx:176` calls `/auth/signup` directly, not the OTP and fee steps. If the server marks the fee pending, `RegistrationGate` also redirects before "Registration Submitted" can show. Reached from `/register` and from "Register Group" on `/organisations`.
- [ ] **A signed-in user cannot register through "Register as Temple / Artist / Volunteer".** [code] `/signup?register=...` opens the new-account form even when signed in (`src/app/(auth)/signup/SignupForm.tsx:238` and `:347`), so their email shows as already registered. Linked from the home page, temple directory and artists page. For volunteers, the `/register` page sends them to the same place.
- [ ] **The site says registration is free, but charges ₹1,100 (minimum ₹501).** [code] `R/register/page.tsx`: "FREE" badge on every card, "Free Listing" (line 99), FAQ "absolutely free" (line 124), "100% free" (line 344). Also "Simple, free" on `S/temple-directory/page.tsx:454`.
- [ ] **What looks like sample content is shown as real.** [code] Please confirm; if it is not real, it is a legal and trust risk on a site that takes donations.
  - Temple directory: "500+ Temples, 10,000+ Bookings, 4.8★" (`:305`), "Join 500+ temples" (`:624`), "Served 50,000 Meals in Falgun Mela 2026" (`:201`), 3 testimonials (`:214`). The home page says seva is only just beginning.
  - Fixed names, ratings, prices and member counts in the artists, dharamshala and organisations directories.
  - Testimonials on Baba Shyam (`:100`), register (`:102`), dharamshala registration (`:247`) and mandal registration (`:286`).
- [ ] **A test blog post is live.** [live] Title and slug `hjkghjk`. Delete it in the admin panel.

## 2. Payments and uploads

- [ ] [verify] **A payment that succeeds on retry may be ignored.** `src/lib/razorpay.ts:83` rejects on the first `payment.failed`, but Razorpay's window stays open for another try. A later success cannot resolve the promise, so verify is never called and the user sees "failed". Affects donations, seva, signup fee and profile fee. Test with a failing then a passing test payment.
- [ ] [code] **Network drop after paying shows a raw error.** If the verify request itself fails, the user sees "Failed to fetch" instead of "money may have been taken, do not pay again". `S/donation/page.tsx:214`, `src/components/seva/SevaDialog.tsx:231`.
- [ ] [verify] **Uploads above about 4.5 MB will probably fail on Vercel.** Gallery allows 8 MB (`GalleryUploadForm.tsx:7`), profile photo 5 MB (`src/app/(profile)/profile/page.tsx:252`). Signup uses 4 MB.
- [ ] [code] Donation page accepts any text as a phone number (`S/donation/page.tsx:174`) and has no maximum amount. The seva form checks both.
- [ ] [code] Pressing Escape on a policy pop-up opened from the seva form closes both, losing what was typed.

## 3. Buttons, filters and links that do nothing

All [code].

| Page | Not working |
| --- | --- |
| Events | Date, location and type filters and "FIND EVENTS" (`:103-172`); "SUBMIT EVENT" (`:318`); category cards say "Filter events" but are not clickable |
| Blog list | Search box (`:189-204`); "View all featured" (`:257`); "Load More Stories" (`:385`); "Start Writing" and "Guidelines" (`:410-421`); newsletter (`:448`) |
| Blog post | Newsletter (`:404`) |
| Temple directory | 4 dropdowns and "Search Temples" (`:290-301`); "View All", "View Details", 4 "Learn More", blog "View All" and "Read More"; 7 of 8 FAQs have no answer (`:242-251`) and the first answers a different question. Only region chips work |
| Artists | Search, type, region, sort and pagination all ignored; "View Profile"; "Learn More". "Showing 12" never changes |
| Dharamshala | City and amenity dropdowns, "Search", pagination, "View Details". Name search and chips work. Stars always show 5 |
| Organisations | Type and region dropdowns, "Search", pagination, "View Details", "Learn Benefits". Name search and chips work |
| Register | "Start Registration" (`R/register/page.tsx:348`) |
| Dharamshala registration | "View Lodging Info" (`:614`) |
| Footer and top bar | All social icons are `#` (`Footer.tsx:11-14`, `TopBar.tsx:20-22`) |
| Team (hidden behind "Coming soon") | Social icons, "Schedule Audience", "View Profile", pagination |

## 4. Wrong or inconsistent information

- [ ] [live] Contact page map card says **Gurugram**, "Sector 37, Vidhyadhar Nagar, Gurugram, Haryana - 302039" (`S/contact/page.tsx:352-356`). The same page says **Sector 3**, Vidhyadhar Nagar, **Jaipur** (`:171`), and the map shows Jaipur.
- [ ] [code] Contact heading reads "जय श्री श्यामा" instead of "श्याम" (`:95`).
- [ ] [code] Top bar says "24x7 Support" (`TopBar.tsx:149`); home (`:636`) and contact (`:186`) say Mon–Sat, 9–6.
- [ ] [code] Event dates in `src/lib/events.ts:51` and `:106` show 2026 dates that are already past.
- [ ] [code] About page advertises live streaming, slot and puja booking, dashboards and analytics (`S/about/page.tsx:37-47`) that this site does not have. Home temple and artist cards promise "millions of devotees" and "timely payments".
- [ ] [code] Baba Shyam testimonials show double quote marks (`S/baba-shyam/page.tsx:101` plus `:433`).
- [ ] [code] Blog post "author bio" shows the post's excerpt (`S/blog/[slug]/page.tsx:325`).
- [ ] [code] If the blog API fails, the page says "No stories published yet" (`S/blog/page.tsx:158`).
- [ ] [code] Aarti bhajan text says the Events page lists bhajan sandhyas near you. It does not yet.

## 5. Placeholders visible to visitors

- [ ] "Ad Placeholder / Premium Ad Space / 1280 × 320" five times on `/register`.
- [ ] "Devotional Ad Spot — 300 × 250" on team pages (hidden behind the overlay for now).
- [ ] `/services` is reachable and says "Placeholder page".
- [ ] Chalisa, Aarti and Bhajan full texts are empty (`src/lib/data/devotion.ts`). `/aarti` is hidden from the menu but reachable.

## 6. Technical, SEO and security

- [ ] [live] `/favicon.ico` is 404 (`src/app/layout.tsx:17`).
- [ ] [live] Titles repeat the brand, for example "Blog - Shyam Jagat | Shyam Jagat". Remove the suffix in each `layout.tsx`.
- [ ] [live] No own title: `/contact`, `/dharamshala`, `/organisations`, team pages, `/notifications`, `/profile`, `/complete-profile`.
- [ ] [live] No `sitemap.xml` or `robots.txt`. Blog and event pages have no per-item title or description, although the API sends meta fields.
- [ ] [code] Blog HTML is inserted without sanitising (`S/blog/[slug]/page.tsx:276`).
- [ ] [code] `next.config.mjs` allows images from `ssj-backend-chi`, but the backend in use is `ssj-backend-seven`. A relative `/uploads` image would break `next/image`. Current images are on Cloudinary, so nothing breaks today.
- [ ] [code] Ads set to "Registration Pages" skip dharamshala and mandal registration (`AdSlot.tsx:47`).
- [ ] [code] Several images are 2–5.5 MB (`public/images/home/about-baba.png` is the largest), and `public/hero` holds duplicate files.
- [ ] [code] README describes `frontend/` and `backend/` folders that are not here, and says `?next=` is honoured after login, but `LoginForm.tsx` ignores it.
- [ ] `.env.example` points at the live backend, so forms tested locally with it create real data.

---

## 7. Hardcoded content (should come from the admin, like events)

"Backend" means what answered on the live API during this audit.

| Priority | Content | Where it is hardcoded | Backend |
| --- | --- | --- | --- |
| 1 | Events list, detail, timeline, gallery, related | `src/lib/events.ts`; "Free (no pass needed)" `S/events/page.tsx:234`; hero line `S/events/[slug]/page.tsx:57` | Ready: `/api/v1/events` |
| 1 | Temples (6) | `S/temple-directory/page.tsx:86` | `/api/v1/temples` is 404 |
| 1 | Artists (12) | `S/artists/page.tsx:85` | `/api/v1/artists` is 404 |
| 1 | Dharamshalas (9) | `S/dharamshala/page.tsx:102`; featured lodgings `R/dharamshala-registration/page.tsx:226` | `/api/v1/dharamshalas` is 404 |
| 1 | Organisations and mandals (9) | `S/organisations/page.tsx:80` | `/api/v1/mandals` is 404 |
| 1 | "Latest from the Community" posts | `S/temple-directory/page.tsx:190` | Ready: `/api/v1/blog-posts` |
| 2 | Blog category cards (8) | `S/blog/page.tsx:84` | Ready: `/api/v1/blog-categories` |
| 2 | Testimonials (5 places) | temple directory, Baba Shyam, register, dharamshala and mandal registration | Not checked |
| 2 | Success stories (blurred placeholders) | `src/components/home/StoriesSoon.tsx` | Not checked |
| 2 | Chairman, trustees, management, advisory | `S/team/*/page.tsx` | Not checked |
| 2 | State teams; 11 of 12 states use generated names | `src/lib/stateTeams.ts` | Not checked |
| 2 | Contact email, phone, address, hours, social links | `src/lib/constants.ts`, home, contact, `TopBar.tsx`, `Footer.tsx` | Not checked |
| 2 | "₹501 minimum" in the header | `src/components/layout/Header.tsx:37` | Ready: `/api/v1/payments/fee` |
| 3 | Initiatives and "Coming Soon" list | `src/lib/data/initiatives.ts` | Not checked |
| 3 | Seva types and suggested amounts | `src/lib/data/seva.ts`; donation tiers `S/donation/page.tsx:47` | Not checked |
| 3 | Aarti timings and temple phone | `src/lib/data/darshan.ts`; calendar rows `RegularCalendar.tsx:9` | Not checked |
| 3 | Baba Shyam gallery, bhajans, sayings, festivals | `S/baba-shyam/page.tsx:21-139` | Gallery API covers only initiatives and own-wish |
| 3 | FAQs and "Why choose us" cards | home, donation, register, temple directory | Not checked |

Already coming from the backend: blog posts, ads, approved gallery photos, recent offerings, own-wish feed, registration fee (donation page), notifications, profile and payments. Live darshan comes from YouTube.
