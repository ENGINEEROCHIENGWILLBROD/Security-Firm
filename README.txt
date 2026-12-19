SECURITY MANAGEMENT SYSTEM - ONLINE (FIREBASE)

SIGN-IN: Firebase Authentication, by email. Each firm, its departments and its management staff are
registered in the Super Admin app.

OPEN IN ACODE
1. Extract the ZIP. 2. Open the folder in Acode. 3. Open index.html and tap Preview.

FILES
index.html  App shell, login screen, form popup
style.css   Branding (navy + red), per-firm logo comes from Settings, responsive, print styles
script.js   Login, roles, all modules, dashboard, reports, backup
logo.png    Default logo (login screen, printed reports)
shield.png  Shield only (browser tab icon)

STARTING A NEW FIRM (EVERYTHING STARTS AT ZERO)
- A new security firm has no records at all: no sample guards, sites, clients, cases, uniforms or trainees. Everything is
  added by the firm itself.
- The Super Admin registers the firm, then its departments and management staff, and gives each person their email and a
  TEMPORARY password.
- The person signs in with their email and the temporary password. The app then asks them to create their own password
  (8+ characters) before they can continue. That is a one-time step; after it they sign in with
  their own password. Until then their status shows "Awaiting first login".

WHAT WORKS
- Menu > Management (administrator only) opens the DEPARTMENT PORTAL: search, "+ Add new", and a
  horizontal entry row for Salutation (drop-down) + Name, ID No, M/No, Phone and Designation (drop-down arrow: Senior security
  guard (in charge), Area Supervisor, Field officer, Operation manager, General manager, Store officer,
  Accountant), Start date, plus the person's email and a temporary password. The administrator gives them both.
- After sign-in the dashboard shows "Logged in: MR. FULL NAME (DESIGNATION)" in capitals.
- Login page lists every department. Pick yours, sign in with email and the temporary password, then
  create your own password (8+ characters).
- Area Supervisors added under Management are listed under Supervisors (SUPERVISOR PORTAL), not on the
  Department Portal list. They have the same Details and resignation date there.
- Details button on each person shows everything. Pick a Resignation date there and press Save to
  change them from Active to Resigned (a resigned account can no longer sign in). Start and
  resignation dates show on the list and are searchable.
- Access by designation: Senior security guard = guard access; Area Supervisor, Field officer, Operation
  manager, General manager = supervisor access (add and edit, no delete); Store officer, Accountant =
  Dashboard and Reports only. Also supervisor access: HR, Finance, Administration, Training and ICT Managers,
  Control Room Supervisor. Compliance Officer = Dashboard and Reports only.
- Add, edit, delete, search for: Guards, Sites, Deployment, Attendance,
  Occurrence Book, Incidents, Patrols, Supervisors
- All Guards lists every guard on record. New recruits are registered under Guard Deployment
  ("Deploy new guard": name, guard number, phone, status, site, assignment type, shift, start date).
- Deployment: Permanent or Reliever assignments. Relievers have a relief reason (off day,
  annual leave, sick leave, emergency, replacement), the permanent guard they replace,
  start and end dates, and availability (Available / Deployed / Unavailable). Overlapping
  relief dates for one guard are blocked. Every assign, change and removal is kept in
  Deployment history (per guard via the History button, and the latest on the page).
- Training Manager: the COMPLETED TRAINING PROGRAMMES box on the Training Dashboard (also in the menu) lists
  finished sessions. Open one to see the trainees who completed it and everyone marked present during its
  dates, tick who to send (Select all available), then press TRANSFER SELECTED TO STORE OFFICER. A copy is sent;
  the Training Manager's trainee records, attendance and results stay unchanged. Sent trainees show "Sent" with
  the date and cannot be sent twice for the same session.
- Store officer: dashboard button TRANSFERRED TRAINEES (and menu item) lists every trainee transferred to them,
  with search and print.
- Menu button (top-left) drops down all pages in small text; no side bar
- Dashboard in classic depot style: six count boxes (total guards, on duty, absent, on leave,
  open incidents, active sites), action button row, guard search, guards-by-site table and
  recent deployments table, all calculated from your records
- Reports with print option, CSV export per module
- Backup download and restore

IMPORTANT
- Data is saved in this browser only (localStorage). Different phones will not share data.

NEXT PHASE
Firebase Authentication + Firestore with security rules so all staff share one
database with enforced roles. All data access goes through load(), save() and db
in script.js, which is where Firebase will plug in.

SUPERVISOR PORTAL AND AREAS
- Menu > Area (administrator only): list the areas (Eastern, Western, ...). An area in use cannot be deleted.
- Menu > Supervisors is the SUPERVISOR PORTAL. "Indicate" (administrator) searches a supervisor, picks an
  Area (from the Area list) and a Shift (Day or Night). Area and shift show on the list and in Details.

LEAVE
- On the Dashboard the ON LEAVE box is clickable and opens the LEAVE DASHBOARD.
- Choose a Type (drop-down), then type the Guard No (or M/No for management staff), or pick a name. Full
  name, ID No and Phone fill in and the person's record and past leave are shown.
- "Set up" reveals Start date and End date. Save adds a full record (name, numbers, phone, site or
  designation, dates) to the leave list. Overlapping leave for the same person is refused.
- The ON LEAVE count = people whose leave covers today (plus guards marked On leave in All Guards).

DEPARTMENT PORTAL (Menu > Management)
- "+ Add new" opens a full registration page (no list). Both pages have "Back to main dashboard".
- On this page the ☰ button opens the Department portal menu: Add departments, Edit department names,
  Assign department heads, Register department employees, Assign employees to departments, View department
  performance, Activate or deactivate departments, Generate departmental reports.
- A head must be an employee of that department. Inactive departments cannot receive new employees.
- Performance uses the staffing and leave records held here (staffing level needs a target number).
- Reports: choose a department or all, then Print / Save PDF or Download CSV.

COMPANY PROFILE (Menu > Settings, administrator)
- Company name, logo upload, P.O. Box, Location, County, Tel, Mobile, Website link and Email.
- After saving, the dashboard of every account shows the logo and company name with the address beneath.
- The "Logged in: ..." line uses the same colour as the company name for every account.
- Saved in this browser with the other records (local mode). The Backup file includes it.

CLIENTS (Menu > Clients) - CONTRACTS, AGREEMENTS AND RENEWALS
- Register contract: client, contract number, site covered (one site or all of the client's sites),
  commencement date, expiry date, renewal deadline and the signed agreement (PDF, Word file or a photo/scan).
  The renewal deadline fills in 30 days before expiry; change it if the contract needs more notice.
- Photos of agreements are shrunk automatically. Other files can be about 1.5 MB. Files are kept in this
  browser with the other records (local mode) and are included in the Backup file.
- Renewal deadlines panel lists every contract whose deadline falls in the next 90 days or is overdue, with the
  days left. Contract status: Active, Upcoming, Renewal due (30 days or less), Renewal overdue, Expired.
- Renew: enter the new expiry date and renewal deadline (and optionally the renewed signed agreement). The
  renewal is recorded in the contract's Renewal history (Details button).
- Guards assigned: the guards assigned to the contract's client (see ADD CLIENT), shown with the number required
  from Site Management.
- Details shows everything for one contract, the guards on it, the client's contact person, and opens or
  downloads the signed agreement. Edit can replace or remove the agreement.
- Clients list: see ADD CLIENT below. A client with contracts or sites cannot be deleted. Search covers contracts,
  clients, assignments, areas and guard names. Export CSV and Reports include contracts.

ADD CLIENT, AREAS AND GUARD ASSIGNMENTS
- Menu > Clients > "+ Add client": Client name (press "+ Add another client" for more than one name on the same
  assignment), Assignment, Phone, Email, Address, Area where the assignment is (drop-down arrow listing the areas
  created under Menu > Area), then DAY SHIFT GUARDS and NIGHT SHIFT GUARDS (each has its own search box; tick as
  many guards as needed).
- A guard has ONE current assignment. Ticking a guard who is on another client's assignment moves him: the old
  assignment is closed with today's date and the new one starts today. Unticking a guard ends his assignment.
- Menu > Area now lists, for each area, its assignments (with client and guard count) and the supervisor(s) of
  the area. An area used by a client assignment cannot be deleted.
- Menu > All Guards: the "Current assignment" column shows the assignment he is on now (guards with no client
  assignment show their old Assigned site). The Edit button is replaced by Details, which shows the guard's
  record, current assignment, area, area supervisor and ALL assignments he has had with dates.
- Searching All Guards (also from the dashboard search) matches current and past assignments, and when five
  guards or fewer match, each one's full assignment history is listed under the table.
- Records saved before this update are converted automatically: a guard assigned to a site of a client becomes
  assigned to that client, and the client's assignment is the site's name. Set the area by editing the client.

DAY AND NIGHT SHIFT GUARDS (Add client)
- A guard ticked in the Day box is greyed out in the Night box (and the other way round), so he cannot be on
  both shifts. Guards already on a day shift (here or at another client) are listed only under Day shift, and
  night guards only under Night shift. Guards with no assignment appear in both boxes.
- To change a guard's shift, remove him from his current assignment (untick and save); he then appears in both
  boxes again. Shift is shown in the Clients list, the guard's Details and his assignment history.
- Existing guards are given a shift from Guard Deployment (Night if that is his shift there, otherwise Day).

SHIFT DASHBOARD (v13)
- Dashboard button SHIFT, and Menu > Shift. A search box sits under the title; beneath it two full-width lists: DAY SHIFT on top and NIGHT SHIFT below, each listing the guards on that shift (name, guard no, current assignment, status, date he joined the shift).
- "Change shift" button (where the Add button normally sits; administrator and supervisors). It opens a search layer listing all guards (terminated guards excluded). Search a guard, press "Change shift" at the end of his row and he moves Day to Night, or Night to Day.
- A change is saved on the guard: his Details show his Shift, "Last shift change" and a "Shift changes" list (Day -> Night, date with year, who did it). His assignment history gets a new line, the client's day/night guard lists and the Deployment record are updated too.
- A guard with no assignment or deployment is counted on the Day shift until changed.

AREAS (v13)
- Menu > Area: click an area to see its supervisor(s), its assignments and the guards on each (Day and Night). Click an assignment to see the client, supervisor, contact details, contract and every guard signed in, with the date he started. Click a supervisor to open his details. Guard names open the guard's Details.

CALENDAR (v13)
- Client contracts (Register, Edit and Renew): date fields now open a digital calendar (month and year drop-downs, arrows, Today, Clear). Days outside the allowed range are greyed out (renewal expiry must be after the current expiry; deadline cannot be after expiry).

MENU SWAP (v14)
- MANAGEMENT is now a button on the main dashboard (administrator only) and is no longer in the menu.
- DEPLOY GUARD is no longer on the dashboard. It is in the menu as "Deploy guard" and opens the Guard Deployment page, where "Deploy new guard" and the deployment history are.

TRAINING MANAGER PORTAL (v15)
- Log in with the "Training Manager" department. The dashboard shows only: Total employees, Employees trained, Employees awaiting training, Upcoming training sessions, Completed training programmes.
- Menu: Training Dashboard (home), Training Attendance, Training Programmes, Training Assessment & Exams, Guard Skills & Competency, Training Schedule, Training Reports.
- Total employees = all guards not terminated. Trained = guards marked Present or Late in Training Attendance. Awaiting = total minus trained. Upcoming sessions = Training Schedule sessions with status Scheduled dated today or later. Completed programmes = Training Programmes with status Completed.
- Training records are saved with the other data, so Backup and Restore include them.

TRAINING MANAGER DASHBOARD UPDATE (v16)
- The Training Dashboard now matches the main dashboard layout: count boxes, action buttons, search, and two tables.
- Buttons: ADD TRAINEE (full name, ID No, phone, date recruited, programme, status) and ATTENDANCE.
- SEARCH TRAINEE searches name, ID No, phone, date recruited, programme and status, and opens the Trainees list.
- TOTAL TRAINEES table (replaces Guards by site): trainees per programme with In training, Completed and Withdrawn counts, and a TOTAL row. Trainees with no programme show as "Not yet assigned".
- RECENT TRAINEES RECRUITED table (replaces Recent deployments): the 8 latest recruits with days in training.
- ATTENDANCE opens the Trainee Attendance register. Pick a date, mark each trainee Present, Late or Absent (or "Mark all present"), then Save register. The register lists every trainee recruited from the Training Manager's start date (from the start date on his Management record) up to the chosen date. Withdrawn trainees are left off. Past registers are listed underneath and can be reopened.
- Menu (Training Manager): new Trainees and Trainee Attendance pages. The older Training Attendance page (guards per programme) is unchanged.
- An ID No can only belong to one trainee. Trainees are included in Backup and Restore.

SESSIONS, TRAINEE DATES AND PERIOD SEARCH (v17)
- Training Schedule > "Add session": Programme (drop-down, now includes "Recurring Training"), Start date, End date (digital
  calendar), times, venue, trainer and Status. Leave Status on Scheduled: the system changes it to ONGOING on the start date
  and ENDED after the end date by itself (checked on every page load and every minute). Choose Cancelled to stop a session.
- Add trainee: pick a Training session; its Start date and End date fill in automatically and are locked. Programme comes from the
  session. With no session chosen the two dates can be set by hand. Changing a session's dates updates its trainees.
- Trainees list (all trainees): a "Search by training session period" bar on top. Choose From and To dates and press Search: only
  trainees whose session overlaps that period are listed, with the matching sessions shown. Clear shows everyone again.
- Every date field in the app now opens the digital calendar (month and year drop-downs, Today, Clear).


OFFICER DOCUMENTS (ONLINE, FREE PLAN)
- Officer documents and passport photos are saved online inside Firestore (no Firebase Storage or paid plan needed), at
  firms/{firmId}/guardDocs, so every signed-in device can open them. The existing Firestore rules already keep each firm private.
- Each file is split into pieces under 1 MB. Files stay at about 2 MB maximum (photos are shrunk automatically). The free plan
  gives 1 GB of Firestore space for everything, so prefer photos/scans over big PDFs.
- A copy stays on the device that added the file. Files added earlier (or while offline) upload automatically the next time
  that device signs in online. Documents that exist only on another device show a message until that device uploads them.
- Deleting an officer also deletes that officer's online documents.
- Later, if you move to the paid plan, these can be moved to Firebase Storage.


PROJECT DEMO AND DEPARTMENT UPDATES
- Demo: the whole system with made-up sample data at /Security-Firm/demo/ (also shown inside Super Admin > Demo and updates).
  It never connects to any real firm and nothing is saved. Choose a department to see the system as that department sees it.
  New features always show in the demo first.
- Updates: new features are written inside feat('key'). In the live app a feature stays hidden until the Super Admin publishes
  that update to the person's department (or to the whole system) and the person presses Update. The demo shows every feature.
- Waiting updates are listed in updates.json (key, title, notes, depts). Super Admin > Demo and updates shows them and has
  Publish live (planned department, another department, or whole system) and Withdraw.
- Published updates are stored online in the releases collection (publish rule: Super Admin only; republish firestore.rules).
- demo.js is published only with the demo copy, never with the live app.

END REPORTS (HR Manager and Main Admin)
- Update 'end-reports': an END REPORTS button on the HR Manager dashboard and on the Main Admin screen creates one PDF with the totals for resignations, security officers who deserted, disciplinary cases, employees on leave, sickness cases cleared through the sick sheet and salary withhold cases.
- Each item has a summary table (total, this month, last month, this year, last year) and two bar graphs: the last 6 months and the last 4 years. The red bar is the current month or year.
- Employees on leave: TOTAL is everyone on leave today; the graphs count each employee once per month or year in which their leave falls.
