# StillRoom Studio OS

**Scope and assumptions**  
The default Vite entry is a desktop UI prototype. It starts fresh on reload. Every photograph and font is bundled. The trial is a display state. No personal files, real credentials or payment details are needed. Edits are CSS previews. Search, sample verdicts, QR artwork, messages, orders and exports are demonstrations. The native application is outside this entry.

## 1. Product

StillRoom brings a shoot, its client and its deliverables together. Daylight surfaces support planning. A charcoal canvas leaves the photograph in focus during review. The voice is concise and specific about decisions, counts and what remains to do.

## 2. Visual system

The tokens live in src/prototype/studio.css and style.css. Daylight #F7F8FA, atmosphere #DDEEFF, ink #17191C, charcoal #17181B, amber #F5A623 and keeper green #13AD80. Plus Jakarta Sans handles controls at 12–14 px, section labels at 18 px and titles at 28–43 px. Newsreader italic marks editorial moments. JetBrains Mono carries file metadata and technical labels. Most spacing uses 4, 8, 12, 16, 24 and 32 px. Controls use 8–13 px radii and photographs use 6–16 px. Identity.tsx supplies the aperture and 24-unit line glyphs. Selection uses outlines, labels and checkmarks in addition to color. Reduced motion disables the print movement and CSS transitions.

## 3. Screen map

StillRoom opens in Culling. Try a sample shoot opens the portrait comparison immediately. Choose a sample shoot lets you preview an import from a bundled folder. Choose a shoot title or photo strip to open its overview. Open Room resumes review.

Tour introduces the same sample shoot. Back to shoots keeps in-session decisions. New sample creates a fresh copy and leaves the previous shoot in the library.

The floating navigation connects Home, Culling, Delivery, Studio, Business and Automations. The studio name opens Settings, which contains Personalization, appearance, keyboard help, replay and licensing. Ctrl/Command K opens search. Escape closes dialogs or returns to Culling from review.

## 4. Screens and states

| Surface | Layout and interaction | Feedback and recovery |
| --- | --- | --- |
| Welcome | Aperture, interactive portrait prints, Try a sample shoot | Back to shoots or Escape returns to Culling |
| Selection | Paired portraits, grouped thumbnails, verdicts and live totals | P, R and X keep, flag for review or cull. Ctrl/Command Z undoes. Continue to the grid, gallery or overview |
| Personalization | Genres, up to three ordered priorities, studio name, initials and appearance in Settings | Blank names use StillRoom. Restore defaults resets preferences |
| Home | Current project and counts, ordered actions, calendar and recent projects | Return to the same project or choose another |
| Culling | Presets, strictness, recent shoot cards, search and a floating filter dock. Project opens a timeline, client details, tasks and creative tools | Clear filters recovers an empty search. Import selects only bundled folders |
| Review | Grid, loupe and comparison, filters, frame inspector and filmstrip | G/E/C change view, arrows navigate, P/R/X decide, Ctrl/Command Z undoes. Pin A compares against a stable reference. Click the Review count, finish the remaining decisions and choose Prepare gallery |
| Edit and Video | Before/after divider with presets, adjustments and frame strip. Video selects has trim handles, markers and clip decisions | Original clears the chosen frame’s adjustments. A look can be applied to every keeper and undone. Color and crop previews carry into delivery and albums. Playback advances through sample stills |
| Delivery | Project selector, keeper cover designer, client preview, gallery tools, guest matching, event booth, print and transfer previews | Zero keepers links back to review. Shortlists survive closing preview. The designer and client see the same cover layout. Choose Panorama, Folio or Diptych |
| Studio | Albums, invitations, portfolio, calendar and shot lists | Calendar days filter the agenda. Full keeper albums and approved client albums have separate layouts. Restoring an earlier set of frame IDs restores its custom layout |
| Business | Clients, quotes, contracts, crew, finances, tasks and expenses | Sample decisions stay in the session |
| Automations | Workflows and color presets | Draft messages and conditions are editable. No messages leave the app |
| Export and licensing | Keeper count, output, destination, comparison and one-time purchase | XMP preview is available on trial. Advanced output opens Pro on request. Invalid keys show an error. SR-DEMO-2026 demonstrates activation |

There is no asynchronous network loading or network error state. Tour shows progress through the introduction and the sample review. Dialogs, filters and sample inputs provide local recovery without external calls.

## 5. Walkthroughs

1. In Culling or Tour, choose Try a sample shoot. Select the portrait with closed eyes, press P, and watch the keeper count increase. Undo the change and choose Open review room. Return to Culling with Escape.
2. In Delivery, choose a keeper as cover and open Client preview. Open a photo, use the arrows to compare frames and press F to shortlist. Escape returns to the gallery. Submit Selection and choose Open client album. Switch between the two versions in Studio → Albums. Select a layout, then drag a keeper into the spread or click its thumbnail.
3. Open a project, choose Export, select CSV and explore Pro. Compare all features, then Continue free trial to recover the export choice. Get StillRoom Pro opens a simulated confirmation for $49 once. No payment occurs.

## 6. Engagement decisions

The first verdict change updates both the counts and the contact sheet. The photographer can accept the suggestions as given. The next action opens the same shoot, and an empty selection guides the photographer back to review. Purchase appears only on request. The one-time total, trial return and simulated checkout keep the choice explicit.

## 7. Implementation and verification

On Windows, use `npm.cmd run dev -- --port 5182`. The entry is src/prototype/main.tsx. Rolls.tsx renders the shoot library. Welcome.tsx handles Tour, sample review and personalization controls and Desk.tsx implements navigation, projects and editing. Photography.tsx shares the visual adjustments, selected frame and cover composition across workspaces. Use npm run lint for TypeScript and npm.cmd run build -- --outDir dist-prototype for a static build. With the server running, python -X utf8 prototype-preview/verify.py exercises Chromium with storage, fetch, printing and off-origin requests guarded.

