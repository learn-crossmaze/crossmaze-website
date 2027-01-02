# Crossmaze website

The website for **Crossmaze Preschool and Day Care**, Bengaluru (www.crossmaze.in), with an **admin panel** at `/admin` for editing it and a connection that sends every website enquiry and job application to **LITMUS**.

- **Website:** a fast static site built with [Astro](https://astro.build), hosted on Firebase Hosting.
- **Admin panel:** staff sign in with their email and password to edit branches, programs, the logo, contact details, jobs, testimonials and page text, upload photos, and press **Publish**.
- **“Ask us” chat:** an AI (Claude, from Anthropic) answers visitors' questions from the website's own content, in their language, and sends them to the centres for the rest. Until its service and key are set up, its window says that it is resting and offers Call, WhatsApp and Book a visit (see [Ask us chat](#ask-us-chat)).
- **Forms → LITMUS:** every admission enquiry and job application is saved in Firebase (so nothing is lost), the visitor is thanked straight away, and it is then forwarded to LITMUS. If LITMUS can't take one, the full admins get an email with its details.

```
 Admin panel (/admin) ──saves──▶ Firestore + Storage ──Publish──▶ GitHub Actions ──▶ build ──▶ Firebase Hosting
                                                                    (pulls content + photos)
 Website forms ──POST /api/submit──▶ `submit` Cloud Function ──▶ Firestore "submissions" ──▶ `forwardSubmission` ──▶ LITMUS
                                                                                                      └─ fails ──▶ email to the admins (Zoho CPaaS)
 “Ask us” chat ──POST /api/ask──▶ `ask` Cloud Function ──▶ Claude (the website's facts + the question) ──▶ answer, kept 30 days in Firestore "chats"
```

## Pages

The URLs match the old site, so existing links and Google results keep working.

| URL | Page |
| --- | --- |
| `/` | Home: hero, stats, about, core values, programs, a day at Crossmaze, day care, facilities, testimonials, latest blog posts, branches (with **Find the nearest centre**), admission enquiry (with how admission works beside the form); on phones the programs, testimonials and branches are swipe strips |
| `/about` | Who we are, core values, approach, annual-day photos, and the founders once they are switched on in the admin panel |
| `/our-programs` | **Which class is right for my child?** (date of birth → class), Play Group, Nursery, Junior KG, Senior KG, Day Care, how we teach, a day at Crossmaze, extra-curriculars, FAQs |
| `/branch` and `/branch/<slug>` | All branches (with **Find the nearest centre**), each with its area and short introduction, then one page per branch: photos, facts (including opening hours), programs with their batches and timings, about the centre with its amenities and centre head, gallery, then the visit details and map beside the enquiry form |
| `/careers` | Why work with us, open roles, application form with resume upload; each role has **Share this job** |
| `/careers/<slug>` | A role's own page, the link Share this job sends: the careers page with that role open, its own title and its own picture in chats |
| `/contact` | Admission enquiry, phone / WhatsApp / email, how admission works, all branch addresses |
| `/privacy-policy`, `/terms` | Carried over from the old site (`src/pages/*.md`) |
| `/admin` | The admin panel (not indexed by search engines) |

## Using the admin panel

Go to **www.crossmaze.in/admin** and sign in (until the domain moves, step 6 below: **crossmaze-website.web.app/admin**).

The sidebar groups the pages: **Website** (Site settings, Page sections, Branches, Programs, Jobs), **Stories** (Blog, Festival greetings, Testimonials), **Enquiries** (Submissions, Calls, Ask us chat) and **Settings** (Connections, Admins). Branch admins see only Dashboard, Your branch and Blog.

| Section | What you can change |
| --- | --- |
| Site settings | Logo, school name, phone, emails, address, social links, colour theme, [festival greetings](#festival-greetings), home-page banner, numbers strip, about paragraphs (each with an optional subheading), quote, photos, founders (see below) |
| Page sections | Core values, teaching approach, a day at Crossmaze, how admission works, day care highlights, extra-curriculars, facilities (with the photos for the scrolling strip on the home page), careers perks, FAQs |
| Branches | Add, hide, reorder or delete branches; name, area, short introduction (also shown on the Branches page), **Title in Google** (see [Search](#search-seo)), address, map, phone, **WhatsApp number** (empty: the phone; see below), size, day care ratio (adults to children), amenities, programs offered, timings and batches (see below), photos (first = cover; the page shows six, and all of them open in a swipeable album), centre head with photo and bio |
| Programs | Add, hide, reorder; name, **Also called** (another name parents know it by, shown in brackets after the name on Our Programs and the program cards: “Junior KG (LKG)”; empty for none), age group, who can join (e.g. “2 years or older on 1 June”), icon, colour, photo, description, focus list (timings are set per branch) |
| Jobs | Open positions on the careers page |
| Blog | Write posts with photos in six designs, keep them as drafts with a private preview link, then publish (see below) |
| Festival greetings | Every greeting for a year, a tick box per day, and each card's own words, picture or a new drawing (see [Festival greetings](#festival-greetings)) |
| Testimonials | Parent quotes on the home page |
| Submissions | Every enquiry and application; mark as handled, resend to LITMUS, export to CSV |
| Calls | Every tap on a call or WhatsApp button: which centre, page, device and how the visitor found the site; totals by centre; export to CSV (see below) |
| Ask us chat | The website's AI chat: switch it on or off, choose the AI and the daily limit, give it extra facts, try a question, and read what parents asked (see [Ask us chat](#ask-us-chat)) |
| Connections | Every outside service and its key, one tab each (full admins only; the keys are only ever read by admins): **LITMUS** (where submissions are sent, its API key and a **Send test** button), **Email alerts** (the Zoho CPaaS settings for the email the full admins get when a submission can't be sent to LITMUS, and **Send me a test**; see [Email alerts](#email-alerts-zoho-cpaas)), **Google Maps** (the school's one key for every branch's **Search Google Maps**) and **Claude AI** (the website's own Anthropic key, for the [Ask us chat](#ask-us-chat), and a **Test**) |
| Admins | Who can sign in: full admins, and branch admins (see below) |

**Save** stores a change; it goes live when someone presses **Publish** (top right). Publishing rebuilds the whole site in about 3 minutes, and the Dashboard shows when it's done or if it failed. New branches, programs and jobs start hidden, so you can finish them before unticking “Hide from website”.

### Blog

**Blog → Add blog post**, give it a title, then fill in the post and choose one of six **designs**. Every design uses the same text and photos, so you can switch at any time:

| Design | Best for |
| --- | --- |
| Classic | Most posts: the cover photo on top, then the text |
| Magazine | Longer reads: a big cover photo with the title on it, and a contents list |
| Photo story | Events and trips: large photos beside short text; every photo opens in an album |
| Tips | “5 ways to…” posts: each section becomes a numbered card |
| Notice | Admissions, holidays and news: one card with a big button |
| Letter | Messages from the principal or the team, signed by the author |

A post has an opening paragraph, then **sections** (a heading, text and an optional photo each), an optional highlighted quote, key points, author and button. In the text, leave a blank line between paragraphs, start lines with “- ” for bullet points, and use `**bold**`, `_italic_` and `[link text](/contact)`.

New posts start **hidden**. Each hidden post has a private **preview link** (at the top of the post in the admin panel) that shows it after you press **Publish**, so you can check it before anyone else sees it. When it's ready, untick “Hide from website” and press **Publish**. The blog is at /blog, the newest three posts show on the home page, and “Blog” appears in the menu once a post is published.

**Drafts written for you, approved from email.** A scheduled Claude task writes a new parenting post on the 1st and 15th of each month (its topic list and rules are in the task itself; ask Claude to change them) and adds it as a hidden draft through a pull request it merges itself (see “A blog post written in the repository” below). When such a draft reaches the admin panel, every full admin gets an email (Email alerts must be set up, below) with the post's title, summary, preview and a **Review and publish** button. The button opens a page with the summary and a **Publish this post** button: pressing it unhides the post and publishes the website, the same as unticking “Hide from website” and pressing Publish. Opening the link alone changes nothing (email scanners open links by themselves). Each link works once, for 30 days, and only for the draft exactly as it was emailed: once the post is changed in the admin panel (edited, published, deleted), the link stops working, so to change a draft first, edit it in the admin panel and publish from there. Only a hash of the link is stored (`reviews/{slug}`, which only the functions can read), and Zoho's click tracking is switched off for these emails so the link isn't kept there. A failed email is retried for an hour. Posts written in the admin panel (by admins or branch admins) send no email. The code is `announceDraft` and `blogReview` in `functions/index.js` and `functions/lib/review.js`. **These functions and rules are deployed by hand** (One-time setup, step 3: `npx firebase-tools deploy --only firestore,functions`): deploy them before a new draft reaches the website, because the email goes out only when a draft is first added.

**Ask for a draft.** On the Blog page, full admins have an **Ask for a draft** box: write what the post should be about (the topic and who it is for, the points to cover, any school facts to include such as an event's date and centre, and a style such as “5 tips”) and press **Write a draft**. The same Claude task that writes the fortnightly posts then writes this one, by the same rules, and adds it as a hidden draft: about an hour later every full admin gets the review email above, and the request in the list under the box turns to **Ready** with links to the draft and its preview. Facts typed in the box are treated as confirmed by the school, so check them; leave out children's and parents' names. One draft is written at a time and the school can ask for five a day (a request can be cleared from the list once it is a day old, or straight away if it never started). If a draft isn't right, edit it, or delete it and ask again with clearer words. A post that comes from the repository always starts hidden, whatever its file says. The box's own “What to write, and what to expect” says the same to admins.

How it works: `requestDraft` (`functions/index.js`, `functions/lib/blogRequest.js`) records the request in `blogRequests/{id}` (read by full admins; written only by the function and the deploy) and starts the task through its **API trigger**, sending the request's id and the admin's words. The task writes the post, runs `content-update.mjs` with `BLOG_REQUEST=<id>` so the content update names the request, and merges its pull request; the deploy that adds the post marks the request ready (`scripts/sync-content.mjs`). Setting it up, once:

1. At [claude.ai/code/routines](https://claude.ai/code/routines), open the task **Fortnightly blog draft** → edit → **Add another trigger** → **API**, and copy the token it shows (it is shown once). The address it shows should be the one in `BLOG_WRITER_URL` (`functions/index.js`); if it differs, put yours in `functions/.env` as `BLOG_WRITER_URL=…`.
2. Save the token as a secret (paste it when asked), then deploy the functions and rules:

   ```powershell
   npx firebase-tools functions:secrets:set BLOG_WRITER_TOKEN
   npx firebase-tools deploy --only firestore,functions
   ```

To stop draft requests, delete the token in the task's API trigger. To change the token, generate a new one there and run the two commands again. The task's saved prompt holds the writing rules, the topic list and the image style; ask Claude to change them.

### Founders

**Site settings → About page → Founders** lists the founders, each with a name, a role (such as "Co-founder"; leave it empty for none), a photo (a square portrait works best; without one, their initials are shown), a photo description and a few lines about them. They appear on the About page, a card each, and in what search engines read about the school, only while **Show the founders on the About page** is switched on; while it is off (as it is now) the website leaves them out entirely. Founders entered before this editor existed are just names: they open in it with that name, and are saved with their details from the next save on.

### Timings and batches

Each branch has its own timings: under **Branches → a branch → Timings and batches**, add one **batch** for each batch of each program the branch runs (two Play Group batches, full-day and half-day Day Care…). A batch has its program, an optional name (“Morning”; leave it empty when the program has only one batch there), start and end time, the days it runs and an optional seats label (“Few seats left” or “Full”; keep it up to date or leave it off).

Timings appear **only on the branch's own page**: under “Programs and timings”, each program shows its batches, earliest first, and the facts at the top show when the branch is open. Until every batch has its days, that is one range from the earliest start to the latest end; once they all have days, it shows the hours for each group of days (“Mon – Fri 9:00 am – 7:00 pm, Sat 9:00 am – 6:00 pm”), and the page tells Google the same opening hours. A batch must end after it starts, and the admin panel won't save half-filled ones; batch programs are limited to the programs the branch offers. When a program runs in more than one batch, the enquiry form on that page asks which batch the parent prefers, and the choice reaches Submissions and LITMUS as `batch`. Other pages (the footer, Contact) don't show timings; on Our Programs, each program links to the pages of the centres that run it (`/branch/<slug>#timings`), next to its **Who can join** line (admin panel → Programs → Who can join, e.g. “2 years or older on 1 June”).

The branches start with the timings the site showed before (9:00 am – 12:30 pm for the preschool programs, 9:00 am – 6:00 pm for day care), without days; replace them with each branch's real batches. A program a branch offers with no batch shows “Call us for timings”.

**The enquiry form** (`EnquiryForm.astro`, `src/scripts/forms.ts`):
- It also asks, optionally, **when the parent would like to visit** (a weekday morning, a weekday afternoon, any time). The choice reaches Submissions as “Preferred visit”, and LITMUS gets it at the top of the message, which LITMUS keeps as the enquiry's notes.
- Mistakes are written under the field (“Please enter a 10-digit mobile number, like 98765 43210.”), and the first one is brought into view below the menu bar. The phone number is checked the way LITMUS checks it: 10 digits starting 6 to 9, with or without +91.
- If the form can't be sent online (a weak connection gives up after a minute), the details stay in the form and buttons offer to send them on WhatsApp to the chosen centre, or by email, with everything filled in.
- On phones the form comes straight after the heading, before the admission steps or the centre's address, so **Book a visit** lands on its first fields.
- Its heading says which year admissions are open for (“Admissions open for 2027–28”: from November, the next school year), worked out each time the site is built and brought up to date in the visitor's browser.

The batch choice in the enquiry form and branch admins editing timings need the database rules and functions from step 3 below (`npx firebase-tools deploy --only firestore,storage,functions`). Until then, the form still sends enquiries, just without the batch.

### Branch admins

A **branch admin** gets a small part of the panel: **Blog** and **Your branch**, plus the **Publish** button. They can write, edit, publish and delete their own blog posts (not other people's), and change the timings and batches and the centre head's name, photo and biography for the branches ticked for them. They can't see enquiries, calls, LITMUS, the admin list or any other content, and the security rules enforce this, not just the menu.

Add one on **Admins → Branch admins**: their email and the branches they look after (none means blog only). They sign in at /admin the same way as other admins. **Branches** on their row changes their branches; they see the change the next time they sign in. Removing a branch admin keeps their posts, and full admins can edit those posts like any other. Full admins see who wrote each post in the Blog list.

Branch admins need the database rules and functions from step 3 below (`npx firebase-tools deploy --only firestore,storage,functions`). Until those are deployed, a branch admin who signs in sees “No access yet”.

### WhatsApp

**Map:** in **Branches → a branch → Google Maps location**, type the centre's name in **Search Google Maps** and pick its listing; a small map below shows where the page's map will point. Saved that way, the map on the centre's page shows the listing's name card, and **Directions** opens the listing (with its reviews and photos). You can also paste a link from Google Maps (Share → Copy link, or the address bar) or coordinates (12.8187,77.6641); short share links (maps.app.goo.gl) are opened into the full link when the site is published (`src/data/maps.ts`).

The search needs the school's **Google Maps key**, one for all branches, added once on the admin panel's **Connections → Google Maps** tab (full admins; it is kept in `private/maps`, which only admins can read, and is used in the admin panel only). In Google Cloud (the website's Firebase project, with billing on: the search stays within Google's free monthly allowance for a handful of admins), turn on **Maps JavaScript API** and **Places API (New)**, create an API key, restrict it to websites `https://www.crossmaze.in/*` and to those two APIs, and paste it on the **Connections → Google Maps** tab. Until then, pasting a link works without a key.

There is no school-wide WhatsApp number: each centre has its own (**Branches → WhatsApp number**, e.g. +91 73380 45201; empty uses the centre's phone number). However it's typed (with or without +91, a leading 0 or spaces), the site turns it into the right WhatsApp link and shows it like the phone numbers. The WhatsApp buttons on the home page, Contact and the round green button in the corner open a list of the centres, like the call buttons do, so parents pick theirs. On a centre's own page the green button opens a chat with that centre straight away.

**On phones** a bar at the bottom of every page keeps **Call**, **WhatsApp** and **Book a visit** in reach, and **Ask us** while the [chat](#ask-us-chat) is on (it takes the round green button's place; `BaseLayout.astro`, `src/scripts/action-bar.ts`). On a centre's page Call and WhatsApp reach that centre; elsewhere they open the list of centres. Book a visit goes to the page's own enquiry form, or Contact's. The bar steps aside while the form is on screen, while typing and while the menu is open, and the Calls page records its taps as “Phone action bar”.

### Which class, and the nearest centre

**Which class is right for my child?** (Our Programs, just under the banner): a parent enters the date of birth and sees the class for the school year admissions are open for (from November, the next one), with a button to enquire for it. Classes go by the age on 1 June, read from each program's **Age group** (admin panel → Programs: “2 – 3 years” means 2 or older and under 3 on 1 June; keep the two numbers in it). Day care goes by the age today. A child too young for that year is told the first year a class fits; an older child is pointed to day care. The enquiry forms have the same help under **Child’s age** (“Work it out from the date of birth”): it fills in the age and, when no program is chosen yet, the program. The date of birth itself is not sent. The code is `src/scripts/classFinder.ts`.

**Find the nearest centre** (Branches page and the home page's branches): with the visitor's permission the browser gives their location, and the centres are put in order of distance with “About 3.2 km away” on each. Distances are in a straight line from each centre's map position (**Branches → Google Maps location** when it is coordinates, as all five are now); a centre whose location is a link or a search is left where it is. The location never leaves the visitor's phone or computer (`src/components/NearestCentre.astro`).

### Where enquiries come from

Every enquiry and job application carries how the visitor found the website: **Google ads**, **Google search**, **Facebook or Instagram ads**, **Social media**, **Poster (QR code)**, **Online ads**, **A link the school shared**, **Another search engine**, **Another website**, or **Direct or unknown**, with the campaign name and the first page they saw. It is shown on the submission in the admin panel (Submissions, and its CSV), in the email to the admins when LITMUS can't be reached, and is sent to LITMUS with the enquiry, which shows it in the enquiry's notes and fills in **How did you hear about us?** from it (Google search or Social media) when that choice exists in LITMUS.

How it works: the browser remembers, for 90 days, the visit that brought the visitor (`src/scripts/visit-source.ts`): the first page, the site they came from (its name only), the `utm_` tags on the link and whether an ad's click id was on it (never the id). A later visit from a link, an ad or another site replaces it; coming back by typing the address doesn't. The website checks it and gives it its label (`functions/lib/visit.js`). Nothing in it identifies the visitor.

To see which posts and ads bring enquiries, add tags to the links you share, e.g. `https://www.crossmaze.in/branch/crossmaze-neotown?utm_source=instagram&utm_medium=social&utm_campaign=open-house-jan`. Google Ads links are recognised by themselves (auto-tagging); for Facebook and Instagram ads, add `?utm_source=facebook&utm_medium=paid&utm_campaign=<name>` to the ad's website link. For each centre's Google Business Profile, use `?utm_source=google&utm_medium=organic&utm_campaign=gbp-<centre>` as its website link to tell those visits apart.

### Event banner

**Site settings → Event banner**: an open house, an admission drive or a holiday notice, as a slim glass bar under the menu on every page, with an optional button (a page of the site such as `/branch/crossmaze-neotown#enquire`, or a web address). It shows from its **First day** to its **Last day** (India time), by itself: add it a few days ahead and publish. One shows at a time, the first in the list whose dates include today; a visitor who closes it doesn't see it again. Past events can be deleted. It sits under the festival greeting bar on a festival day (`src/components/EventBar.astro`).

### For parents

**Site settings → For parents at Crossmaze**: a **Parent login** button at the bottom of every page opens LITMUS's parents' page (`https://parent.crossmaze.in/`; families never get a `litmus.crossmaze.in` address). It isn't in the menu, which is for new families and leaves its room to the logo. Add the Crossmaze Care app's Google Play and App Store links there and they show beside the button; empty links are left out.

### Calls

A website can't see who phoned or whether the call got through: tapping a call button just hands the number to the phone's dialler. What the **Calls** page shows is every tap on a call or WhatsApp button, with:

- the centre whose number was tapped, and where (the page, and the spot on it, such as a branch card or the “Call a centre” or “WhatsApp a centre” pop-up);
- the kind of device (phone, tablet or computer);
- how the visit started: a search (google.com), a social site, an ad (`utm_` tags or Google Ads), or “Direct”.

Several taps in one visit count as one person. Nothing that identifies the visitor is stored (no phone number, name or IP address), and taps from preview links aren't counted. Compare the counts with the centres' own call logs to see how many website visitors got through. The Dashboard shows the number of taps in the last 7 days.

To know who called (their number) you'd need call-tracking numbers from a telephony provider, shown on the website in place of the centres' own numbers.

### Ask us chat

An **Ask us** button (beside the WhatsApp button; on phones, in the bar at the bottom) opens a chat in which an AI, Claude from Anthropic, answers questions about the school: classes, ages, centres, timings, day care, food, transport, safety, jobs.

- It knows **only what the website says**, plus the **Extra facts** typed on the Ask us chat page. Change the website in the admin panel and press Publish, and the chat knows it within five minutes. Nothing has to be taught twice.
- It answers in the language the parent writes in, in two or three sentences, with buttons to the right page.
- When it doesn't know, it says so and offers **Call**, **WhatsApp** and **Book a visit** (the enquiry form, with the class and centre it was about already chosen). It can't book, take enquiries or look up a child. Enquiries still come only from the form, and reach Submissions and LITMUS as before.
- It says it is an AI and can be wrong. Two things an AI slips on are worked out by the website instead: **the class** for every month of birth (the same rule as the class finder) and **the nearest centre** (two, when they are about equally near) for about 170 areas in and around Electronic City and Begur. For an area that isn't in that list it says that it can't tell, and points to **Find the nearest centre**.
- Every answer is checked before the parent sees it: the class and the nearest centre it looked up against those two lists, and phone numbers, email and web addresses and prices against the website's facts and the chat. When something is wrong, the AI is asked once more with what is right; when it is wrong again, the parent sees the contact buttons instead. (With Extra facts filled in, a class or centre that still differs from the lists is shown: your note may be the reason.) That catches most slips, not every one.

**Admin panel → Ask us chat** (full admins):
- **On the website:** **Off**, **Only with the private link** (`https://www.crossmaze.in/?chat=try`, to try it on the real site while visitors see nothing) or **On**. The button appears or goes with the next **Publish**; switching the chat off stops its answers within a minute, even before that.
- **Questions a day** (150 to start with), for the whole school. Every question counts, answered or not. When they are used up, the chat says so and offers the buttons until midnight. Besides that, each visitor can ask 30 questions an hour, and a chat holds 15.
- **Which AI answers:** Claude Opus 5.6 (the most capable), Claude Sonnet 5.6 (about half the cost) or Claude Haiku 5.5 (the cheapest). **Try it → Ask all three AIs** shows their answers to one question, with the seconds and the cost, side by side.
- **Extra facts:** things parents ask that the website doesn't say, such as holidays, documents or fees if the school wants them known. The chat tells them to anyone who asks. Write amounts in full (₹45,000, not 45k). They work within a minute, without Publish. They come before what the website says, so they can also put the chat right, for example “For families in Hebbagodi, suggest Ananth Nagar.”
- **What parents asked**, with the answers. **Not answered** shows the questions the chat had no answer to: the best guide to what to add to the website or the Extra facts. Conversations are deleted after 30 days.

**Setting it up, once.** The website has its own key in the school's Anthropic account (LITMUS has another), so the costs stay apart and each can be limited or stopped alone. Both are paid from that account: when its credit, or a monthly limit set for the whole account, is used up, both stop.

1. Deploy the database rules and functions ([step 3](#3-deploy-the-database-rules-and-functions) below), then press **Publish** once.
2. In the [Claude Console](https://platform.claude.com) (as an admin of the school's Anthropic organization): **Settings → Workspaces → Create workspace**, named “Crossmaze website”; **Spend limits → Workspace limits** → that workspace → **Set limit** beside Monthly spend limit; **API keys → Create key** (if it first offers other ways to connect: **Somewhere else**) with that workspace as its scope and **Never** as its expiry. The key is shown once.
3. Admin panel → **Connections → Claude AI**: paste the key, **Save**, then **Test**.
4. Try it straight away, on your phone and under **Ask us chat → Try it**, with the questions parents really ask, in every language you care about, and choose which AI answers.

The chat is **On** since it was first published. Until the service and the key are there, its window says that it is resting and offers the contact buttons; from then on it answers every visitor. To check the answers before visitors get them, choose **Off** before you save the key, use **Try it** (it works while the chat is off), then choose **On**; the button stays on the website as long as nobody presses Publish in between.

When the chat has a problem (the key, an empty Anthropic balance, a limit), visitors see the contact buttons instead, and the Ask us chat page says what is wrong.

How it works: each publish writes the website's facts to `/chat-facts.json` (`src/data/chatFacts.ts`, from the same content as the pages), with the two lists: the classes go by each program's **Age group**, the nearest centres by the map positions of the centres and of the areas (`src/data/areas.json`; how to add one is in `areas.ts`). `ask` (`functions/index.js`) checks the limits and sends the facts, the rules (`functions/lib/chat.js`) and the chat so far to Claude (`functions/lib/claude.js`), checks the answer (`corrections` and `readAnswer` in `chat.js`) and keeps it in `chats/{id}`. `chatDays/{day}` counts the day's questions and estimates their cost. The browser's part is `src/components/Ask.astro` and `src/scripts/ask.ts`, which loads `ask-panel.ts` when the chat is first opened. Phone numbers and email addresses are taken out of a question before it is sent or kept, where they are recognised, and no name or IP address is kept with a chat. When Opus or Sonnet declines a question by mistake, Anthropic asks another of its AIs by itself (`fallbacks`). What Anthropic may do with the questions is in the privacy policy.

### Sharing a job

Every role on Careers has a **Share this job** button. On a phone it opens the phone's own share menu (WhatsApp, Instagram…) with the role's picture and its own link (`/careers/<slug>`); on a computer it offers **Send on WhatsApp**, **Copy the job’s link** and **Download the picture**. The link opens the careers page with that role open and chosen in the application form, and in a chat it shows the role's own picture.

The pictures are made by themselves each time the website is published, from the role's details (`src/careers/poster.ts`, served at `/share/jobs/<slug>.png` and `/share/jobs/<slug>-link.png`): the logo, “We’re hiring”, the title, where, up to three facts (the qualification, experience and work timings), “Apply in 2 minutes” with the link, and a QR code to it, so the poster also works printed. Two fields on each job (admin panel → Jobs) are for them:

- **Qualification in a few words**: the full qualification is usually too long for the picture (it is used as it is only when it is 60 characters or less).
- **Where**: the centre or area, e.g. “Neotown, Electronic City”. Empty: Electronic City & Begur, Bengaluru.

The overview and the age limit are not on the picture.

### Sharing a centre

Each centre's page has a **Share this centre** button, in the **Visit us** box beside the enquiry form. It works like Share this job: on a phone it opens the phone's own share menu with the centre's admissions picture and its link (`/branch/<slug>`); on a computer it offers **Send on WhatsApp**, **Copy the centre’s link** and **Download the picture**. Staff can post the picture in WhatsApp groups, or download it and print it as a flyer (1080 × 1350, a 4:5 portrait).

The picture (`src/share/centre.ts`, served at `/share/centres/<slug>.png`) shows the logo, “Admissions open 2027–28” (the school year admissions are open for when the site is published; from November, the next one), the centre's name and area, each program the centre runs with its ages and its batch times there (batches at the same times are shown once; when a program has several, each line says which batch and, where they differ, its days), the address with the PIN code, the centre's phone, and a QR code with “Scan to book a visit” and the short link. It is made again every time the website is published, from the centre's details and batches (admin panel → Branches, or Your branch), so a change of timings or phone number reaches the picture on the next **Publish**. With many programs or batches the writing gets smaller to fit; a program without batches says “Call us for timings”.

The QR code opens the centre's “Book a visit” form (`/branch/<slug>#enquire`) with the tags `utm_source=poster`, `utm_medium=qr` and `utm_campaign=<slug>`, so a visit that starts from a poster is told apart from other visits: the Calls page shows its taps as coming from `poster / qr / <slug>`, and an enquiry sent after it shows as **Poster (QR code)** with the centre as its campaign, in Submissions and in LITMUS (see [Where enquiries come from](#where-enquiries-come-from)).

### Colour themes

The site has seven colour themes, one for each day of the week. Each one changes the page background, colours, heading font and the little doodles in the banners and page margins:

| Theme | `?theme=` | Colours and doodles |
| --- | --- | --- |
| **Space Explorers** | `space` | A dawn sky in lavender and peach; a rocket, planets, a waving alien and a helmet. Stars at night |
| **Tinker Lab** | `tinker` | Teal and tangerine; a robot, gears, magnets, building blocks and a bubbling flask |
| **Music Makers** | `music` | Raspberry and tangerine; a singing radio-robot, a drum, maracas and a trumpet |
| **Sky Garden** | `skygarden` | Sky blue and leaf green; a garden airship, a hot-air balloon, wind turbines and a sunflower |
| **Time Travellers** | `time` | Sunrise coral and turquoise; a baby dinosaur in goggles, a time machine, a castle and clocks |
| **Aurora** | `aurora` | Mint, lilac and pink northern lights; crystals, bubbles, fireflies and a shooting star |
| **Glow Forest** | `forest` | Mossy green and orchid; an owl with a lantern, a jar of fireflies, mushrooms and a snail |

The boxes on top (cards, the floating header, the footer, forms and pop-ups) are white frosted glass in every theme, or smoky dark glass in dark mode (below). In **Site settings → Look and feel**, choose which one visitors see:

| Setting | What visitors see |
| --- | --- |
| The same theme every day | The theme you pick under **Theme** |
| A set theme for each day of the week | The theme you pick for that weekday |
| A different theme each day, in turn | Everyone sees the same theme on a given day; it moves to the next ticked theme each day |
| A random theme on every visit | A random ticked theme each visit, never the same as that visitor's last one |
| A random theme for each new visitor, kept on their repeat visits | A random ticked theme on someone's first visit, then the same one whenever they come back |

A visit keeps one theme from page to page. To look at a theme yourself, add its `?theme=` name from the table above to any page address, like `?theme=space`; `?theme=auto` goes back to the setting. Like other changes, a new setting goes live when you press **Publish**.

**Dark mode.** Every theme also has a dark version: a deep night-time gradient in the theme's own colours, with smoky glass boxes and light text; buttons, badges and headings keep their bright gradients. **Site settings → Look and feel → Dark mode** chooses who sees it:

| Setting | What visitors see |
| --- | --- |
| Follow each visitor's phone or computer, with a light/dark button | Dark when their device is set to dark mode, light otherwise. The sun/moon button in the menu bar switches, and the site remembers their choice |
| Dark in the evening (7 pm to 6 am), with a light/dark button | Dark from 7 pm to 6 am by their own clock, light in the day; a page left open switches by itself. The button works as above |
| Light, with a button to switch to dark | Light, until they press the sun/moon button (remembered) |
| Light only | Light; no button |

To look at dark mode yourself, add `?mode=dark` to any page address (it works even when dark mode is off, so you can check it first); `?mode=light` shows light and `?mode=auto` goes back to the setting. Combine them: `?theme=aurora&mode=dark`. The admin panel itself stays light.

**Time of day and festival seasons** (both on unless switched off in **Look and feel**; `src/styles/seasons.css`):
- **Light that follows the time of day**: by each visitor's clock, a soft cool light in the morning (5–11), a warm golden glow in the afternoon (11–4) and a rosy one at dusk (4–7), over the theme's page background, in light mode. Preview with `?daypart=morning`, `afternoon` or `evening`.
- **Festive touches in festival seasons**: a string under the menu bar (marigolds and mango leaves for Diwali, colour splashes for Holi, fairy lights for Christmas to New Year, tricolour flags for Independence Day and Republic Day) and the season's colours in the page's glows. Diwali (four days before to two after) and Holi (the two days before) follow the festival dates (`src/data/seasons.ts`, from the same calendar as the greetings); 20 December to 1 January, 12–15 August and 23–26 January are fixed. Preview with `?season=diwali`, `holi`, `winter` or `tricolour`.
- **Motion**: as the page scrolls, cards and photos fade up, icon badges pop, photos settle in their frames and the underline under a heading's coloured words draws itself; the doodles drift at their own pace, and wiggle when tapped or clicked (`src/scripts/motion.ts`). Nothing moves for visitors who ask their device for reduced motion.

## One-time setup

Do these once, in this order. Commands are for PowerShell, run in the project folder (`C:\Users\abhis\crossmaze-website`).

### 1. Firebase console (console.firebase.google.com → project `crossmaze-website`)

1. **Upgrade to the Blaze plan** (Cloud Functions and Storage need it). A school website's traffic normally stays within the free allowance; set a budget alert to be safe.
2. **Authentication → Get started → Sign-in method:** enable **Email/Password**. Under **Settings → Authorized domains**, add `www.crossmaze.in` and `crossmaze.in`. (Optional: to also offer “Continue with Google”, enable Google there and add the GitHub variable `PUBLIC_ADMIN_GOOGLE_SIGNIN` = `true`.)
3. **Firestore Database → Create database** in **production mode**, location **asia-south1 (Mumbai)**.
4. **Storage → Get started** (production mode, same location). Note the bucket name shown (e.g. `crossmaze-website.firebasestorage.app`).
5. **Project settings → General → Your apps → Add app → Web** (any nickname). The admin panel loads this config automatically on Firebase Hosting.

### 2. A GitHub token for the Publish button

The Publish button asks GitHub to run the deploy, so it needs a token that can start workflows on this repository (and nothing else).

1. On github.com, click your profile picture → **Settings** → **Developer settings** (bottom of the left menu) → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. **Token name:** `Crossmaze website publish`. **Expiration:** 1 year (put a reminder in your calendar to renew it).
3. **Resource owner:** `learn-crossmaze` (the organization, not your personal account).
4. **Repository access:** *Only select repositories* → `crossmaze-website`.
5. **Permissions:** under *Repository permissions*, set **Actions** to **Read and write**. (*Metadata: Read-only* is added automatically.)
6. **Generate token** and copy it (it starts with `github_pat_` and is shown only once).
7. If the organization requires approval, an owner approves it under the organization's **Settings → Personal access tokens → Pending requests**.

Then save it in Firebase (paste when asked; the input is hidden):

```powershell
npm ci
npm ci --prefix functions
npx firebase-tools login
npx firebase-tools functions:secrets:set GITHUB_DISPATCH_TOKEN
```

When the token expires, create a new one the same way and run the last command again (then `npx firebase-tools deploy --only functions`).

### 3. Deploy the database rules and functions

```powershell
git pull
npm ci --prefix functions
npx firebase-tools deploy --only firestore,storage,functions
```

Run these again whenever `firestore.rules`, `storage.rules` or anything in `functions/` changes. The first time a function gets its own address on the website (`/api/…` in `firebase.json`), press **Publish** once afterwards, which connects the two. The deploy needs every secret the functions use: besides `GITHUB_DISPATCH_TOKEN` (step 2) that is `BLOG_WRITER_TOKEN` (Blog → “Ask for a draft”); if it asks for one you don't use, type any word, and that feature simply stays off. Website changes deploy automatically (step 5).

The first deploy that includes `forwardSubmission` (the function that sends each saved submission to LITMUS) also sets up Firestore events for the project. If it stops and asks you to retry in a few minutes, wait and run the same command again.

### 4. GitHub repository settings (Settings → Secrets and variables → Actions)

- **Secret** `FIREBASE_SERVICE_ACCOUNT_CROSSMAZE_WEBSITE`: a service-account key (Firebase console → Project settings → Service accounts → **Generate new private key**; paste the whole JSON file). Then give that account (`firebase-adminsdk-…@crossmaze-website.iam.gserviceaccount.com`) these roles in Google Cloud console → **IAM & Admin → IAM** → pencil icon: **Firebase Admin**, **Cloud Run Viewer** and **API Keys Viewer**. The deploy needs them to read content, download photos and publish the site.
- **Variable** `ADMIN_EMAILS`: your email (comma-separate several). These people are added as admins on the next deploy.
- **Variable** `FIREBASE_STORAGE_BUCKET`: only if your bucket isn't `crossmaze-website.firebasestorage.app`.

### 5. First deploy

Merge this branch into `main`. The first deploy copies the current website content and photos into Firestore and Storage, adds the `ADMIN_EMAILS` admins, and publishes the site. After that, **the admin panel is the place to edit content**: the `content/*.json` files in the repository are only the starting copy.

Then go to `/admin`, choose **Create an account** with one of the `ADMIN_EMAILS`, and click the verification link Firebase emails you (check spam). After that, sign in normally. New admins you add on the Admins page do the same.

### 6. Point the domain

crossmaze.in is registered at **GoDaddy**, but its DNS (the records saying where the website and the email live) is run by **Wix**: GoDaddy points the domain at Wix's nameservers `ns6.wixdns.net` and `ns7.wixdns.net`. The move happens in two separate evenings, so only one thing changes at a time:

1. **Evening 1: DNS moves to GoDaddy** (done 25 October 2026). The records the school uses, rebuilt at GoDaddy; the website still shows the old Wix site.
2. **Evening 2 (2 days to 2 weeks later): the website moves** (done 26 October 2026: www.crossmaze.in served the new site with its own certificate about 30 minutes after the change, and crossmaze.in forwarded to it a few minutes later). Two records at GoDaddy change to the new site.

The email is on **Zoho** (US data centre, zoho.com, at the switch; India data centre, zoho.in, since December 2026) and keeps working throughout: its records are copied exactly and never edited. **`www.crossmaze.in` is the main address**; `crossmaze.in` redirects to it, as it does today. The site, sitemap and LITMUS already use www, so no code changes at the switch. Old Wix addresses that people or search engines know are redirected in `firebase.json` (`/home`, the Wix sitemaps, `/admission`, `/transport`, `/onboarding`, `/onboarding-staff`, and the old photo gallery `/gallery/…`, which goes to About and its “Life at Crossmaze” photos), and the Google, Bing and Facebook verification tags from the Wix home page are in `BaseLayout.astro`, so those accounts stay verified. The old Wix parent feedback forms (`/feedback`, `/feedback/ptm`, `/feedback/sports-day`…) and transport requests go to LITMUS's parent portal, its staff forms (`/feedback/employee`, employee onboarding) to the staff portal, and its back-office pages (`/admin/…`, `/documents`, payments) to LITMUS's sign-in; `www.crossmaze.in/admin` itself becomes the website's admin panel.

**The records**: [`dns/crossmaze.in.zone`](dns/crossmaze.in.zone) is the master copy, checked against Wix's list and live DNS (last on 19 December 2026, after Zoho moved to its India data centre):

| Records | What they are |
| --- | --- |
| A `@` → `185.230.63.107`, CNAME `www` → `pointing.wixdns.net` | The website: the old Wix site (Wix's values for DNS hosted elsewhere) until evening 2 |
| MX `@` 10 `mx.zoho.in`, 20 `mx2.zoho.in`, 30 `mx3.zoho.in`; TXT `@` `v=spf1 include:zohomail.in include:one.zoho.in ~all` | Where email is delivered, and who may send as @crossmaze.in (the only `v=spf1` record) |
| TXT `zoho._domainkey`, `1522905413783._domainkey`, `1121755._domainkey` | Zoho Mail, Zoho Books and ZeptoMail (now Zoho CPaaS) signature (DKIM) keys |
| CNAME `bounce-zem`, `mail`, `forms` | ZeptoMail (now Zoho CPaaS) bounces, Zoho webmail and Zoho Forms |
| TXT `_dmarc` `v=DMARC1; p=none;` | Email policy: no enforcement, as today |
| CNAME `litmus`, `parent`, `employee`, `staging`; TXT `_acme-challenge.staging` | LITMUS |

Wix's own email records are not copied: the CNAMEs `s1._domainkey`, `s2._domainkey`, `sel1._domainkey`, `sel2._domainkey` and `sg` only let Wix send newsletters and automatic replies as @crossmaze.in (Zoho uses none of them), and Wix's `_dmarc` CNAME (to `_dmarc.wixemails.com`, the same `p=none` but with reports going to Wix's supplier) is replaced by your own TXT.

**Never** edit the email rows, use Zoho's “Log in to my DNS” (it rewrites them), press **Add Forwarding** at GoDaddy (it moves the nameservers at once and locks the A record), or accept a GoDaddy offer to set up email, a website or a “connection” for crossmaze.in.

**How GoDaddy's record forms work**: **Name** is the part before `.crossmaze.in` (`zoho._domainkey`, `www`…); `@` is the domain itself. Paste values without quotes, without a full stop at the end and without `https://`; an MX's priority goes in its own box. TTL: **1/2 Hour** for the A `@` and www rows, **1 Hour** for the rest.

**Before evening 1**

1. Keep screenshots of Wix → Domains → crossmaze.in → Manage DNS records and of Zoho Mail Admin (mailadmin.zoho.com) → Domains → crossmaze.in → Email Configuration (MX, SPF, DKIM, all green).
2. Export what the old Wix site holds (Forms submissions, Contacts, the CMS collections) and its list of redirects (Wix dashboard → **SEO** → **Tools and settings** → **URL Redirect Manager** → **More Actions → Export redirects**; any old address not yet in `firebase.json` can then be added before evening 2). Check the Wix Premium plan's end date (Premium Subscriptions): it has to last until two weeks after evening 2, because undoing evening 2 sends the website back to it. In Wix → **Automations** switch off only the ones that email parents or other visitors (such as a thank-you to parents who fill in the old enquiry form), and in **Email Marketing** cancel any scheduled campaign: from evening 1 Wix can no longer sign those emails as crossmaze.in, so they could land in spam. Leave on the ones that email you or your team when a form is submitted: Wix sends those from its own address (notifications@wix-forms.com), so enquiries from the old form keep reaching you.
3. GoDaddy: 2-step verification on (for at least a day), the account's email address not an @crossmaze.in one, nothing in **My Products** (email, website builder, email forwarding) linked to crossmaze.in, and crossmaze.in → DNS → **Forwarding** showing “Not set up” with only **Add Forwarding** buttons (look only; never press them). If a forward is listed there, delete it on evening 1 straight after step 5, before step 6.
4. GoDaddy → Domain Portfolio → **Settings → DNS Templates → Add**: name it `crossmaze-zoho`, **Add individual records**, and enter the 18 records from `dns/crossmaze.in.zone`. If GoDaddy refuses any row, stop and ask for help rather than changing the value. Press **Save**, never Apply, and compare the finished list with the file: each DKIM key must begin and end exactly as on its row. Then download the file to the computer you'll use on evening 1 (on GitHub, open `dns/crossmaze.in.zone` → **Download raw file**) for step 7's fallback.

**Evening 1: move the DNS** (one sitting of about 15 minutes, phone at hand for the codes)

5. GoDaddy → crossmaze.in → **DNS → Nameservers → Change Nameservers → GoDaddy Nameservers (recommended)** → Save, tick the box, Continue, enter the code. Note the two `…domaincontrol.com` nameservers it now shows. Many networks follow within 15–30 minutes, so go straight on.
6. **DNS Records**: take a photo of what GoDaddy has put there (if the page still says it can't display your DNS information, refresh after a minute; only if it still says so 10 minutes after the switch, undo as in step 8). If a service name with **Remove** shows above the list, remove it. Then **Actions → Apply DNS Template → crossmaze-zoho → Overwrite existing records** → Apply.
7. Compare the list with the file: the 18 records, plus GoDaddy's own NS and SOA (and possibly `_domainconnect`, which can stay). Delete anything else: an A record shown as “Parked” or “WebsiteBuilder Site”, `www` → `@`, an MX on secureserver.net or outlook.com, a second `v=spf1`, any `_dmarc` TXT except your own `v=DMARC1; p=none;` (GoDaddy's says `p=quarantine` and `onsecureserver.net`), `email` or `ftp` CNAMEs. There must be exactly one A `@` (`185.230.63.107`) and exactly one `_dmarc` record. If the template can't be applied: delete every record in the list except NS, SOA and `_domainconnect` (an import only adds records and fails on any clash, and a GoDaddy MX left in place would take Zoho's mail), then **Actions → Import Zone File** with the downloaded `crossmaze.in.zone`, and compare again.
8. If something isn't right and can't be fixed within 10 minutes of the switch, undo: **Nameservers → Change Nameservers → I'll use my own nameservers** → `ns6.wixdns.net` and `ns7.wixdns.net`. Wix still has every record, so this restores everything.
9. Straight after step 7, check what GoDaddy itself gives out (the other checks tonight may still read Wix's copy, which has the same website and Zoho records, so they can't catch a mistake at GoDaddy). On https://www.digwebinterface.com, under Nameservers choose **Specify myself** and type the first `…domaincontrol.com` nameserver from step 5. Put the names in **Hostnames**, one per line, pick the **Type** and press **Dig**: `crossmaze.in` with Type MX (the three Zoho rows); `crossmaze.in`, `_dmarc.crossmaze.in`, `zoho._domainkey.crossmaze.in`, `1522905413783._domainkey.crossmaze.in` and `1121755._domainkey.crossmaze.in` with Type TXT (exactly one `v=spf1`; for `_dmarc` exactly one answer, `v=DMARC1; p=none;`, and nothing saying `p=quarantine` or `onsecureserver.net`; and each key exactly as in the file, ending `IDAQAB`); `www.crossmaze.in`, `mail.crossmaze.in` and `bounce-zem.crossmaze.in` with Type CNAME. Every answer must match the file. If a lookup comes back empty, Dig again 5 minutes later; if a value is wrong, fix that record at GoDaddy or undo (step 8).
10. Half an hour later: https://www.crossmaze.in still opens the old site; https://mail.crossmaze.in, https://forms.crossmaze.in and https://litmus.crossmaze.in open. In Zoho Mail Admin → Email Configuration press Verify on MX, SPF and DKIM (all green), send a mail from an outside Gmail to admission@crossmaze.in and reply from Zoho, and send a test enquiry from the old site's form and check that Wix's alert reaches your inbox. Tonight https://dns.google/resolve?name=crossmaze.in&type=NS may still show `wixdns.net`, or switch between the two pairs when you refresh: networks remember Wix's answer for up to a day, and Wix still has the same website and Zoho email records. That is normal and no reason to undo, as long as GoDaddy's Nameservers page lists the `domaincontrol.com` pair. Do these checks again the next day and the day after, and for a month look at GoDaddy's DNS Records page once a week for anything new that GoDaddy adds itself, such as an MX on secureserver.net or a second `_dmarc` with onsecureserver.net, and delete it (keep NS, SOA, `_domainconnect` and the records you add in steps 12 and 13). If a check fails after tonight, don't switch the nameservers back (step 8 is only for the first evening): compare GoDaddy's list with the file again, as in step 7, and edit, add or delete the row that differs (copy values from the file). Until evening 2, change nothing in Wix's domain settings (switching off an automation or campaign, as in step 2, is fine); at GoDaddy add only the TXT records of steps 12 and 13; and ignore anything Wix suggests (“reconnect”, “use Wix nameservers”, “Unassign”, “Reset”).

**Before evening 2** (at least 2 days after evening 1, when https://dns.google/resolve?name=crossmaze.in&type=NS and https://www.digwebinterface.com/?hostnames=crossmaze.in&type=NS&ns=all&short=on show only `domaincontrol.com` names, no `wixdns.net`; and before about 20 November 2026, when the old site's certificate is due to renew)

11. Firebase console → **Authentication → Settings → Authorized domains**: make sure `crossmaze.in` and `www.crossmaze.in` are listed (the admin panel's sign-in only works on listed domains).
12. Firebase → **Hosting → Add custom domain** → `crossmaze.in`, tick **Redirect to** `www.crossmaze.in` → **Advanced setup**, **DNS**. Do this one first: proving you own `crossmaze.in` proves `www` too. At GoDaddy add two new TXT records: `@` `hosting-site=crossmaze-website` (exactly as Firebase shows; a second TXT `@` beside the SPF, never merged into it; keep it for good, Firebase renews the certificate with it) and `_acme-challenge` with the token. Half an hour later, https://dns.google/resolve?name=crossmaze.in&type=TXT must show two separate values next to `"data":`, the SPF exactly as in the file and `hosting-site=…`. If the SPF has gone or changed, fix it at GoDaddy at once (one TXT `@` row holding exactly the SPF, `hosting-site=…` in a row of its own); if only `hosting-site` is missing, wait and check later, without adding it twice. Then press **Verify** (again an hour later if Firebase can't find the records yet; if it shows a new `_acme-challenge` value, **edit** that row at GoDaddy and Verify again), and wait until **crossmaze.in → View** has moved from **Prepare domain** to **Direct to Hosting**. The changes that screen lists are evening 2's.
13. **Add custom domain** → `www.crossmaze.in` (leave “redirect” unticked) → **Advanced setup**, the **DNS** challenge. At GoDaddy add TXT `_acme-challenge.www` with the code Firebase shows, and press **Verify** half an hour later, so www's certificate can be ready before evening 2. If Firebase lists a `hosting-site=…` TXT whose host is `www.crossmaze.in`, skip it: www holds a CNAME, which can't share its name, and changing that CNAME on evening 2 completes the setup (until then Firebase may show www as **Needs setup**). Firebase doesn't wait for ever for a domain to be connected, so hold evening 2 within two weeks of these steps.

**Evening 2: move the website** (about 15 minutes, a quiet evening)

14. GoDaddy → DNS Records: **edit** the A `@` record from `185.230.63.107` to the IP Firebase shows (today `199.36.158.100`). Keep exactly one value; don't delete the record, even if Firebase lists it under “remove”.
15. **Edit** the `www` CNAME from `pointing.wixdns.net` to `crossmaze-website.web.app`, even if Firebase's screen for www asks for an A record: the CNAME reaches the same servers and proves ownership. Change nothing else. (Only if Firebase still won't connect www hours later: delete the `www` CNAME and add an A `www` record with the same IP as `@`.)
16. Refresh Firebase → Hosting until both domains say **Connected** (minutes to a couple of hours, at most 24). Until www does, https://www.crossmaze.in may show the old site, an error page or a “Your connection is not private” warning on some devices: normal, change nothing. If the new site itself is broken, or www still isn't Connected 3 hours later, undo: A `@` back to `185.230.63.107` and `www` back to `pointing.wixdns.net` (the old Wix site returns within about 30 minutes; never Unassign the domain in Wix, which this relies on).

**After**

17. https://www.crossmaze.in shows the new site with a padlock; http://crossmaze.in, https://crossmaze.in and http://www.crossmaze.in all end there. /home goes to /, /admission to LITMUS.
18. Sign in again at www.crossmaze.in/admin (sign-ins are kept per address). Send a test enquiry from /contact and check Submissions and LITMUS. On your phone, tap Call on the site and pick a centre (you don't need to make the call), then check the tap appears on the admin's Calls page.
19. Email: from an outside Gmail, write to admission@, care@ and admin@crossmaze.in and reply from Zoho. In Gmail on a computer, open each **reply that came from Zoho** → **⋮** → **Show original**: SPF, DKIM and DMARC should say PASS. Zoho Admin → Email Configuration: Verify on MX, SPF and DKIM.
20. Google Search Console: submit `https://www.crossmaze.in/sitemap-index.xml`. Update the website link on each centre's Google Business Profile, Facebook and Instagram. Update `dns/crossmaze.in.zone` with the two new website rows and the Firebase TXT records.

**Leaving Wix** (done 26 October 2026, the evening of the switch; the plan was at least two weeks after evening 2): Wix → Domains → crossmaze.in → **Remove from Wix**, then cancel the Premium plan (and any other Wix subscription, such as business email). Nothing changes at GoDaddy: Wix's own records were never copied there.

## LITMUS integration

Set the LITMUS URL and key in the admin panel (**Connections → LITMUS**), then press **Send test**. For each submission, LITMUS receives:

```http
POST <LITMUS URL>
Content-Type: application/json
X-Crossmaze-Submission-Id: 9fQx2kL…        ← same on retries; use it to ignore duplicates
<header name>: <key>                        ← as set in the admin panel, e.g. Authorization: Bearer …

{
  "id": "9fQx2kL…",
  "type": "admission_enquiry",              ← or "job_application"
  "submittedAt": "2026-10-07T10:15:00.000Z",
  "source": { "site": "www.crossmaze.in", "page": "/branch/crossmaze-neotown" },
  "data": {
    "parent_name": "…", "phone": "…", "email": "…", "child_name": "…", "child_age": "…",
    "program": "Nursery", "branch": "Crossmaze – Neotown", "batch": "Morning · 9:00 am – 12:30 pm", "message": "…"
  }
}
```

Job applications send `name, phone, email, position, branch, experience, qualification, resume_link, resume_file, about`. `resume_link` is a private link to the resume the applicant uploaded (PDF, Word or a photo, up to 5 MB) and `resume_file` is its file name. The file is stored in Cloud Storage under `resumes/`; only admins can open it in the panel, and anyone given the link can download it, so treat the link like the resume itself. Deleting an application in Submissions also deletes its resume. LITMUS should reply with any 2xx status. Failed deliveries are retried every 30 minutes (up to 6 times), shown as “LITMUS failed” in Submissions, emailed to the full admins (see below), and can be resent by hand. Submissions that arrive before LITMUS is set up are kept, and **Send unsent to LITMUS** delivers them later.

The website doesn't wait for LITMUS: `submit` saves the submission (and the resume) and thanks the visitor at once, and `forwardSubmission` sends it to LITMUS a moment later, when Firestore tells it a submission was saved. A submission still “Sending…” after 10 minutes (if `forwardSubmission` didn't run) is picked up by the 30-minute retry.

The form fields and validation live in `functions/lib/forms.js`; the delivery code is `functions/lib/litmus.js`.

### Email alerts (Zoho CPaaS)

The same settings send the **blog draft review emails** (see Blog above).

When a submission can't be sent to LITMUS, every full admin (admin panel → Admins, not branch admins) gets one email with everything the visitor filled in, the page and a link to Submissions, so the school can call them back while the website keeps trying. It is sent once per submission, not on every retry (again only if that email failed), and the submission's LITMUS card in Submissions says whether the admins were emailed. Alerts go through [Zoho CPaaS](https://www.zoho.com/cpaas/), Zoho's service for emails sent by websites and apps, called ZeptoMail until 2026 (accounts, Agents, keys and verified domains carried over). The code is `functions/lib/zeptomail.js` and `functions/lib/alerts.js`.

To set it up (the school's Zoho account is in the India data centre since December 2026, so Zoho CPaaS is at cpaas.zoho.in; the US account's key stopped working then, with “Sender address not verified”):

1. In Zoho CPaaS → **Agents**, open the agent (or add one, e.g. `Crossmaze website`) and check that **crossmaze.in** shows as verified under **Domains**. crossmaze.in already has the records from its ZeptoMail days (the `bounce-zem` CNAME and a DKIM key, in `dns/crossmaze.in.zone`), so it should be. If Zoho CPaaS asks for a record that isn't there, add it at GoDaddy and to `dns/crossmaze.in.zone`, and don't change the existing email records.
2. In the same agent → **SMTP/API** → **API Setup**, copy the **Agent key** (the API key; a ZeptoMail Send Mail token still works) and the API address (`https://cpaas.zoho.in/v1.1/email`; ZeptoMail's `https://api.zeptomail.in/v1.1/email` also still works).
3. In the admin panel → **Connections → Email alerts**: tick **Email the admins…**, paste the key, enter the From address (on crossmaze.in, e.g. `noreply@crossmaze.in`) and press **Save**, then **Send me a test**. The test goes to the admin who presses it; check the inbox and the spam folder.

The key is kept in Firestore at `private/zeptomail` (the name from before the rename), which only full admins can read (the website and branch admins can't). With Email alerts off, failures are only shown in Submissions.

## Festival greetings

On 31 festivals and special days the website greets visitors by itself, with nothing to do on the day:

- **National days:** New Year, Republic Day, Independence Day, Gandhi Jayanti, Kannada Rajyotsava.
- **School and children's days:** Women's Day, World Health Day, Earth Day, Mother's Day, World Environment Day, Father's Day, International Yoga Day, Doctors' Day, National Sports Day, Teachers' Day, Children's Day.
- **Festivals:** Makar Sankranti and Pongal, Holi, Ugadi, Good Friday, Ram Navami, Mahavir Jayanti, Eid al-Fitr, Raksha Bandhan, Janmashtami, Onam, Ganesh Chaturthi, Dussehra, Diwali, Guru Nanak Jayanti, Christmas.

**What visitors see, only on the day (India's date):**
- A slim glass bar at the top of every page: the greeting, a short wish and a **See our card** button. Closing it hides it for the rest of the day.
- The pop-up opens from **See our card** and, on the home page, by itself 5 seconds after the page opens (once a day for each visitor; not while they are typing in a form, or after they closed the bar):
  - **Left:** that year's card, with **Share on WhatsApp** and **Download**. On phones, sharing sends the picture itself; on computers it opens WhatsApp with a link, and the card can be downloaded.
  - **Right:** what the day is about, what little ones can learn from it, a **Try this at home** activity, a link to the school's blog post about last year's celebration (when there is one with the festival's name in its title), and **Admissions are open for 2027–28** with a **Book a school visit** button.
- **The admissions year** works itself out: until October it is the current year, and from November the next one. It is never shown on Good Friday, which has a quiet card and words.

**Every year is different.** Each day has at least two card designs that take turns by year. The arrangement (how many kites, where the balloons are) is worked out from the year, and the colours follow the website's colour theme of the day. Wishes and activities also take turns. Nobody draws or uploads anything: the browser draws the card when the page opens.

**Dates:**
- Fixed dates and Mother's/Father's Day (second/third Sunday) are worked out by the site.
- Festivals that move each year come from Google's public calendar of Indian holidays. Every build reads it (`scripts/festival-dates.mjs`) into `src/greetings/dates.json`, which is kept in the repository with dates to 2031. So greetings keep working even if Google can't be reached or nobody publishes for years.
- Islamic dates (Eid) are provisional until the moon is sighted; a later publish picks up Google's corrected date.

**Settings:** admin panel → Site settings → **Festival greetings**:
- switch greetings off;
- hide the admissions line;
- stop the card opening by itself on the home page, or change how many seconds it waits;
- see every greeting for this year or the next two before the day, and untick **Show on the website** for any day the website should skip; under each card, **Try another** makes a brand-new card from the day's own symbols (diyas, rangoli and lanterns for Diwali, the Ahimsa hand and Jain temple for Mahavir Jayanti…) in a new layout, every time you click (the card maker, `src/greetings/maker.ts`, with each day's symbols in `src/greetings/kits/`), **Words on the card** replaces the wish, and **Upload my own picture** puts a photo of your own behind the logo and greeting panel. **Use this card** keeps the change for that year only (next year starts automatic again) and **Back to automatic** undoes it: admin panel → **Festival greetings** (full admins only; there is no public preview, so nobody sees a greeting early). Like other settings, a change reaches the website when you press **Publish**; there is no nightly job, because each visitor's browser checks the date itself.

**Code:** `src/greetings/` holds the list of days (`occasions.ts`), the words (`text.ts`), the drawings (`designs/`), the card (`card.ts`) and the pop-up (`ui.ts`); the bar is `src/components/Greetings.astro`. The card fonts (Fredoka and Nunito, SIL Open Font License) are in `public/fonts/`.

To add a day:
1. Add it to `occasions.ts` (a fixed date, or its name as Google's calendar writes it).
2. Add its words to `text.ts`.
3. Add at least two designs to a file in `designs/`.

Link previews when the site is shared keep the usual picture: changing them on the day would need a scheduled rebuild, which would also publish admin edits that were saved but not yet published.

## Developing

Requires Node.js 22.23.4 or newer (Astro stops on older versions).

```sh
npm install && npm install --prefix functions
npm run dev            # http://localhost:4321 (forms fall back to email; /admin needs .env, see below)
npm run build          # type-check + build to dist/
npm test               # functions unit tests, and the chat's two lists
npm run test:rules     # security rules tests, and the chat's switch, limits, second try and privacy (needs Java 25 or newer for the emulators)
```

**Full local copy with the Firebase emulators** (no real data touched):

```sh
# build the admin panel pointed at the emulators
PUBLIC_FIREBASE_EMULATORS=true PUBLIC_FIREBASE_API_KEY=demo PUBLIC_FIREBASE_PROJECT_ID=demo-crossmaze \
PUBLIC_FIREBASE_STORAGE_BUCKET=demo-crossmaze.appspot.com PUBLIC_FIREBASE_AUTH_DOMAIN=127.0.0.1 npm run build
npx firebase-tools emulators:start --project demo-crossmaze      # site + /admin on http://127.0.0.1:5000
# in another terminal: copy the content in, and make yourself an admin
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 FIREBASE_PROJECT_ID=demo-crossmaze \
FIREBASE_STORAGE_BUCKET=demo-crossmaze.appspot.com ADMIN_EMAILS=you@example.com node scripts/sync-content.mjs --seed-if-empty
```

**Updating packages:** run `npm audit` here and in `functions/` (two separate lists), then `npm audit fix` without `--force`. `overrides` in `package.json` gives a few packages a newer version than their parents ask for. In December 2026 the parents had the security fix only in a bigger update (`firebase` 13, a later `satori`) or not at all (`svgo`):

- `@grpc/grpc-js`, for Firestore in `firebase`. Only the rules tests use it; the admin panel runs Firestore's browser version.
- `css-select` and `css-what`, for `svgo`. Astro brings it along; this site doesn't use it.
- `fflate`, for `satori`, which draws the share pictures.

After updating `firebase`, `svgo` or `satori`, take its entry out, run `npm install` and `npm audit`, and put it back only if the warning returns. Package updates in `functions/` reach the server only when the functions are deployed (step 3).

### How content flows

- `content/*.json` is what the site is built from. `src/data/*.ts` loads it; image fields are paths under `src/assets/`.
- `scripts/sync-content.mjs` runs before every deploy. It pulls Firestore content into those JSON files and downloads new photos into `src/assets/cms/`, which isn't committed. Astro then resizes the photos and converts them to WebP.
- A field that's new in `content/site.json` or `content/sections.json` (such as a new page section) is copied into Firestore on the next deploy from `main`, so it appears in the admin panel. Pull-request previews use the repository's copy without writing to Firestore. A new field on the items of a list (branches, programs, jobs) is not copied: it is empty until someone fills it in the admin panel, unless a content update (below) gives it a value, as `2026-10-26-program-also-called` does for Junior KG's and Senior KG's **Also called** (an update from an empty field applies only while the field has never been set; one cleared in the admin panel counts as edited).
- Founders (`founders` in `content/site.json`) used to be a list of names, and the live database keeps those names until Site settings is next saved. A name is read as a founder with only a name by the site (`src/data/founders.ts`), the admin panel (the field's `fromText` in `src/admin/schemas.ts`) and `scripts/sync-content.mjs`, so both shapes work. A content update that changes the founders compares them the same way (a name, a founder saved without its empty fields and the repository's copy with every field all match), so it applies unless someone has changed them in the admin panel. `showFounders` was added later too: deploys from `main` copy it into Firestore switched off.
- **Changing existing copy from the repository** (reworded text, a corrected phone number) needs a content update, because the live text is in Firestore and each deploy overwrites `content/*.json` with it. Edit the JSON, then run `node scripts/content-update.mjs <id> "<what changed>"` before committing (it compares with the last commit; pass another git ref as a third argument, e.g. `origin/main`). It writes `content/updates/<id>.json`, one entry per changed field. Pull-request previews show the change without saving it. The next deploy from `main` saves it to Firestore once, and only where Firestore still has the old text, so anything edited in the admin panel is kept. The deploy log lists what was updated and what was kept. Photos inside a list that changes as a whole (such as each facility's photo) are included and copied to Cloud Storage when the update is saved; other photo fields and new items, such as a branch or a job, are added in the admin panel.
- **A blog post written in the repository** goes in `content/posts.json` with `"hidden": true` and its photos in `src/assets/blog/<slug>/`; the same `content-update.mjs` run turns each new post into an `add` entry. The next deploy from `main` adds it to the admin panel's Blog as a draft with its preview link (once: only while no post has that address, so deleting it in the admin panel is final), and copies its photos to Cloud Storage. Pull-request previews build it without saving it.
- `scripts/report-publish.mjs` tells the admin panel whether a deploy succeeded.
- Colour themes: the tokens in `src/styles/global.css` are Space Explorers, the default theme (the first in `src/data/themes.ts`); `src/styles/themes.css` overrides them for the other themes, and `src/data/themes.ts` lists each theme's fonts (from Google Fonts; Aurora's heading font is in `src/assets/fonts/`) and browser-bar colours. “A different theme each day” goes down that list, whose neighbours look clearly different. A script at the top of `layouts/BaseLayout.astro` picks the theme and light or dark (`<html data-theme="…" data-mode="light|dark">`) in the browser before the page is drawn. Dark colours: `:root[data-mode='dark']` in global.css (Space Explorers at night, plus the smoky glass and shadows every theme shares) and `:root[data-theme='…'][data-mode='dark']` in themes.css, which must re-set every colour token the theme's light block sets. The heading fonts run from narrow to very wide: `font-size-adjust` on `:root` draws them all with letters as tall as Nunito's, so titles and buttons take about the same room in every theme.
- A new colour theme needs: an entry in `src/data/themes.ts`, its light and dark blocks in `src/styles/themes.css`, its doodles, and its greeting-card colours in `src/greetings/palettes.ts`. The admin panel lists it by itself.
- Doodles: each theme draws its own set in `src/components/doodles/<theme>.ts` (the slots are described in `shared.ts`: 4 for the home banner, 3 for other banners, 6 for the sections, and the home title's underline), listed in `themeDoodles` in `src/components/doodles/index.ts`. The build turns every drawing into a small file, `/doodles/<hash>.svg` (named after its content, so it can be cached for good), and the CSS that picks the current theme's set by day or at night. Check a set with `npm run dev` and `?theme=<id>&mode=light|dark`.
- The admin panel lives in `src/admin/`. Its forms are generated from `src/admin/schemas.ts`, so adding a field there and in `src/data/content.ts` is all it takes.
- Who can do what is decided by `firestore.rules` and `storage.rules`: full admins are listed in `admins/{email}`, branch admins in `branchAdmins/{email}` (`branches`: the branch slugs whose `centerHead` they may change). Blog posts record their writer in `createdBy`. The panel's menu (`NAV` in `src/admin/AdminApp.tsx`) only hides pages; the rules are what stop a branch admin, so test them with `npm run test:rules`.

## Prospectus

Families read the school's 24-page prospectus at `www.crossmaze.in/prospectus`. The enquiry form's thank-you message links to it, and so do LITMUS's emails to new enquiries. It can be read but not downloaded: the website only has pictures of its pages, and search engines are told to skip it.

It follows the website by itself: each **Publish** makes it again when something in it changed (`scripts/prospectus.mjs`), and the full admins get an email with what changed, because printed copies are then out of date. If it can't be updated, the last good version stays online and the email says what needs attention. The emails use **Connections → Email alerts**. Dashboard → **Prospectus** shows its state and has the PDFs, for the school and for the printer. How it is made: [prospectus/README.md](prospectus/README.md).

## Search (SEO)

What the code does, from the content in the admin panel:

- **Titles** name the service and the place. About 60 characters show in Google.
  - Home page: “Crossmaze Preschool & Day Care in Electronic City & Begur, Bengaluru”.
  - Each branch page: “Preschool & Day Care in <area> | Crossmaze”, with “, Electronic City” added when the address is there but the area doesn't say so (the short name stands in for an empty area). A title over 65 characters is shortened until it fits: a long area keeps its first and last parts (“Neotown, Electronic City”), then the short name stands for the area (“SNN Greenbay, Electronic City”), then “ | Crossmaze” goes (Neeladri Nagar). The branch's **Title in Google** overrides all of this.
  - Branches, Our Programs, About, Careers and Contact have their own titles (“Preschool & Day Care Centres in Electronic City & Begur”, …). Our Programs uses the programs' other names (“LKG”, “UKG”) in place of their names, so an **Also called** should be a name parents search for.
  - Other pages: “<page> | Crossmaze”.
- **Descriptions** come from the page's own facts: each branch page's from its area, programs, opening hours (when its facts show one range) and phone, leaving out the days and then the hours when it would be over 160 characters; Contact's from the main phone and admissions email. The home page's is **Site settings → Description for Google** (Google shows about 155 characters of it).
- **Headings**: on the home and branch pages, the small lines above the title (“Preschool & Day Care”, then the place: “Neotown, Thirupalya” / “Electronic City · 560099”) are part of the page's main heading, which reads “Preschool & Day Care, Neotown, Thirupalya, Electronic City · 560099 Crossmaze – Neotown”. They are one under the other at every width, so the heading doesn't change height when the web font arrives.
- **Structured data** (what Google reads about the school, `BaseLayout.astro` and the pages): the school (`Preschool`, with its logo, main phone and main address), the website's name (home page), each centre (`Preschool` and `ChildCare`, with its own phone, address, map position, photos and, once every batch has its days, opening hours) linked to the school, the breadcrumbs on every page that shows them, and blog posts with their cover photo. The sitemap (`/sitemap-index.xml`) lists every page.

What stays with the school (the website can't do these):

- **Google Search Console** (the property verified through the old Wix tag, kept in `BaseLayout.astro`, and since 27 October 2026 a Domain property verified by the `google-site-verification` TXT row in `dns/crossmaze.in.zone`): submit `https://www.crossmaze.in/sitemap-index.xml`, ask Google to recrawl the home page and the branch pages after a deploy (URL Inspection → Request indexing), and check a branch page and a blog post in Google's Rich Results Test.
- **Google Business Profiles**: one per centre, claimed and verified by the school, with the same name, address and phone as its branch page, and the branch page as its website.
- **Directories** (Justdial, cretaclass and others) that still give an old address or number, such as Neeladri Nagar's old Malligue Residency address and +91 99020 68692, which the site doesn't use: ask them to correct it.
- **Opening hours for Google**: tick the days of every batch at a centre (Branches → Timings and batches); until then its page gives Google no opening hours.
- **Description for Google** (Site settings) is 216 characters; Google shows about 155, so a shorter one reads better.

## Confirmed by the school

On 19 October 2026 the school confirmed the following, so the site states them. Keep them in line with any later change:

- **Age for each class**: counted on 1 June: Play Group from 2 years, Nursery from 3, Junior KG from 4, Senior KG from 5. Day care is for 2 to 8 years, with or without a Crossmaze class.
- **Play Group**: children don't need to be toilet trained; staff change nappies and help with toilet training.
- **Food**: children bring a packed snack from home, and day care children a packed lunch too.
- **Day care**: a full day, after the morning class, after school for children from other schools (collected from the nearest drop point of their school bus), or on its own without a class. One adult for every six children, for the whole day, at every centre. Air-conditioned sleeping room and indoor play areas.
- **CCTV and the app**: every centre has CCTV, but the live view is for **day care parents only**. The Crossmaze Care parents' app is for every parent at every centre.
- **Senior KG**: no claim about school boards (State, CBSE, ICSE).

On 26 October 2026 the school also confirmed:

- **Timings and batches** on the branch pages are correct.
- **Facility photos**: the four stock photos (CCTV surveillance, Fire safe, Parents’ communication app, Trained caregivers) are licensed; the school bought them.
- **Enquiries** go to LITMUS, which sends the email alerts.
- **Feedback** from parents goes through the LITMUS parents portal; the old Wix feedback addresses redirect there (`parent.crossmaze.in`). The old staff addresses, such as `/onboarding-staff` and `/feedback/employee`, go to the employee portal (`employee.crossmaze.in`); both are in `firebase.json`.
- **Founders** are not shown on the website for now. They can be filled in later (admin panel → Site settings → About page: each founder's name, role, photo and a few lines), then switched on with **Show the founders on the About page** and published.

Later on 26 October 2026 the school confirmed:

- **Main phone**: +91 72599 21508 (admin panel → Site settings). It is the number search engines show for the school, and what Call buttons dial if the centre picker can't open. Each centre keeps its own number.
- **Main address**: the Neotown centre, in the **Kusumkunj** building: Kusumkunj, Site No 3/4, opposite G.M. Infinite, Thirupalya, Neotown, PIN 560099 (Site settings → Main address). Neotown's own address names the building too.
- **Neotown** is in **Electronic City**, near Thirupalya, in the **Kusumkunj** building (Site No. 3/4, opposite G.M. Infinite, Phase 1, as on the old site).
- **LKG and UKG**: Junior KG is also called LKG, and Senior KG UKG (admin panel → Programs → Also called). The programs keep their names, which the batches refer to.

On 27 October 2026 the school asked for:

- **WhatsApp per centre**: no common WhatsApp number (+91 72599 21508 is no longer used for WhatsApp). The WhatsApp buttons ask which centre, and a centre's own page goes straight to that centre (see [WhatsApp](#whatsapp)).

On 31 December 2026 the school confirmed:

- **Ananth Nagar** has in-house transport too. Its page on the website doesn't list it yet: tick **In-house transport** under admin panel → Branches → Ananth Nagar → Amenities, then publish.

On 2 January 2027 the school asked for:

- **No capacity**: how many children a centre has room for isn't shown on the website or in the prospectus, and the chat doesn't know it, because parents could take it for crowding. Each centre shows its **day care ratio** instead (admin panel → Branches → Day care ratio): 1:6, one adult for every six children, at every centre.

## Please verify before launch

- [ ] **Branch phone numbers, addresses and map pins** come from the branch records behind the old www.crossmaze.in: The Hub +91 72040 21508, Neotown +91 73380 45201, SNN Greenbay +91 72595 10758, Neeladri Nagar +91 97409 21508 and Ananth Nagar +91 87225 70895. Call each number once to check it reaches the right centre. Neeladri Nagar's address changed from "Malligue Residency, 16th Cross Road" to "128, Gargeshwari, 13th Cross Road", as on the old site.
- [ ] **WhatsApp at each centre**: until a centre has its own **WhatsApp number** (admin panel → Branches), its WhatsApp button uses the centre's phone number. Check that each of the five numbers above is on WhatsApp (or WhatsApp Business), or enter the right one.
- [ ] **Careers email**: now `career@crossmaze.in` (set in the admin panel). Send it one test email to make sure that mailbox exists in Zoho.
- [ ] **Small photos** look soft on large and high-resolution screens. The day care photo is still the old nap-room picture, only 555 px wide, some "Life at Crossmaze" photos are 450–500 px wide, and so are the school’s own facility photos from the old site (555 px; admin panel → Page sections → Facilities), which also open full screen. Upload larger originals (about 1200 px wide or more; admin panel → Site settings → Day care photo and “Life at Crossmaze” photos). The site picks up the larger sizes by itself.
- [ ] **Play Group photo description** still says "Colourful indoor play area with rockers and a slide", but the new photo shows children holding paper props. Update it in admin panel → Programs → Play Group → Photo description.
- [ ] **Home banner badge** "1000+ happy children" repeats the first number in the numbers strip just below it. Give the badge different words, or leave its number empty to hide it (admin panel → Site settings → Top banner).
- [ ] **Reworded copy** (October 2026): text across the site was rewritten for clarity without changing any facts. The FAQ "How do I apply for admission?" is new.
- [ ] **A day at Crossmaze** and **How admission works** were written for the new site from what the old site says. Check they match how your centres work (admin panel → Page sections).
- [ ] **Sample blog posts**: six example posts (one in each design) start as hidden drafts, written from what the site already says plus general parenting tips. Edit and publish the ones you like, and delete the rest (admin panel → Blog).
- [ ] **Parenting blog drafts (7 Nov 2026)**: six more hidden drafts (choosing a preschool, screens, choosy eaters, body safety, big feelings, everyday learning), written for parents with the school mentioned only through what this site already says. Their photos are free stock photos (CC0 or public domain, found through Openverse; sources in `src/assets/blog/<post>/CREDITS.md`). Before publishing: open the rawpixel source pages once in a browser to confirm each licence, decide whether stock photos showing identifiable children are fine for the school (CC0 carries no model release), and confirm the helpline numbers in the body-safety post (1098 Child Helpline, 112 emergency).
- [ ] **Program details still to add** (asked on 19 October 2026; the site leaves them out until the school answers):
  - What makes the **Foundational Development Program** Crossmaze's own: KLAY, whose Neeladri Road centre is close to Crossmaze Neeladri Nagar, uses the same name for its preschool. Add two or three lines on Our Programs ("How we teach").
  - **Senior KG**: what children can usually do by the end of the year (reading, writing, numbers), and any help with Class 1 admissions.
  - **Settling in** (especially Play Group): whether a parent can stay at first, and whether the first days are shorter.
  - **Languages**: the main language in class, and whether Kannada or Hindi is taught, from which class.
  - **Progress**: how parents hear how their child is doing (app updates, parent-teacher meetings, report cards).
  - **Joining mid-year**: which classes take children partway through the year; whether day care can start any time.
  - **Day care's visiting instructors** (art, craft, dance; "additional charges may apply") and **"qualified staff"** on Play Group: still offered, and do all teachers hold the early-childhood certificate the careers page asks for (NTT, Montessori, ECE or CIDTT)?
- [x] **Leaving Wix** (26 October 2026): the domain was removed from Wix the evening of the switch, the old Wix site stays on its free Wix address with search engines turned off (SEO Settings → Hide Site), and its form submissions and contacts remain in its Wix dashboard. Moving the website back to Wix is no longer possible through GoDaddy alone.
- [ ] **Crossmaze Care app links**: add the app's Google Play and App Store links in admin panel → Site settings → For parents at Crossmaze, so the footer shows them.
- [ ] **Privacy policy and enquiry sources** (December 2026): the website now remembers in the visitor's browser how they found it (the first page, the site they came from and the campaign tags on the link, nothing that identifies them) and sends it with an enquiry. Decide whether the privacy policy (`src/pages/privacy-policy.md`) should say so.
- [ ] **Ask us chat** (January 2027): as soon as the key is saved, try the questions parents really ask (admin panel → Ask us chat → Try it), also in Kannada and Hindi, and let someone who reads them check the answers. Look over the nearest centre it gives for each area. Read its paragraph in the privacy policy (`src/pages/privacy-policy.md`) too. The website gives no fees, so the chat sends those questions to the centres; put them in its Extra facts if it may answer them.
- [ ] **Transport at Ananth Nagar**: its page doesn't list “In-house transport”, while the FAQ says transport runs within 5 km of each centre. Tick it (admin panel → Branches) or reword the FAQ: the chat repeats what the website says.
- [ ] **Firebase project ID**: `.firebaserc` and the workflow use `crossmaze-website`. If the console shows a different ID, update both.

## Credits

- **Fonts in the job share pictures** (`src/careers/fonts/`): Fredoka Bold and Nunito Bold and ExtraBold, from Google Fonts, under the SIL Open Font License 1.1 (https://openfontlicense.org). Cut down to the Latin letters the pictures use.
- **Aurora's heading font** (`src/assets/fonts/`): M PLUS Rounded 1c Bold and ExtraBold, from Google Fonts, under the same licence. Only the Latin letters: it is a Japanese font, and Google's list of all its character sets alone (90 KB) would double what that theme downloads.

- **Where the areas of Bengaluru are** (`src/data/areas.json`, for the chat's nearest centres): © OpenStreetMap contributors, under the Open Database License (https://www.openstreetmap.org/copyright). `/chat-facts.json` says so too.
- **Owl illustration** on the “page not found” page (`src/assets/brand/owl.svg`): “Owl” by anarres, from Openclipart (https://openclipart.org/detail/328460/owl), dedicated to the public domain under CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/), so no credit is needed on the site. Only editor metadata was removed and a viewBox added.
