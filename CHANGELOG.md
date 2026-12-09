# Releases

## 0.26.5 (2026-12-09)

### Fix

- correct api url in mobile

## 0.26.4 (2026-12-09)

### Fix

- bump capacitor to 8.6.0

## 0.26.3 (2026-12-09)

### Fix

- track pwa update toast
- overhaul migrations & use timestamptz

## 0.26.2 (2026-12-08)

### Fix

- corepack in dockerfile

## 0.26.1 (2026-12-08)

### Fix

- notify_status enum fail in postgres

## 0.26.0 (2026-12-08)

### Feat

- initial pg support

## 0.25.1 (2026-12-04)

### Fix

- build errors

## 0.25.0 (2026-12-04)

### Feat

- sveltekit rewrite (#154)

### Fix

- optional web firebase config
- scroll todo/event list
- upd max_line_length
- crowdin paths

## 0.24.0 (2026-08-12)

### Feat

- add silly title placeholders

### Fix

- typescript error
- apply view transition to #app
- initial toast
- render everything inside #app, except nprogress and toast

## 0.23.3 (2026-08-10)

### Fix

- increase day number font size in week carousel
- rename conflicting APP_NAME

## 0.23.2 (2026-08-10)

### Fix

- Haptics availability hangs production web build

## 0.23.1 (2026-08-09)

### Fix

- audit

## 0.23.0 (2026-08-03)

### Feat

- swipeable week carousel
- add drag selection in calendar
- todo dnd haptics

### Fix

- disable zoom

## 0.22.0 (2026-07-28)

### Feat

- haptics (#141)
- support multi-day events (#140)

### Fix

- change CalendarDialog height to 90%
- prevent closing the sheet while it is animating
- prevent running raf when passing 0 frames to useDeferUntilNextFrame

## 0.21.1 (2026-07-21)

### Fix

- finish tweaking sheet (#136)

## 0.21.0 (2026-07-20)

### Feat

- use ark sheet (#133)

## 0.20.1 (2026-05-26)

### Fix

- clean up last todo

## 0.20.0 (2026-05-25)

### Feat

- delete current and following events/todos (#123)

### Fix

- handle todo/event split when new rrule is null
- handle rrule changes (#120)

## 0.19.12 (2026-04-07)

### Fix

- day offsets (#115)

## 0.19.11 (2026-04-06)

### Fix

- overhaul reminders (#114)

## 0.19.10 (2026-04-03)

### Fix

- move matchers to a site block

## 0.19.9 (2026-04-03)

### Fix

- cache vite assets (#113)

## 0.19.8 (2026-04-02)

### Fix

- autohide on app launch (#111)

## 0.19.7 (2026-04-02)

### Fix

- decrease nprogress delay

## 0.19.6 (2026-04-01)

### Fix

- fcm push slow delivery (#110)

## 0.19.5 (2026-04-01)

### Fix

- disable sheet/modals while closing (#109)

## 0.19.4 (2026-04-01)

### Fix

- send byweekday only with freq=weekly and until with time set to the end of the day (#108)

## 0.19.3 (2026-03-31)

### Fix

- url workflow (#106)

## 0.19.2 (2026-03-31)

### Fix

- prevent going back after logging in/signing up and after logging out (#104)
- prefetch only todos and events (year calendar)

## 0.19.1 (2026-03-31)

### Fix

- prefetch only todos and events
- relax 2fa attempts restriction (#103)

## 0.19.0 (2026-03-31)

### Feat

- open bottom sheet when clicking on a reminder notification (#102)

## 0.18.1 (2026-03-29)

### Fix

- reminder time

## 0.18.0 (2026-03-29)

### Feat

- recurrences (#96)

### Fix

- word overflows (#98)
- todo title overflow (#97)

## 0.17.4 (2026-03-03)

### Fix

- apply new date to endsAt

## 0.17.3 (2026-03-02)

### Fix

- properly handle hasTime while updating

## 0.17.2 (2026-03-02)

### Fix

- proper edit form handling
- use proper error message for ungranted permissions

## 0.17.1 (2026-02-28)

### Fix

- update notification time after rescheduling (#84)
- flush caches after modifying todos/events (#83)

## 0.17.0 (2026-02-23)

### Feat

- reschedule quick action (#80)

### Fix

- don't update view meta if view is closed
- add alertdialog role to confirmable

## 0.16.0 (2026-02-22)

### Feat

- customizable reminder (#79)

## 0.15.14 (2026-02-17)

### Fix

- remove Infinity from toaster duration

## 0.15.13 (2026-02-17)

### Fix

- don't poll in background

## 0.15.12 (2026-02-17)

### Fix

- onMount -> $effect, for some reason it stopped working????

## 0.15.11 (2026-02-17)

### Fix

- expand bottom sheet when focusing on title&description

## 0.15.10 (2026-02-17)

### Fix

- patch svelte-bottom-sheet to use a stable isSheetOpen reference
- reset seconds & milliseconds

## 0.15.9 (2026-02-17)

### Fix

- remove fixed width for time picker trigger
- add relative margin

## 0.15.8 (2026-02-17)

### Fix

- add todos/events sheet starting snap point
- categories top margin
- android app id
- status bar color
- revert add dev suffix to capacitor app id

## 0.15.7 (2026-02-17)

### Fix

- vite server

## 0.15.6 (2026-02-17)

### Fix

- nprogress styles
- category focus issue

## 0.15.5 (2026-02-17)

### Fix

- ui/ux

## 0.15.4 (2026-02-16)

### Fix

- run device id logic after app mount

## 0.15.3 (2026-02-16)

### Fix

- set device id cookie on first page visit

## 0.15.2 (2026-02-16)

### Fix

- use dynamic configs for firebase

## 0.15.1 (2026-02-16)

### Fix

- pin node to 24.12.0

## 0.15.0 (2026-02-16)

### Feat

- native pushes (#77)

## 0.14.4 (2026-02-08)

### Fix

- android assets (#76)
- auth layout jumps

## 0.14.3 (2026-02-07)

### Fix

- take safe area into account

## 0.14.2 (2026-02-07)

### Fix

- increase padding a little bit

## 0.14.1 (2026-02-07)

### Fix

- tweak auth pages again
- push notifications checks & await listener (#74)

## 0.14.0 (2026-02-06)

### Feat

- support capacitor and handle go back properly

## 0.13.18 (2026-02-06)

### Fix

- tweak auth pages
- use p-safe instead

## 0.13.17 (2026-02-06)

### Fix

- add safe area to body

## 0.13.16 (2026-02-06)

### Fix

- swap translations

## 0.13.15 (2026-02-06)

### Fix

- todo notifications rewording

## 0.13.14 (2026-02-06)

### Fix

- remaining time in push notifications

## 0.13.13 (2026-02-06)

### Fix

- tweak safe area insets

## 0.13.12 (2026-02-06)

### Fix

- remove data-autofocus from categories back button

## 0.13.11 (2026-02-06)

### Fix

- update assetlinks

## 0.13.10 (2026-02-06)

### Fix

- add any to maskable icon
- revert maskable icon

## 0.13.9 (2026-02-06)

### Fix

- try to check if maskable icon is used in the splash screen

## 0.13.8 (2026-02-06)

### Fix

- add safe area inset to add todo/event buttons

## 0.13.7 (2026-02-06)

### Fix

- make maskable icon smaller

## 0.13.6 (2026-02-06)

### Fix

- assetslink

## 0.13.5 (2026-02-06)

### Fix

- add safe area insets to todo/event action bar & add button

## 0.13.4 (2026-02-06)

### Fix

- stabilize use-search-params

## 0.13.3 (2026-02-06)

### Fix

- add viewport-fit=cover

## 0.13.2 (2026-02-06)

### Fix

- use visits in year calendar preview & prevent data race when selecting todo/event date (#64)

## 0.13.1 (2026-02-05)

### Fix

- add assetlinks.json

## 0.13.0 (2026-02-05)

### Feat

- prefetch week days (#62)

### Fix

- todos time/notification bugs (#63)

## 0.12.2 (2026-02-04)

### Fix

- use database path from config
- remove unnecessary pdo_mysql extension

## 0.12.1 (2026-02-04)

### Fix

- try to build image without cache

## 0.12.0 (2026-02-04)

### Feat

- support notifications in todos (#60)
- support time in todos
- refactor category selection

### Fix

- make description scrollable
- create a new migration to update index

## 0.11.0 (2026-01-30)

### Feat

- move confirmable open state to url (history)

### Fix

- don't portal anything that renders inside a bottom sheet (i hope i won't make this mistake again)

## 0.10.0 (2026-01-28)

### Feat

- add vibration when selecting hours/minutes

### Fix

- todos reordering
- restore history modals
- don't create extra history entries on reload
- selected date resets
- render year calendar dialog in a portal
- broken checkbox
- apply border radius only for top
- use onInteractOutside instead of the focus one

## 0.9.2 (2026-01-25)

### Fix

- bump dnd-kit

## 0.9.1 (2026-01-25)

### Fix

- add missing name
- set fixed width for paragraph to prevent unnecessary wraps

## 0.9.0 (2026-01-25)

### Feat

- show configure push banner again after log out
- add optimistic updates to categories

### Fix

- use null instead of transparent
- move confirmable higher in the tree to prevent immediate closes

## 0.8.6 (2026-01-21)

### Fix

- apply changes on animation end
- ignore notify_at

## 0.8.5 (2026-01-21)

### Fix

- imask

## 0.8.4 (2026-01-21)

### Fix

- path to 72x72 icon

## 0.8.3 (2026-01-21)

### Fix

- check time before adding 1 hour
- use now() instead of starts_at when calculating remaining time

## 0.8.2 (2026-01-21)

### Fix

- prevent crashes when closing todo/event sheet

## 0.8.1 (2026-01-21)

### Fix

- prevent selection in time picker

## 0.8.0 (2026-01-21)

### Feat

- custom time picker

## 0.7.6 (2026-01-21)

### Fix

- revert 72x72 icon & badge

## 0.7.5 (2026-01-19)

### Fix

- hide instead of unmounting events and todos list
- handle empty categories as nulls

## 0.7.4 (2026-01-19)

## 0.7.3 (2026-01-18)

### Fix

- load categories when creating/updating todos
- normalize iso string when completing todos

## 0.7.2 (2026-01-18)

## 0.7.1 (2026-01-17)

### Fix

- render FloatingView in portal by default

## 0.7.0 (2026-01-17)

### Feat

- better time picker UX

### Fix

- don't render year calendar (dialog) in portal

## 0.6.3 (2026-01-14)

### Fix

- reveal progress before starting

## 0.6.2 (2026-01-13)

### Fix

- correctly redirect to notifications view
- render User.Avatar as div where needed
- update number of invitations on invite/delete

## 0.6.1 (2026-01-13)

### Fix

- increase font size in mails

## 0.6.0 (2026-01-13)

### Feat

- beautiful emails

### Fix

- svelte bug

## 0.5.5 (2026-01-12)

## 0.5.4 (2026-01-08)

### Fix

- use stable search string

## 0.5.3 (2026-01-08)

### Fix

- timezone mismatch between client and server
- category id casting
- revert notification icon

## 0.5.2 (2026-01-08)

## 0.5.1 (2026-01-07)

### Fix

- theme color mismatch

## 0.5.0 (2026-01-07)

### Feat

- show progress indicator in several cases

## 0.4.3 (2026-01-08)

## 0.4.2 (2026-01-08)

## 0.4.1 (2026-01-07)

### Fix

- todos->events typo
- properly handle push notifications

## 0.4.0 (2026-01-07)

### Feat

- go to current date/year

### Fix

- pass VAPID_PUBLIC_KEY at runtime

## 0.3.4 (2026-01-06)

### Fix

- don't overwrite db/env on every launch

## 0.3.3 (2026-01-06)

### Fix

- history api struggles in user settings
- log errors if subscribeToPushNotifications failed
- check for accidental snaps in the first place
- hanging deferred props loaders

## 0.3.2 (2026-01-06)

### Fix

- use built-in trusted proxy middleware

## 0.3.1 (2026-01-06)

### Fix

- move trust proxies middleware to a separate web middleware to prevent crashes

## 0.3.0 (2026-01-06)

### Feat

- add trustProxies middleware configuration

## 0.2.7 (2026-01-06)

## 0.2.6 (2026-01-06)

### Fix

- disable ensure_pages_exist configuration

## 0.2.5 (2026-01-06)

## 0.2.4 (2026-01-06)

### Fix

- use a different env variable to prevent ssl handshake issues

## 0.2.3 (2026-01-06)

## 0.2.2 (2026-01-05)

### Fix

- check keys presence before we generate them

## 0.2.1 (2026-01-06)

## 0.2.0 (2026-01-05)

## 0.1.2 (2026-01-05)

## 0.1.1 (2026-01-05)

## 0.1.0 (2026-01-04)
