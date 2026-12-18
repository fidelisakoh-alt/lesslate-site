# Claims and their sources

Every product claim on the site, with where it was checked. Sources:

- **Listing**: the approved 2.0.1 App Store text, `2.0.1-listing-draft.md` section 2.
- **Code**: the app repo at `31c009c` (2.0.1 build 20), branch `feature/v3-round14-flows`, read only. File names are given so the claim can be re-checked; no source was copied.
- **Capture**: the approved 2.0.1 simulator captures in `AppStore-2.0.1-screenshots/raw/`.
- **Live site**: wording already published at lesslate.app (`1c11fa2`) and carried over unchanged.

Checked on 11 December 2026.

## Verified

| Claim | Where it appears | Source |
|---|---|---|
| Subtitle "Leave on time. For real." and "The alarm that checks you've actually left" | Home | Listing; App Store frame 1 (`RATIONALE.md`) |
| Set a leave time, get an alarm, follow up reminders if you are still at your starting place, reminder ends when departure is confirmed | Home, FAQ, llms.txt | Listing |
| Needs iOS 26.0 or later | Home, FAQ, JSON-LD, llms.txt | Code: `IPHONEOS_DEPLOYMENT_TARGET = 26.0` on every target in `LessLate.xcodeproj/project.pbxproj` |
| Version 2.0.1 | JSON-LD `softwareVersion` | Code: `MARKETING_VERSION = 2.0.1` |
| Departure needs two consecutive readings more than 50 metres away, each accurate to 25 metres | Home, How it works, Support, FAQ | Code: `DepartureProgressPolicy.swift` (`maximumHorizontalAccuracy = 25`), `StartingAreaPresentation.swift`; Capture: "Departure completes at 50 metres" |
| Stopping the alarm starts the departure check and does not complete the reminder | Home, How it works, Support, FAQ | Code: `ReminderPressure.swift` header; Capture: Keep moving screen |
| Follow up reminders every 2 minutes are free | Home, Plus, Support, FAQ | Code: `ReminderPressurePolicy.default = .focused` (2 minutes), `proNote` "Every 2 minutes is included. Other intervals require Plus." |
| Plus can choose every minute or every 5 minutes | Support, Subscription terms | Code: `ReminderPressure` (`gentle` 5 min, `focused` 2 min, `strong` 1 min) |
| A new weekly routine follows up every 5 minutes | Support, Subscription terms, weekly routine guide | Code: `AutomaticRoutine` draft default `ReminderPressurePolicy.legacy` (5 minutes); Capture: routine editor "Every 5 min" |
| Free includes one automatic weekly routine; more need Plus | Home, Plus, Support, FAQ, terms | Code: `AutomaticRoutineCoordinator.freeRoutineCount = 1`; Capture: "Free includes one routine. Unlock Plus to add more."; Listing |
| Routines you already have stay yours to edit, pause, resume or delete if Plus ends | Home, Plus, Support, FAQ, terms | Listing |
| Arrive by and saved trips are Plus | Home, Plus, How it works, Support | Code: `ProFeature` (`smartLeaveTime`, `savedRoutines`), `ProCopy.routinesArePro`; Listing |
| Arrive by shows the leave time first, destination confirmed on a map | Home, How it works, Support | Listing; Capture: destination confirmation |
| Four travel modes where Apple Maps has an estimate | Home, How it works, Support | Code: `ProCopy.modesBenefitTitle`; Live site |
| Get ready nudge is a notification before the leave time and does not move the alarm; 20 minutes is an option | How it works, Support | Code: `SmartLeavePreparation` (`options`, `nudgeTitle` and its comment) |
| Saved trips: one main button per trip, Cancel and Save in the editor, confirmation before delete | Home, Support | Listing; Capture: Saved trips |
| "Setting a trip creates one reminder, with the leave time worked out fresh from where you are" | Home, How it works, Support | Capture: Saved trips screen text |
| Today and Tomorrow shortcuts and a time wheel | Home, How it works, Support | Listing; Capture: Set card |
| Widgets for Home Screen and Lock Screen show the next leave time | Home, How it works, Support, FAQ, Plus | Listing; Code: `LessLateHomeWidgets.swift` (Leave by: small, medium, three Lock Screen sizes; Momentum Run: small); Capture |
| Widgets and Live Activity are free | Plus, Home | Code: no entitlement check in `LessLateWidgets/`; `LiveActivityEligibility` "free core feature" |
| Live Activity appears within 4 hours of the leave time | How it works, Support | Code: `ReminderActivityWindowPolicy.leadWindow` |
| "Hide destination on Lock Screen" is in Settings | Support | Code: `AnalyticsPrivacyView.swift`, `LiveActivityPresentation.hideDestinationSettingTitle` |
| Settings is opened with the sliders button on Set; it lists Location, Precise Location, Alarms, Notifications, Appearance (System, Light, Dark), Share usage analytics, LessLate Plus, About LessLate | Support | Code: `ReminderMVPView.swift` (sliders button, label "Settings"), `AnalyticsPrivacyView.swift`, `AppearancePreference.swift` |
| Restore Purchases is on the LessLate Plus screen, reached from the Plus button on Set or from Settings | Support, Plus, FAQ, terms | Code: `ProCopy.restorePurchases`, `ProHeaderBadge.swift`, `AnalyticsPrivacyView.swift` |
| "Nothing to restore", pending purchase and Manage Subscription wording | Support | Code: `ProCopy.swift` |
| Momentum Run: on time means within 5 minutes after the leave time | Support | Code: `MomentumRunPolicy.onTimeAllowance` |
| Leaving a little early can count as a successful departure | Home, How it works, Support | Listing. (Code has the exact window in `EarlyDeparture.swift`; the site keeps to the approved wording.) |
| Momentum Run, Today and history are free | Plus, terms | Code: no entitlement check in `MomentumRun.swift`, `TodayOverview.swift` |
| Updating from 1.3.1 keeps reminders, routines, saved trips and history | Support, FAQ | Listing (device check by Fidelis, 10 December) |
| No LessLate account; data stays on the iPhone | Home, FAQ, Plus | Listing; Code: `ProCopy` |
| Analytics is optional and off by default; no location, addresses, reminder names or exact alarm times go to Mixpanel | Home, Support, FAQ | Listing; Live site privacy policy |
| UK prices £4.99 monthly and £39.99 annual | Home, Plus, FAQ, JSON-LD, llms.txt | Brief (live App Store page, 11 December). **Re-check on release day.** |
| Routine labels: New routine, Repeat on, Starting place, Use My Current Location, Routine enabled, Next alarms | Support, weekly routine guide | Code: `AutomaticRoutineEditorView.swift`, `AutomaticRoutinesListView.swift`; Capture |
| Screen labels: Set for, Edit Time, Cancel Reminder, End without leaving, Use this destination, Save this trip, Set leave time myself, Set reminder | Support, How it works | Capture; Code |

## Carried over from the live site, not re-tested for 2.0.1

These are published today and nothing in the 2.0.1 code contradicts them, but nobody has device evidence for 2.0.1. Product Lead to confirm or cut.

| Claim | Where |
|---|---|
| The core alarm and departure check can work without an internet connection | FAQ |
| Estimates refresh when you open the app; traffic is not watched in the background | How it works |
| One reminder is checked at a time | How it works (supported by `ReminderMVPView.swift` "This is fixed while a reminder is active") |
| Turning analytics off clears the unsent queue and does not delete events already received | Support |
| Starting a Live Activity later in the background is not guaranteed | Support |

## Home page pictures and claims

The home page leads with pictures and carries little text. Its claims, and where each was checked:

| Claim | Source |
|---|---|
| "The alarm that checks you’ve actually left." | Approved App Store subhead; Code: `DepartureProgressPolicy.swift` |
| "No account needed. Your reminders stay on your iPhone." | Listing: "Your reminder information stays on your device. No LessLate account is required." The brief suggested "data stays on your iPhone"; the narrower wording is used because the privacy policy says Apple Maps, RevenueCat and optional analytics receive some data |
| "LessLate rings at your leave time, then checks you’ve gone." | Listing; Code: `DepartureProgressPolicy.swift` |
| "Tapping Stop isn’t leaving. The alarm repeats until you’re actually out, then confirms it." | Code: `ReminderPressure.swift`, `DepartureProgressPolicy.swift` |
| "Widgets, a Live Activity and one weekly routine. All free." | Code: no entitlement check in `LessLateWidgets/`, `LiveActivityEligibility`, `freeRoutineCount = 1` |
| "Plus works out when to leave, and saves your regular trips." | Listing |
| Free: "Leave by reminders, the departure check, widgets and one weekly routine." Plus: "Arrive by, saved trips, more routines and a choice of reminder timing." | As in "Verified" above |
| "Departure detection depends on location accuracy and permissions. Travel times are estimates." | Live site wording, shortened |

No App Store still or header art is used on the site. Every picture is a clean capture from the 2.0.1 (20) Debug build in the Simulator, with invented data and no text added: a whole screen in a CSS phone frame (`armed`, `now`, `home`, `lock`, `routines`) or an exact crop of one card or detail (`now-card`, `moving-card`, `out-map`, `trips-card`, `set-card`). All the words around them are page text. Each home section's background runs between its own screen's top and bottom edge colours, sampled per mode by `scripts/prepare-images.mjs`.

## Dark appearance screens

In dark mode every picture is the same screen captured in dark appearance on 11 December 2026, on the same simulator, with the same invented data, state and framing as the light capture. Nothing in the app UI was repainted.

Where a dark picture differs from the light one:

| Picture | Difference | Why |
|---|---|---|
| `home`, `lock` | The wallpaper is the same light peach in both, and the Lock Screen's Live Activity and notification stay light | iOS keeps them light on a light wallpaper while the screen is awake. The Home Screen widgets are dark. Those two sections keep dark text in dark mode so it passes AA on the peach |
| `moving-card` | The ruler under "28 m to go" labels the marker 22 m in dark and the midpoint 25 m in light | Both are the app's own ruler at 22 m so far |
| `trips-card` | Status bar composited from a banner-free capture of the same sheet, as in the light set (the status bar is outside the crop) | A Debug build shows a "TEST PLUS ACCESS" banner in the Plus state. Only the banner pixels were replaced |

## Deliberately left out

No claim is made about any of these, because there is no device evidence: battery use, Focus and Silent Mode, Apple Watch, iPad, the Dynamic Island, how often widgets refresh, whether the alarm rings when the iPhone is locked, and the system alarm on the Lock Screen. "Momentum Mode" is no longer used as a feature name on the marketing pages because the 2.0.1 screens say "Time to go" and "Keep moving"; the subscription terms keep the word from the live text.

## Intentional uses of the old name

The build refuses the word "Pro" anywhere on the site except in these two exact sentences, listed in `naming.allowed` in `src/site.json`. Each is exempt once per page, word for word; any other use fails the build. To change either sentence, change it in the page and in `naming.allowed` together.

| Page | Exact text | Status |
|---|---|---|
| `/subscriptions/`, "Plans, pricing and payment" | "In the LessLate 2.0.1 update, LessLate Pro is renamed LessLate Plus. If you have not updated yet, your app and the App Store may still show LessLate Pro. It is the same subscription. Prices and billing periods are unchanged." | Wording from the round 2 review. Approved by Fidelis (round 3 brief, 11 December 2026) |
| `/plus/`, "Price and billing" | "In the 2.0.1 update, LessLate Pro is renamed LessLate Plus. It is the same subscription." | Wording from the round 2 review |

## Wording set by review

Head of LessLate set this wording in the round 2 review of the preview (11 December 2026). It is used exactly as given.

| Claim | Where it appears | Source |
|---|---|---|
| The analytics switch is called "Share usage analytics". The word "anonymous" is no longer used for it | Privacy summary | Round 2 review; Code: `AnalyticsPrivacyView.swift` |
| Widgets can show the next leave time and the reminder or routine name, from a copy kept in storage shared only between the app and its widgets on the iPhone. The copy is not sent to LessLate or any provider. Widget names follow the hide destination setting | Privacy, "Reminders and location on your iPhone" | Round 2 review; Code: `LessLateShared/WidgetSnapshot.swift`, App Group entitlement |
| Support Diagnostics creates a report of app version, permission states and reminder status, sent only if the user copies it into an email to support | Privacy, "Website and support" | Round 2 review. The report's contents were not checked against the code by the site author |
| GitHub Pages hosts the website | Privacy, "Website and support" | Unchanged by decision in the round 2 review |
| Automatic weekly routines start with a 5 minute follow up interval | Subscription terms | Kept by decision in the round 2 review; Code as above |

## Needs confirmation before release

1. **Rename sentence on `/subscriptions/`.** Approved by Fidelis in the round 3 brief. See "Intentional uses of the old name" above.
2. **Privacy wording for widgets and the App Group.** Decided in the round 2 review and applied. See "Wording set by review" above.
3. **Reminder timing.** The listing says "a choice of reminder timing". Support and the terms name the intervals (every minute, 2 minutes, 5 minutes) from the code. Product Lead to confirm.
4. **Prices and minimum iOS** against the live listing on release day.
5. **`applicationCategory`** in the app's structured data is still `ProductivityApplication`, as on the live site.
6. **Calendar.** `/appointments-on-time/` says LessLate does not read your calendar, and the FAQ says it does not connect to one. The draft's source note is that no EventKit use was found in the 2.0.1 era source. Product Lead to confirm before this is treated as closed.

## Leave time calculator (18 December 2026)

`/what-time-should-i-leave/`. The visitor types when they need to arrive, plus minutes for the journey, getting out the door, parking or check-in, and an extra buffer. The page subtracts those minutes in the browser. It does not call a map or any other host. The page says nothing entered is saved. The button links to the App Store only.

The wording is the plain version of claims already verified above. It says LessLate rings at the leave time you choose and follows up if you have not left yet. It does not repeat the 2 minute interval or the 50 metre rule on this page.

| Claim | Where it appears | Source |
|---|---|---|
| LessLate is free on iPhone and rings at the leave time you choose | Result card, calculator FAQ | Listing, already verified above (Leave by reminders are free) |
| It follows up if you have not left yet | Result card, calculator FAQ | Already verified above (follow up reminders while you are still at your starting place) |
| Needs iOS 26.0 or later. You do not need an account | Calculator FAQ | Already verified above |

Left out on purpose: battery use, Focus, Silent Mode, lock screen behaviour, and calendar reading. The page does not mention them.

## Problem guides (17 December 2026)

`/late-for-work/`, `/adhd-time-blindness/`, `/morning-routine/` and `/appointments-on-time/`. Fidelis approved the drafts for building on 17 December 2026, including the word ADHD on the time blindness page. The drafts' internal claims tables are not published.

Claims on these pages are the ones already listed above (leave time alarm, follow ups, 50 metres and two readings, free 2 minute interval, Plus intervals, one free weekly routine and a 5 minute follow up on a new routine, widgets, Momentum Run within 5 minutes, get ready nudge, Arrive by, saved trips, pause keeps a routine, no account, iOS 26.0, Today and Tomorrow shortcuts). A few sentences were reworded so the page does not repeat 12 words in a row from another page. The underlying claim is unchanged.

The time blindness page describes the term as many people use it. It does not say LessLate treats ADHD, and it says the page is not health advice and not a substitute for professional support.

The calendar sentence is the exception. See item 6 above.

## Comparisons (checked 17 December 2026)

`/compare/plain-alarm/` and `/compare/apple-reminders/`. The drafts' source-verification tables are not published. Each page keeps a visible note that the Apple column was checked against Apple Support on 17 December 2026. LessLate claims on these pages are the ones already listed above (Leave by, follow ups, 50 metres and two readings each accurate to 25 metres, free 2 minute interval, Plus intervals of every 1, 2 or 5 minutes, one free weekly routine, get ready nudge, Arrive by with Apple Maps estimates, no account, iOS 26.0 minimum, UK prices). A few sentences were reworded so the page does not repeat 12 words in a row from another page. The underlying claim is unchanged.

The calendar sentence appears again on both comparison pages. It is still item 6 above, and it is not closed by these pages.

Left out on purpose, for either product: battery use, Silent Mode, Focus, and lock screen behaviour. Apple's Reminders page says urgent reminder alarms can sound when the device is silenced or a Focus is on. That sentence is not used.

### Apple Support URLs checked on 17 December 2026

| What was checked | Used in the published copy | URL |
|---|---|---|
| Clock alarms can be set for any time and repeated on chosen days. Snooze is optional ("Turn on to see a Snooze button with your alarm"). Snooze Duration chooses how long the alarm is paused. Label, sound and repeat. | Yes, on `/compare/plain-alarm/` | https://support.apple.com/en-gb/guide/iphone/set-an-alarm-iph2909d3a74/ios (iOS 27) and https://support.apple.com/en-gb/guide/iphone/set-an-alarm-iph2909d3a74/26/ios/26 (iOS 26) |
| Label, sound and repeat, also on the alarms overview published 2 December 2026 | Yes, label, sound and repeat only | https://support.apple.com/en-gb/118444 |
| Snooze length can be adjusted from 1 to 15 minutes on iOS 26 | No. The page says only that you choose the duration | https://support.apple.com/en-gb/123075 |
| From iOS 26.2 a reminder can be marked urgent and Reminders sets an alarm for when it is due. If date and time are unset, they default to the next hour. Urgent reminders need iCloud Reminders. Location reminders: choose a place, arriving or leaving, and the area size. iCloud keeps reminders updated across devices on the same Apple Account. Subtasks, shared lists and assigned reminders. Siri example: "Remind me to go to the supermarket when I leave here." | Yes, on `/compare/apple-reminders/` | https://support.apple.com/en-gb/102484 (published 10 October 2026) |
| Same urgent, date, early reminder and location details in the iPhone user guide | Yes | https://support.apple.com/en-gb/guide/iphone/add-details-iphec7a1de82/ios (iOS 27) and https://support.apple.com/en-gb/guide/iphone/add-details-iphec7a1de82/26/ios/26 (iOS 26) |
| What's new in iOS 26, including urgent reminders | Yes, as the iOS 26.2 context | https://support.apple.com/en-gb/guide/iphone/iphfed2c4091/26/ios/26 |
| Urgent reminder alarms offer snooze "if you're not ready to tick the reminder off" | Yes | https://support.apple.com/en-gb/123075 (About iOS 26 Updates, iOS 26.2 section) |
| Urgent reminder alarms only activate on the device Find My uses as your location. They also provide Live Activity support | No | https://support.apple.com/en-gb/102484 and https://support.apple.com/en-gb/123075 |
| iOS 26.4 and 26.7 notes: mark reminders urgent from the Quick Toolbar or by touch and hold, and filter them in Smart Lists | No | https://support.apple.com/en-gb/123075 |
| iOS 27 update notes mention no change to urgent reminders | Checked, not stated | https://support.apple.com/en-gb/149076 |

Not confirmed on Apple Support, and not stated in the copy: whether a Clock alarm rings again by itself if ignored, whether stopping a Clock alarm is the end of it, whether an urgent reminder alarm repeats if ignored, whether dismissing it leaves the reminder open until it is ticked off, and the snooze length for an urgent reminder alarm.

"Built in" for Clock and Reminders is common knowledge. It is not stated on the Apple Support pages checked. The copy says "Built in" and does not call either app free.
