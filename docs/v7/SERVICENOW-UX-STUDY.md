# ServiceNow ITSM UX study and Samadhan gap analysis (2026-12-03)

**Sources.** The user pointed at the YouTube channel *ServiceNow Helpdesk Hindi* (`@ServiceNowHelpdeskHindi`). Its pages are rendered by JavaScript, so a plain fetch returned no titles, and the Chrome extension was not connected to this session. This study therefore draws on ServiceNow's publicly documented UI (UI16 / Next Experience, Service Operations Workspace, Employee Center, CMDB Workspace, Change / CAB Workbench, HAM / SAM), which is what the channel's ITSM walkthroughs demonstrate. We borrow **interaction patterns only**: no ServiceNow names, look or branding go into Samadhan.

## 1. How ServiceNow is organised

### 1.1 Navigation
| Pattern | What it does |
|---|---|
| **All menu + filter navigator** | Every application and module is in one tree (Incident > Create New / Assigned to me / Open / All). Typing "inc" filters the tree at once, and typing a table name plus `.list` opens it. |
| **Favorites** | Stars any module, list filter or record. Favourites sit in their own menu and can be renamed and coloured. |
| **History** | The last records and lists opened, with time, one click away. |
| **Workspaces menu** | Role-based workspaces (Service Operations, CMDB, Asset, Change) instead of the classic forms. |
| **Global search** | One box across tasks, KB, catalog and people, with results grouped by type. |

### 1.2 Lists
- **Filter breadcrumbs.** Every condition shows as a breadcrumb (`All > Active = true > Assignment group = Network`). Clicking a crumb removes the conditions after it.
- **Condition builder.** AND / OR conditions; a filter can be saved as a favourite or a named filter.
- **Right-click cell:** *Show matching*, *Filter out*, *Copy*.
- **Right-click header:** *Group by*, which shows groups with counts and lets you expand or collapse them; also *Sort*, *Bar chart* and *Export (Excel / CSV / PDF)*.
- **Personalize list** (gear). Each user picks and reorders their own columns.
- **Inline editing.** Double-click a cell to edit it, or edit several selected rows together.
- **Visual cues.** Priority colour dots, and SLA stage colours in a column.

### 1.3 Record form (incident, problem, change)
- **Header.** A 2-column top section with number, caller, category, CI, impact / urgency / priority (calculated), state, assignment group and assigned to. Mandatory fields are marked red.
- **Process flow.** A state stepper across the top (New > In Progress > On Hold > Resolved > Closed).
- **UI action buttons.** *Update*, *Resolve*, *Assign to me*, *Create problem*, *Create change*, *Create KB article*. "Follow" puts you on the watch list.
- **Sections or tabs.** Notes, Related records, Resolution information.
- **Activity stream.** Comments (customer-visible) and work notes (internal) in different colours, plus field-change history. A **filter** shows only comments, work notes or chosen field changes.
- **Contextual search.** While the short description is typed, matching KB articles and similar incidents appear beside the form.
- **Related lists at the bottom:**
  - Task SLAs, with a green / amber / red progress bar and the % of time used;
  - Affected CIs, Impacted services, Child incidents and Approvals;
  - Problems and changes, Attachments and Email log.

### 1.4 Agent workspace (Service Operations Workspace)
- **Landing page.** "My work" counts (assigned, overdue, about to breach) and list tabs.
- **Multi-record tabs.** Several incidents stay open as tabs in one screen, and you switch without losing your place.
- **Contextual side panel (Agent Assist).** Search, recommended KB, similar records, CI details and requester details, plus their open tickets.
- **Playbooks.** Guided steps for a type of work (e.g. a P1 network outage), each step with its own form or checklist.
- **Major incident workbench.** Timeline, communication plan, child incidents and updates sent to stakeholders.

### 1.5 Problem, Change, CMDB, Asset
- **Problem.**
  - States: New > Assess > Root cause analysis > Fix in progress > Resolved.
  - Problem tasks, **known error** with a workaround (published to KB), and linked incidents.
- **Change.**
  - Standard, Normal and Emergency types; a **standard change catalogue** of pre-approved templates.
  - A **risk assessment questionnaire** that calculates risk.
  - **Conflict detection** (same CI, overlapping window, blackout or maintenance window).
  - The **CAB Workbench** (meeting, agenda of changes, decisions) and the **Change Schedule** calendar.
- **CMDB.**
  - CI classes (server, application, network, business service); relationships.
  - A **dependency view** (graphical upstream and downstream map); CI health (completeness, staleness, duplicates).
  - Impacted services computed from the CI.
- **Asset (HAM / SAM).**
  - Asset life cycle: On order > In stock > In use > In maintenance > Retired > Disposed.
  - Stockrooms, assigned-to user, contracts, warranty expiry alerts, depreciation, software licence entitlements and compliance.

### 1.6 Requester side (Service Portal / Employee Center)
- **Home.** Search first ("How can we help?"), popular items, announcements and the requester's own open items.
- **Two entry points.** *Get help* (an incident) and *Request something* (catalog items with variables and approvals).
- **Deflection.** As the requester types, matching KB articles appear.
- **My requests.** Status per request, a stepper, comments and attachments.
- **Virtual agent / chat** for the frequent asks.

## 2. Samadhan today (same areas)
| Area | Samadhan has | Notes |
|---|---|---|
| Navigation | Menu in Operate / Control / Govern (15 items, role-filtered), `+ New` by type, global search (tickets, contacts, KB), single-key shortcuts, notification bell | There is no type-to-filter menu, no favourites and no list of recently viewed records |
| Lists | Quick tabs, More views, saved views, multi-select filters, due filters (overdue / today / next 8 h), bulk actions (assign to Me...), counts, Board (kanban) | No filter chips to remove one filter at a time, no per-agent columns, no group-by with counts, no right-click "show matching / filter out" |
| Ticket form | Header pills, ITIL lifecycle strip, watch, previous / next, merge / link / child, scenarios, collision detection, to-dos, combined messages + calls timeline, activity log, CI panel, problem card, change plan, approvals, knowledge capture | There is no one-click **Assign to me** (only the dropdown), the activity can't be filtered, and the SLA shows as a badge rather than as % used |
| Agent workspace | Dashboard, Service overview, Helpdesk dashboard | No multi-ticket tabs, no proactive side panel (similar tickets + KB while working), no playbooks |
| Major incident / Problem | MI banner, PIR card, problems / KEDB, candidates, duplicates | Comparable |
| Change | Catalogue, type, risk, window, freeze check, transports, approvals, SoD, calendar, registers | Risk is picked by hand (no questionnaire), there is no conflict check on the same CI in an overlapping window, and no CAB agenda / meeting view |
| CMDB / Asset | Classes, life cycle (Planned > In stock > In use > In repair > Retired > Disposed), warranty flag, relationships list, verification, audit, linked tickets | Relationships are a list only (no dependency / impact view), and there are no warranty-expiry reminders |
| Requester | Portal (no login) with "find an answer first", app picker, catalogue requests, status check, CSAT, approval links; Self-service for signed-in Requesters | The article search is a separate box above the form, not suggestions under the subject as people type; no chat |

## 3. Improvement opportunities (ranked by value for the end user and the central helpdesk)

### A. Quick wins (frontend-led, small, low risk)
1. **Menu search + Favourites + Recent.**
   - A "Find screen..." box at the top of the menu filters the items as you type.
   - A star on any screen or saved view, and "Recently viewed" for the last 10 tickets (stored in agent prefs).
   - This saves clicks for agents who live in 3-4 places.
2. **Assign to me** button in the ticket header, plus "Assign to me" in the list's row hover. It is the most-used action in a central desk.
3. **Filter chips on the ticket list.** Each active filter shows as a chip with ×, plus *Clear all*, so agents see at a glance why the list is short.
4. **Activity filter** on the ticket: All · Replies · Private notes · Field changes · Calls.
5. **SLA progress bar** in the ticket header (response and resolution): the % of time used, green < 75 %, amber 75-100 %, red when breached. The same colour dot appears in the list's SLA column.

### B. Medium (frontend + small API)
6. **Personal list columns and Group by.** Each agent picks columns (saved in prefs). Group by status / priority / agent / group / application shows counts, and the groups can be collapsed.
7. **Multi-ticket tabs.** Up to 5 open tickets as tabs under the top bar, so a helpdesk agent on a call can jump between tickets and the list without losing a half-written reply (drafts already persist).
8. **Assist side panel on the ticket.**
   - Similar open and recently resolved tickets (the same engine as the intake classifier / duplicate candidates) and top KB articles for the subject, with one-click insert into the reply.
   - The requester's other open tickets.
9. **Portal deflection inline.** Matching articles appear under the subject while the requester types (debounced), with "This solved it" to cancel the ticket. This cuts ticket volume.
10. **Playbooks.** A per-category checklist (e.g. "New joiner access", "Laptop not booting", "SAP user lock") that pre-fills to-dos when the category is set. It builds on the existing to-dos and scenarios.

### C. Larger (process value; plan with the change / CMDB owners)
11. **Change risk questionnaire.** 5-7 questions (users affected, back-out tested, outside window, CI criticality...) calculate Low / Medium / High; the agent can override with a reason.
12. **Change conflict check.** A warning when another approved change touches the same CI or application in an overlapping window. The freeze check already exists.
13. **CAB agenda view.** The changes awaiting CAB for a meeting date, decided in one screen (approve / reject / defer, with minutes).
14. **CMDB impact view.**
    - An upstream / downstream tree from the relationships.
    - On an incident with a linked CI: "This also affects: <apps / services>".
    - Warranty-expiry reminders 30 days before the end date.
15. **On-call roster** for after-hours escalation (whose phone rings for P1 at night), feeding the escalation matrix.

Not recommended now: inline list editing (risky for audit and mandatory-field rules; bulk actions already cover it) and a chat bot (wait until portal deflection data shows the top intents).

## 4. Suggested order
Wave 1 = A1-A5 (one release, frontend-led, e2e covered). Wave 2 = B6-B9. Wave 3 = B10 + C11-C12. Then C13-C15 with the process owners.

## 5. Video study (2026-12-05) - 8 training videos, ~3 hours, ~800 key frames

Source: videos downloaded by the user (`D:\Downloads\Ticket`, not in git): Incident, Problem, Change (78-min course),
CMDB masterclass, Asset overview, Service Catalog, Catalog Item, Content Item. Key frames were extracted and read
screen by screen (no audio). The asset video is a whiteboard talk only (no screens).

### 5.1 Patterns seen on screen
- **State-driven action buttons**: each state shows only its valid next step as one highlighted button (Assess -> Confirm ->
  Fix -> Resolve -> Complete); a small pop-up asks only that step's required fields (cause notes, close code).
- **Chevron progress bar** on every record (New > In progress > On hold > Resolved > Closed), passed states ticked.
- **Required fields only when moving forward**: red banner naming the missing fields, the tab holding them marked.
- **Impact x Urgency -> Priority**, live and read-only. **Knowledge suggestions while typing** the short description.
- **Ready-made queues** per process (Assigned to me, Open - Unassigned, Resolved...), starrable as favourites; filter
  breadcrumb; "recent selections" in pickers; previous / next record arrows.
- **Change**: a type chooser page with cards (Normal / Emergency / pre-approved templates, success rate); one
  next-state button; tasks auto-created at Implement; actual start/end captured automatically; conflict check that warns
  but does not block; approvals in stages (group, then CAB "first response").
- **Catalog**: category tiles + one search box; item page with a short form, help text per question, "delivery time";
  confirmation with request number, ETA and a stage tracker; content items that open a KB article with "Create incident".
- **CMDB**: related-items tree on the CI with hop counts; dependency map; class tree with record counts.
- **End-user incident form**: only urgency + description; the requester sees a cut-down view and a timeline.
- Clumsy (avoid): lookups in pop-up windows, SLA only in a related list, menus with ~20 technical items, the State dropdown
  that lets agents skip steps, unlabelled stage dots, the hidden paperclip, dense forms showing unused fields.

### 5.2 Other service desks (Jira Service Management, Freshservice, Zendesk) - patterns relevant to a group-wide desk
- Portal-first: one search box, request types in plain words, "waiting for customer" made obvious, the customer can
  confirm or reopen. Known issues / announcements on the portal with "I'm affected too" (cuts duplicate tickets in an
  outage). Article feedback ("Was this helpful?") to find weak articles. Customer satisfaction after close.
- Agent: "Assign to me", queue counts, removable filter chips, SLA countdown bars, macros (Samadhan: scenarios), collision
  detection (Samadhan: presence), side conversations (Samadhan: forward), organisations per company (Samadhan: companies).

### 5.3 Decision - what Samadhan already had, what was added, what was not
Already in Samadhan (no change): priority matrix, KB suggestions while typing, routing hint, catalogue questions,
approval chains with one-click links, CAB / change calendar, conflict-free change rules, CMDB with relations, major
incidents with bridge + update clock, problem candidates, PIR, CSAT, presence, scenarios, saved views, data scope per company.

Added on 2026-12-05 (no new table, no migration):
| Area | Change |
|---|---|
| Self-service home | Redesigned: greeting + one search box for answers (article reader with "Did this solve your problem?"), four plain choices, "needs your attention" card, open tickets with a labelled progress bar, contact strip. Works at 360 px. |
| Known issues | A major incident's team posts one plain sentence for requesters (`PUT /tickets/:id/major/notice`, permission `ticket.declareMajor`); self-service shows it with **"This affects me too"** (a linked ticket, once per person). Stored in `settings` (`selfService.notices`), hidden automatically when the incident is resolved or stood down. |
| Raise a request | Screenshots / files (paste or pick; same file checks and limits as the portal), suggested answers open in a reader. |
| Follow a ticket | Five labelled steps (Raised, With team, In progress, Resolved, Closed), due times with "late" hint, chat-style conversation, **Waiting for you** banner, **"Yes, it works"** (closes, or records the confirmation when a desk rule is still open), reply with files, search + filter chips (Open / Needs you / Resolved / All). |
| Agent | **Assign to me** on the ticket header; **SLA bars** (first response, resolution; % of time used); **filter chips** above the ticket list (remove one filter, or clear all); "Go to" menu (search screens, starred screens, recent tickets, key G); activity filter (All / Replies / Notes / Calls / Changes). |
| Database | 82 tables, 25 MB on dev, 197 indexes - kept as they are: each table is one concept, the 1:1 detail tables (SAP, IT, change, programme) keep the ticket row narrow, and the size is tiny. One fix: the problem-candidate job no longer rewrites unchanged rows (dev: ~10,800 needless updates of 19 rows). 53 indexes unused on dev are kept (dev traffic is not production traffic; additive rule). |

Not added (and why): the shopping cart / pricing (internal desk), three request numbers per order (one ticket number is
simpler), a State dropdown that skips steps (Samadhan checks rules on every status), a chatbot, inline list editing.
Candidates for later: next-step buttons + chevrons per desk status flow, CI chips with an upstream / downstream panel on the ticket, on-call roster, change type chooser cards.

2026-12-06 (added on request): the service catalogue with pictures - picture cards in self-service ("Popular requests",
"See all", "Is it one of these?"), New ticket and the portal; admins upload a picture per item.

### 5.4 VAPT notes for the 2026-12-05 changes
Every new self-service route sits behind the self-service sign-in check and per-person rate limit and only touches the
signed-in person's own tickets (404 otherwise). Uploads use the existing file-type / size / per-ticket checks. Article
HTML and replies are sanitised in the browser (DOMPurify, no forms / frames / images, safe links). Notice text is plain
text (React escapes it, 300 characters). Article feedback uses a fixed column choice (no user input in SQL).
API tests: self-service block in `tests/api.test.js`; browser: `self-service` test in `e2e/samadhan.spec.ts`.

2026-12-06 picture catalogue: pictures are uploaded by admins only (admin.catalog, audited), PNG / JPEG / WebP by content
(magic bytes) up to 1 MB - SVG (script) and everything else refused whatever the name. They are served without sign-in
(the portal has none) by numeric id, for active items only, with the stored type, `nosniff`, `default-src 'none'; sandbox`
and a per-address rate limit; the admin screen says every requester sees them. Self-service catalogue requests reuse the
portal's checks (portal-visible items of open desks, required answers, manager email rules).
