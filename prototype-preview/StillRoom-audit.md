# StillRoom V2 · Frontend audit

All 64 backlog items are mapped below. Each row names the closest browser workflow and a review checkpoint. A test exercises multiple features and may only check the final result. This is not exhaustive coverage of all combinations, browsers or screen sizes.

## Changes checked

- Keep inquiries, quoted work and bookings in sequence. Save follow-up edits and conversation notes together.
- Surface live holds, overdue proof requests and partial deliveries on Home. Open the associated session, gallery or production work.
- Link one or more galleries to an accepted quote. Open the job from Delivery. Clear blockers before finishing and reopen jobs when work remains.
- Include gallery metadata in version 1 backups. Check shoot ID and name before applying. Show skipped shoots during review.
- Check compact gallery controls in both directions at 375 px. The general walkthrough also covers onboarding, culling, albums and Darkroom.

## Operating limits

Records are local to this frontend. IndexedDB restores saved work automatically in the same browser profile and origin. The [restart test](verify_persistence.py) covers browser restarts, draft recovery, file access, storage denial, retries and stale tabs. Keep a separate private backup. Restore replaces records. Gallery metadata includes returned selections, proof notes, print tickets and lab dates. Portable job backups exclude source files, custom shoots and credentials. Local browser storage includes the imported gallery files. Clear site data only if you intend to erase local work. Keep the originals and only restore into the same shoot set. Client messages, invoices, reminders, calendar files and workflow previews require manual follow-through. The language pilot covers selected labels.

## Coverage by backlog ID

Each suite links to the corresponding Playwright script. The [general walkthrough](verify.py) covers the app shell and surrounding V2 pages.

| ID | Feature | Workspace | Workflow checkpoint | Suite |
|---|---|---|---|---|
| 1.01 | Contact capture | Business | Create an inquiry with phone and source | [jobs](verify_jobs.py) |
| 1.02 | Lead attribution | Business | Save referral and check backup | [jobs](verify_jobs.py) |
| 1.03 | Duplicate check | Business | Match formatted phone digits and open existing client | [connections](verify_connections.py) |
| 1.04 | Next conversation | Business | Finish a follow-up with changed owner | [connections](verify_connections.py) |
| 1.05 | Conversation log | Business | Preserve the new conversation note on completion | [connections](verify_connections.py) |
| 1.06 | Contact groups | Business | Client file and grouped contacts | [ops](verify_ops.py) |
| 1.07 | Lost or paused | Business | Pause and return to an opportunity | [ops](verify_ops.py) |
| 1.08 | Inquiry form designer | Business | Change field order and download the brief | [pilot](verify_pilot.py) |
| 2.01 | Service library | Business | Add coverage to package | [wave](verify_wave.py) |
| 2.02 | Multi-event builder | Business | Duplicate events and export three calendar entries | [jobs](verify_jobs.py) |
| 2.03 | Package templates | Business | Remove an optional function before replacing | [wave](verify_wave.py) |
| 2.04 | Revision history | Business | Copy a previous version and save a third revision | [wave](verify_wave.py) |
| 2.05 | Offer comparison | Business | Compare options in the proposal | [ops](verify_ops.py) |
| 2.06 | Scope checklist | Business | Edit included work before preview | [ops](verify_ops.py) |
| 2.07 | Terms snippets | Business | Choose terms before export | [ops](verify_ops.py) |
| 2.08 | Client proposal view | Business | Inspect client HTML for private notes | [ops](verify_ops.py) |
| 3.01 | Job handoff | Studio | Confirm booking then open the job | [connections](verify_connections.py) |
| 3.02 | Flexible sessions | Studio | Check overnight finish | [wave](verify_wave.py) |
| 3.03 | Tentative holds | Studio | Open held session from Home | [connections](verify_connections.py) |
| 3.04 | Collision check | Studio | Block overlapping booking and use next gap | [jobs](verify_jobs.py) |
| 3.05 | Reschedule review | Studio | Verify blocked move and revised calendar file | [ops](verify_ops.py) |
| 3.06 | Availability cards | Studio | Export openings without another client | [ops](verify_ops.py) |
| 3.07 | Venue brief | Studio | Pass selected venue notes to crew | [ops](verify_ops.py) |
| 3.08 | Appointment preview | Studio | Request then confirm a local session | [pilot](verify_pilot.py) |
| 4.01 | Crew assignments | Studio | Detect overlapping crew calls | [ops](verify_ops.py) |
| 4.02 | Role presets | Studio | Use a saved role in session planning | [ops](verify_ops.py) |
| 4.03 | Call sheet | Studio | Compare public and crew outputs | [ops](verify_ops.py) |
| 4.04 | Equipment register | Studio | Register a serialized camera | [ops](verify_ops.py) |
| 4.05 | Gear reservations | Studio | Check session equipment allocations | [ops](verify_ops.py) |
| 4.06 | Checkout & return | Studio | Export handover and record missing gear | [ops](verify_ops.py) |
| 4.07 | Service log | Studio | Block reservation during service | [pilot](verify_pilot.py) |
| 4.08 | Shoot-day mode | Studio | Update remaining shot count | [pilot](verify_pilot.py) |
| 5.01 | Payment schedule | Business | Save three payment milestones | [wave](verify_wave.py) |
| 5.02 | Manual payment journal | Business | Record, detect duplicates and reverse | [jobs](verify_jobs.py) |
| 5.03 | Collection queue | Business | Open collections and select due client | [wave](verify_wave.py) |
| 5.04 | Reminder drafts | Business | Inspect reminder draft | [wave](verify_wave.py) |
| 5.05 | Payment acknowledgement | Business | Download manual acknowledgement | [wave](verify_wave.py) |
| 5.06 | Job margin estimate | Business | Check displayed job margin | [ops](verify_ops.py) |
| 5.07 | Freelancer ledger | Business | Verify unpaid crew CSV | [ops](verify_ops.py) |
| 5.08 | Invoice draft workspace | Business | Download studio-branded draft | [pilot](verify_pilot.py) |
| 6.01 | Deliverable tracker | Culling + Studio | Block finish with open dependency and undo delivery | [connections](verify_connections.py) |
| 6.02 | Editing board | Culling + Studio | Move work to Editing and check saved state | [wave](verify_wave.py) |
| 6.03 | Ingest checklist | Culling + Studio | Log memory card and verify copy | [wave](verify_wave.py) |
| 6.04 | Blocked reasons | Culling + Studio | Clear selection blocker before completing | [connections](verify_connections.py) |
| 6.05 | Review rounds | Culling + Studio | Record crop request | [wave](verify_wave.py) |
| 6.06 | Pinned feedback | Culling + Studio | Resolve feedback on returned proof | [exports](verify_exports.py) |
| 6.07 | Editor capacity | Culling + Studio | Verify five assigned hours | [pilot](verify_pilot.py) |
| 6.08 | Originals finder | Culling + Studio | Check duplicate and matched filenames | [exports](verify_exports.py) |
| 7.01 | Proof due dates | Delivery | Open overdue proof from Home | [connections](verify_connections.py) |
| 7.02 | Selection comparison | Delivery | Cancel, merge and replace picks | [exports](verify_exports.py) |
| 7.03 | Event presets | Delivery | Save school preset in backup | [exports](verify_exports.py) |
| 7.04 | Poster variants | Delivery | Generate entrance poster PNG | [exports](verify_exports.py) |
| 7.05 | Print request basket | Delivery | Import three print copies | [exports](verify_exports.py) |
| 7.06 | Lab order sheet | Delivery | Verify order total in CSV | [exports](verify_exports.py) |
| 7.07 | Order timeline | Delivery | Restore all five timestamps | [exports](verify_exports.py) |
| 7.08 | Delivery policy preview | Delivery | Check VIP download and watermark preview | [exports](verify_exports.py) |
| 8.01 | Today queue | Home + Automations | Open hold and overdue gallery | [connections](verify_connections.py) |
| 8.02 | Portable workspace | Home + Automations | Reject invalid backup, restore and undo | [jobs](verify_jobs.py) |
| 8.03 | Global record search | Home + Automations | Find production progress from search | [wave](verify_wave.py) |
| 8.04 | Source report | Home + Automations | Verify referral conversion | [wave](verify_wave.py) |
| 8.05 | Client history | Home + Automations | Repeat a booking and verify client linkage | [ops](verify_ops.py) |
| 8.06 | Referral & anniversary list | Home + Automations | Suppress opted-out draft | [pilot](verify_pilot.py) |
| 8.07 | Workflow rehearsal | Home + Automations | Preview action log | [pilot](verify_pilot.py) |
| 8.08 | Localization pilot | Home + Automations | Check compact labels and restored language | [pilot](verify_pilot.py) |
