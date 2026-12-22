# StillRoom interaction review

The review followed a shoot from import to client delivery, then checked the tools used to run the studio. The screenshots below use sample records.

| Area | Screens and states reviewed | Detail to check |
| --- | --- | --- |
| Home | Quick search, notifications, shoot selection, review, completion and undo | An unsuccessful search gives a way back and returns focus to the field. |
| Culling | Import, filters, first pass, photo inspection, shortlist, editing board and export | Escape closes the board even with a query entered. |
| Photo Lab | File search, picks, kit reset and [clear files confirmation](detail-pass/Clear%20files.jpg) | Zero matches preserve picks. Cancel has initial focus when clearing local files. |
| Delivery | Galleries, Sharing, gallery QR, [Guest matching](detail-pass/Guest%20matching.jpg), Event booth, Print store, Watermark & FTP | The active tool scrolls into view on a narrow display. |
| Guest event | Welcome and QR, selfie match, personal gallery and wishes | Review each step from the guest’s perspective. |
| Client preview | PIN, [empty shortlist](detail-pass/shortlist.jpg), notes, photo viewer and [print drawer](detail-pass/Print%20drawer.jpg) | A heart marks a favorite. Escape dismisses the top layer first. Print preview returns to the gallery without implying an order was placed. |
| Studio | Calendar, inquiries, bookings, resources, Albums, Invitations and QR, Shot lists, Portfolio | Check long forms, access to close controls and active submenus. |
| Business | Clients, Quotes, Contracts, Crew & finance, Tasks & expenses, invoices and payments | An expense removal offers Undo. |
| Job tools | Production search, shoot day, appointment preview, capacity, proofing, ledger and lab timeline | Clear a failed search and continue in the same job. |
| Automations | Workflow editor and preset tools | Check selection feedback and keyboard focus. |
| Settings | Appearance, upgrade, license entry, invalid key, backup and restore | An invalid key leaves a recovery path. |
| Shared navigation | [More](detail-pass/more.jpg) from all six workspaces and Settings | Current destination has a check. Icon motion acknowledges taps and respects reduced motion. |

## Repeat the checks

With Vite running locally and Playwright Chromium installed, run `python prototype-preview/verify_details.py http://127.0.0.1:5173`. An optional second argument names a folder for screenshots. This regression walk covers secondary tools, nested dialogs, no-result recovery and undo. The wider workflow scripts in `prototype-preview` cover the job lifecycle.

Coverage combines Chromium walkthroughs and source inspection. Some empty states depend on record combinations absent from the fixtures. Two date-sensitive workflow checks used a browser clock set to December 18, 2026 for their December 20 booking. Packaged desktop behavior, real purchases and external delivery were outside this run.
