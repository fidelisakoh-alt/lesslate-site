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

## Home page after the round 3 design pass

The home page now leads with pictures and carries far less text. Its claims, and where each was checked:

| Claim | Source |
|---|---|
| "The alarm that checks you’ve actually left." | App Store still 01, approved |
| "No account needed. Your reminders stay on your iPhone." | Listing: "Your reminder information stays on your device. No LessLate account is required." The brief suggested "data stays on your iPhone"; the narrower wording is used because the privacy policy says Apple Maps, RevenueCat and optional analytics receive some data |
| "LessLate rings at your leave time, then checks you’ve gone." | Listing; Code: `DepartureProgressPolicy.swift` |
| "Tapping Stop isn’t leaving. The alarm repeats until you’re actually out, then confirms it." | Code: `ReminderPressure.swift`, `DepartureProgressPolicy.swift`; App Store stills 04 and 02 |
| "Widgets, a Live Activity and one weekly routine. All free." | Code: no entitlement check in `LessLateWidgets/`, `LiveActivityEligibility`, `freeRoutineCount = 1`; App Store stills 05 and 06 |
| "Plus works out when to leave, and saves your regular trips." | Listing; App Store stills 03 and 07 |
| Free: "Leave by reminders, the departure check, widgets and one weekly routine." Plus: "Arrive by, saved trips, more routines and a choice of reminder timing." | As in "Verified" above |
| "Departure detection depends on location accuracy and permissions. Travel times are estimates." | Live site wording, shortened |

The seven App Store stills (`poster-*` in `src/screens.json`) and the cards cropped from the approved search art (`art-cards`) are shown whole, with their approved headlines baked in. Their alt text repeats those headlines. The five-country availability line and the privacy summary band were removed from the home page; the privacy policy is unchanged.

## Dark appearance screens

In dark mode every app screen on the site is the same screen captured in dark appearance. The dark captures were made on 11 December 2026 from the 2.0.1 (20) Debug build, on the same simulator and with the same invented data as the light set. The seven stills and the two cards were drawn again with the same layout and headlines, with only the background, text and bezel colours moved to the dark Pearl palette. Nothing in the app UI was repainted.

Where a dark picture differs from the light one:

| Picture | Difference | Why |
|---|---|---|
| `poster-arrive` | Dark shows "By car 35 min" and "Leave by 10:25"; light shows 29 min and 10:31 | The travel time is Apple Maps' live estimate at the moment of capture. The alt text names the 11:00 arrival and the station, not the leave time |
| `poster-glance` | The Lock Screen's Live Activity and notification are light in both | iOS kept them light on the light peach wallpaper while the screen was awake. The Home Screen widgets are dark |
| `poster-arrive`, `poster-trips` | Status bar composited from a banner-free capture of the same sheet, as in the light set | A Debug build shows a "TEST PLUS ACCESS" banner in the Plus state. Only the banner pixels were replaced |

`today` has no dark version. It is not shown on any page; it is only listed in the app's structured data.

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
