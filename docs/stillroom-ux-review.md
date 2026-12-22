# StillRoom UX review

I reviewed the 106 entries in the supplied Growth.Design guide against one photographer workflow, from finding an unfinished shoot to choosing, comparing and revisiting frames. The guide supplies design hypotheses. Browser checks establish what the interface does, while a usability study would establish whether photographers make fewer mistakes or finish faster.

## Decisions

| Observation | Change | Guide entries |
| --- | --- | --- |
| A filter icon hid both the available states and which filter was active. | Show four status filters with live counts scoped to the search. Underline the active one. Clearing an empty result returns focus to search. | Signifiers (18), discoverability (82), recognition over recall (101) |
| A multicolor strip looked like a progress bar but encoded individual verdicts. Phones hid the strip. | Show the fraction reviewed as one continuous bar on both layouts. Keep per-frame verdicts on the review thumbnails where they can be changed. | Visual hierarchy (13), goal gradient (51), chunking (95) |
| The tour had a portrait selected before the photographer made a choice. The confirmation screen implied the choice was already saved. | Start with neither frame selected and label the final save action explicitly. Both originals remain available. | Anchoring (5), feedforward (52), default bias (63) |
| Advancing automatically could leave the photographer unsure which frame had just changed. | Briefly show the prior frame number and decision below the current frame number. Undo restores the earlier state and identifies the reversal. | Feedback loop (27), flow (38), loss aversion (65) |
| Phone review spread the controls far apart and wrapped thumbnails into rows. Comparison could crop the two subjects differently. | Give the photo available space, contain both images, stack comparisons on narrow screens, and scroll one filmstrip to reveal the active frame. Place previous and next beside the frame number. | Fitts’s law (8), proximity (24), decision fatigue (68), picture superiority (96) |

## Tradeoffs and follow-up

Visible filters cost a row, so the library header takes less vertical space. Phone labels are abbreviated and accessible names retain the full wording. A single filmstrip requires horizontal scrolling on longer shoots. Check whether first-time users discover this gesture and understand that “Ready” means ready to export.

A useful follow-up test would ask a photographer to find a pending shoot, compare two frames, undo an accidental cull and return to the library. Observe whether they can identify the frame being rated and tell when their choice takes effect. Repeat with auto-advance disabled. Avoid introducing urgency, popularity cues or rewards that could steer aesthetic decisions.

## Other workspaces

The follow-up pass kept the studio artwork and replaced the tall title treatment with a compact heading and two labeled shortcuts on each main screen. This puts frequent actions next to their context and leaves more space for the work. On phones, secondary tools share workspace and tool selectors so users can see every destination without discovering a sideways scroll.

| Workspace | Change | Guide principles |
| --- | --- | --- |
| Home | Show reviewed frames and make the last decision reversible beside the shoot. Keep calendar notifications current. | Feedback loop (27), loss aversion (65) |
| Delivery | Explain the selected layout, show the cover position and make client selections and sharing directly accessible. | Signifiers (18), feedforward (52) |
| Studio | Start on today when there is no saved selection, distinguish today from the selected day, and let users change the date inside Add booking. | Default bias (63), mental model (33) |
| Business | Show stage counts before filtering and expose pending tasks and client search. | Discoverability (82), recognition over recall (101) |
| Automations | Show enabled or paused in text, select the affected rule when toggled and group its explanation directly below the preview. | Proximity (24), feedback loop (27) |
| Settings | Bring language and local backups forward, include them in search, and move focus with the shortcut. | Progressive disclosure (7), discoverability (82) |
| Project and editor | Show remaining reviews and task progress. Give original, split and edited views explicit controls and preserve the divider position. | Goal gradient (51), Fitts’s law (8) |

Browser checks covered representative interactions in isolated sessions at phone and desktop sizes. The mobile navigation check opened all 13 secondary tools across Delivery, Studio and Business. It did not exercise every operation inside them. For follow-up, ask a photographer to schedule a shoot on a different date, locate a quoted client, and verify which workflow is paused without opening its editor. Watch for date mistakes and hesitation around the two navigation levels.

## Secondary tools, interaction review

I walked each tool from its parent workspace, then inspected the controls, sample data, saved state and narrow layouts. The numbers below refer to the supplied Growth.Design guide. These are design hypotheses and engineering checks. No completion-time or user preference data was collected.

### Delivery

| Tool | Friction observed | Implemented change and rationale | Browser check |
| --- | --- | --- | --- |
| Sharing | A long gallery grid mixed proofing, approved and delivered jobs. PINs appeared on the cards. | Search by gallery or client and filter by proofing status. Show the access mode on the card and reserve PIN details for the QR preview. Validate shortlist limits before creation. Progressive disclosure (7), recognition (101). | Combined search and status filters, cleared an empty result, rejected a zero limit and created a local preview. |
| Guest matching | Two sets of guest controls competed for attention. Selecting a name unexpectedly opened editing. | One keyboard-accessible guest list separates selection from Rename. State which sample guest and how many photos are shown. Hick’s law (1), signifiers (18). | Changed guest, renamed the guest and ran a simulated match. |
| Event booth | Guests had to find the designer controls to go back. A decorative QR looked actionable. | Add the step number, Back and Start over inside the guest view. Explain how to try the sample without a camera. Mental model (33), exit points (90). | Advanced through all four steps, favorited a photo, added a local wish and restarted the walkthrough. |
| Print store | Clearing a price wrote zero. Below-cost figures used the same styling as profitable products. | Keep edits as drafts with a live calculation, below-cost warning, Save, Cancel and Undo. The displayed difference excludes costs beyond the listed lab cost. Loss aversion (65), feedforward (52). | Cleared a price, entered a below-cost value, saved and restored the prior amount. |
| Watermark & FTP | The transfer queue was separated from its controls by a tall comparison view. The canvas forced all photographs into one aspect ratio. | Separate image settings from sample transfers. Put controls near the photograph, preserve its proportions and redraw on return. Chunking (95), proximity (24). | Added a sample transfer and verified that the canvas rendered again. No external upload was attempted. |

### Studio

| Tool | Friction observed | Implemented change and rationale | Browser check |
| --- | --- | --- | --- |
| Albums | Layout names hid capacity. Placing a photo could displace another without a recovery action. | Name layouts by photo count, outline placed frames, track distinct photos used, and provide one-step undo for spread changes. Feedback (27), goal gradient (51). | Replaced a photo and added a spread, undoing each change. |
| Invitations | Typography appeared between the title label and input. A simulated yes inflated the guest total. | Group typography with styling. Switch between Edit and Preview on small screens. Simulations move one pending reply to yes and can be undone. Proximity (24), consistency (66). | Simulated a reply and reversed it. |
| Shot lists | Long instructions were clipped, and checked items remained mixed with unfinished work. | Wrap full instructions, expose check states and add a Remaining view with counts for shots and gear. Selective attention (14), chunking (95). | Checked an outstanding item and added another from the keyboard. |
| Portfolio | Mobile users had to scroll past the full form to inspect changes. An empty featured list gave no explanation. | Provide Edit and Preview modes on narrow screens, expose device and theme selection, count galleries and explain how to populate an empty preview. Discoverability (82), feedback (27). | Removed featured galleries in an isolated session and checked the empty preview. |

### Business

| Tool | Friction observed | Implemented change and rationale | Browser check |
| --- | --- | --- | --- |
| Quotes | Item totals and the final balance were separated by unexplained adjustments. | Show quantity, rate, discount, tax, payments and balance together. On phones use a quote picker above the breakdown. Cognitive load (4), proximity (24). | Switched to an accepted quote and verified its payment action. |
| Contracts | A sketch could be lost or carried across agreement changes. | Associate the pad with one agreement and ask before discarding an unfinished sketch. Explain the local sample scope. Loss aversion (65), feedforward (52). | Drew a test stroke, discarded it when switching and verified Save stayed disabled on return. |
| Crew & finance | A fixed sample margin and a target based on all quotes looked like measured monthly results. Permissions relied on color. | Identify assumptions and the quote scope. Use checkmarks, named pressed states and immediate undo for access changes. Framing (23), feedback (27). | Toggled and restored a permission. |
| Tasks & expenses | Owner changes were uncontrolled, and completed rows obscured open work. | Persist owner IDs locally, start new tasks unassigned and filter to remaining tasks. Keep expense removal reversible. Recognition (101), goal gradient (51). | Filtered tasks, changed an owner, reloaded to verify the assignment and undid expense removal. |

### Cross-tool checks and limits

All 13 representative interactions ran in isolated Chromium sessions on desktop and a 320-pixel dark phone layout. Layout checks included 375, 768, 1024 and 1366 pixels. A reload check exposed a route mismatch in hidden tools. Each mounted tool now receives its own tab identity, and the app mounts tools as they are visited in the current session.

Test with photographers before drawing conclusions about ease of use. Useful observations include whether they can recover a displaced album photo, distinguish an estimate from a recorded payment, and locate an outstanding gear item without reading completed rows. The browser checks used sample data and simulated device sizes. They did not test physical devices, real deliveries or external transactions.
