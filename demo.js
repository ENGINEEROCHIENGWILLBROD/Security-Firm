/* DEMO SITE ONLY. This file is published only with the demo copy of the app (never with the live app).
   It shows the whole system with made-up sample data so the Super Admin can see how it looks. Nothing is read from or
   saved to any real firm. Reloading the page resets everything. */
(function () {
  if (!window.CSMS_DEMO) return;

  function demoSeed() {
    const d = today(), t = new Date().toISOString(), mk = o => Object.assign({ id: uid(), created: t, by: 'Sample' }, o);
    const cinfo = [['Sunrise Properties', 'Ann Karanja', '0700 000 101', 'ann@sunrise.example', 'Town centre'], ['Metro Logistics', 'Tom Mbugua', '0700 000 102', 'tom@metro.example', 'Industrial area'], ['Greenview Estates', 'Rose Wekesa', '0700 000 103', 'rose@greenview.example', 'Suburb'], ['Apex Retail', 'Paul Ndungu', '0700 000 104', 'paul@apex.example', 'Mall road']];
    const clients = cinfo.map(c => mk({ name: c[0], names: [c[0]], assignment: '', areaId: '', guardIds: [], phone: c[2], email: c[3], address: c[4] }));
    const sites = [['Office Complex', 'Town centre', 4], ['Warehouse', 'Industrial area', 3], ['Residential Estate', 'Suburb', 3], ['Retail Centre', 'Mall road', 3]]
      .map((s, i) => mk({ name: s[0], clientId: clients[i].id, location: s[1], need: s[2], status: 'Active' }));
    const names = ['Peter Otieno', 'Mary Wanjiku', 'James Kiptoo', 'Grace Achieng', 'Samuel Mutua', 'Faith Njeri', 'David Kamau', 'Esther Atieno', 'Joseph Mwangi', 'Lucy Chebet', 'Brian Omondi', 'Agnes Wairimu'];
    const guards = names.map((n, i) => mk({ name: n, idno: 'CS-' + String(i + 1).padStart(3, '0'), phone: '0700 100 0' + String(10 + i), siteId: i === 11 ? '' : sites[i % 4].id, status: 'Active',
      gtype: i === 11 ? 'Reliever' : 'Regular', designation: i === 11 ? 'Reliever Security Officer' : i === 0 ? 'Senior Security Officer' : 'Security Officer', nssf: String(2010000 + i * 137), shif: 'SHIF-' + (5000 + i), kra: 'A' + String(123456000 + i * 1111) + 'K',
      enlisted: addDays(d, -(60 + i * 190)), cEnd: addDays(d, [200, 12, 120, 300, 25, 220, 90, -5, 340, 60, 150, 45][i]), cStart: addDays(d, [200, 12, 120, 300, 25, 220, 90, -5, 340, 60, 150, 45][i] - 365), conduct: i === 5 || i === 9 ? 'Inactive' : 'Active' }));
    const gassign = [];
    clients.forEach((c, i) => { c.assignment = sites[i].name + ' guarding'; c.guardIds = guards.filter(g => g.siteId === sites[i].id).map(g => g.id); const nt = gid => { const x = guards.findIndex(g => g.id === gid); return x < 11 && x % 3 === 2; }; c.nightGuardIds = c.guardIds.filter(nt); c.dayGuardIds = c.guardIds.filter(x => !nt(x)); c.guardIds.forEach(gid => gassign.push(mk({ guardId: gid, clientId: c.id, clientName: c.name, assignment: c.assignment, areaName: '—', shift: nt(gid) ? 'Night' : 'Day', from: addDays(d, -30), to: '' }))); });
    gassign.push(mk({ guardId: guards[0].id, clientId: clients[1].id, clientName: clients[1].name, assignment: 'Warehouse guarding', areaName: '—', shift: 'Day', from: addDays(d, -120), to: addDays(d, -31) }));
    const attendance = guards.slice(0, 10).map((g, i) => mk({ date: d, guardId: g.id, siteId: g.siteId, timeIn: i === 9 ? '' : (i === 3 ? '06:20' : '06:00'), timeOut: '', status: i === 9 ? 'Absent' : (i === 3 ? 'Late' : 'Present') }));
    const deployment = guards.slice(0, 11).map((g, i) => mk({ guardId: g.id, siteId: g.siteId, assignType: 'Regular', shift: i % 3 === 2 ? 'Night' : 'Day', startDate: d }));
    const e = new Date(); e.setDate(e.getDate() + 2); const end = e.getFullYear() + '-' + String(e.getMonth() + 1).padStart(2, '0') + '-' + String(e.getDate()).padStart(2, '0');
    const rel = mk({ guardId: guards[11].id, siteId: guards[0].siteId, assignType: 'Reliever', shift: 'Day', reliefReason: 'Sick leave', replacesId: guards[0].id, startDate: d, endDate: end, availability: 'Deployed' });
    deployment.push(rel);
    const depHistory = [{ id: uid(), at: t, by: 'Sample', action: 'Assigned', depId: rel.id, guardId: rel.guardId, guardName: guards[11].name, siteName: sites[0].name, assignType: 'Reliever', shift: 'Day', reason: 'Sick leave', replacesName: guards[0].name, start: d, end, availability: 'Deployed', changes: '' }];
    const cdates = [[-335, 30], [-200, 165], [-400, 330], [10, 375]];
    const contracts = sites.map((st, i) => mk({ clientId: clients[i].id, number: 'CSC-2026-00' + (i + 1), siteId: st.id, startDate: addDays(d, cdates[i][0]), endDate: addDays(d, cdates[i][1]), renewalDeadline: addDays(d, cdates[i][1] - (i === 0 ? 10 : 30)), notes: '', history: [], renewals: 0 }));
    const supervisors = [mk({ name: 'Supervisor One', area: 'Town centre and suburb', status: 'Active' }), mk({ name: 'Supervisor Two', area: 'Industrial area and mall road', status: 'Active' })];
    const incidents = [
      mk({ title: 'Attempted entry at loading bay', date: d, time: '05:40', siteId: sites[1].id, guardId: guards[1].id, severity: 'High', status: 'Open', description: 'Unknown person seen at the rear gate and left when challenged.', action: 'Gate secured, supervisor informed.' }),
      mk({ title: 'Broken gate lock', date: d, time: '04:10', siteId: sites[2].id, guardId: guards[2].id, severity: 'Low', status: 'Closed', description: 'Pedestrian gate lock found broken at start of shift.', action: 'Client notified, lock replaced.' })];
    const occurrence = [
      mk({ date: d, time: '06:05', siteId: sites[0].id, guardId: guards[0].id, type: 'Handover', details: 'Night Security Officer handed over keys and radio. All in order.' }),
      mk({ date: d, time: '07:30', siteId: sites[3].id, guardId: guards[3].id, type: 'Vehicle', details: 'Delivery van KXX 000A entered through service gate and was logged.' }),
      mk({ date: d, time: '08:15', siteId: sites[0].id, guardId: guards[4].id, type: 'Routine patrol', details: 'Perimeter patrol complete. Nothing to report.' })];
    const patrols = [mk({ date: d, siteId: sites[0].id, guardId: guards[4].id, start: '08:00', end: '08:40', checks: 8, notes: 'All checkpoints clear.' })];
    const trainees = [['Kevin Maina', 'TR-001', -9], ['Beatrice Auma', 'TR-002', -6], ['Hassan Ali', 'TR-003', -4], ['Joyce Muthoni', 'TR-004', -2], ['Daniel Rono', 'TR-005', 0]].map(x => mk({ name: x[0], idno: x[1], phone: '', recruited: addDays(d, x[2]), programmeId: '', status: 'In training' }));
    const uniformStock = [['Trousers', 60], ['Boots', 50], ['Belts', 50], ['Reflective jacket', 15]].map(x => mk({ name: x[0], received: x[1] }));
    return { clients, contracts, gassign, sites, guards, attendance, deployment, supervisors, incidents, occurrence, patrols, depHistory, trainees, uniformStock };
  }

  function demoExtras() {
    const d = today(), t = new Date().toISOString(), mk = o => Object.assign({ id: uid(), created: t, by: 'Demo' }, o);
    db.company = { name: 'Demo Security Services Ltd', website: 'www.demosecurity.example' };
    /* Management staff and departments (normally registered by the Super Admin) */
    const people = [['Administration', 'Wanjiru Kamau', 'M-001'], ['Operation manager', 'Peter Njoroge', 'M-002'], ['HR Manager', 'Grace Mwende', 'M-003'], ['Accounts and Finance', 'John Barasa', 'M-004'], ['Store officer', 'Mary Atieno', 'M-005'], ['Training Manager', 'Samuel Kiprono', 'M-006'], ['Control Room', 'Lucy Wangari', 'M-007'], ['Division Supervisor', 'David Mutiso', 'M-008'], ['Field officer', 'Esther Naliaka', 'M-009']];
    db.staff = people.map((x, i) => mk({ salutation: i % 2 ? 'Mr' : 'Mrs', name: x[1], idno: x[2], mno: 'M' + (100 + i), phone: '0711 000 ' + String(100 + i), designation: x[0], email: x[1].split(' ')[0].toLowerCase() + '@demo.example', startDate: addDays(d, -300 + i * 20), deptId: '', status: 'Active' }));
    db.staff.push(mk({ salutation: 'Mr', name: 'Peter Kamau', idno: 'M-010', mno: 'M110', phone: '0711 000 110', designation: 'Accounts and Finance', email: 'peter@demo.example', startDate: addDays(d, -500), deptId: '', status: 'Resigned', resignDate: addDays(d, -40) }));
    db.departments = [['Operations', 'Peter Njoroge'], ['Human Resources', 'Grace Mwende'], ['Finance', 'John Barasa'], ['Training', 'Samuel Kiprono']].map(x => { const h = db.staff.find(y => y.name === x[1]); return mk({ name: x[0], firmId: 'demo', headId: h ? h.id : '', active: true, target: null }); });
    /* Training */
    db.trProgrammes = [['Induction', 'Induction', 16, 'Ongoing'], ['Fire safety', 'Fire safety', 8, 'Planned'], ['First aid', 'First aid', 12, 'Completed']].map(x => mk({ name: x[0], category: x[1], hours: x[2], trainer: 'Samuel Kiprono', status: x[3], notes: '' }));
    db.trSchedule = [[0, -9, 5, 'Training hall'], [1, 12, 14, 'Main yard']].map(x => mk({ programmeId: db.trProgrammes[x[0]].id, startDate: addDays(d, x[1]), endDate: addDays(d, x[2]), startTime: '08:00', endTime: '15:00', venue: x[3], trainer: 'Samuel Kiprono', status: 'Scheduled' }));
    db.trainees.forEach(r => { r.sessionId = db.trSchedule[0].id; });
    /* Names and shift lists */
    db.empDemo = [['Moses Odhiambo', 'D-001', '0712 345 601', '2011001', 'SHIF-7001', 'A112233441B', 'Senior Security Officer'], ['Lydia Wanjala', 'D-002', '0723 456 702', '2011002', 'SHIF-7002', 'A112233442C', 'Security Officer'], ['Ibrahim Hassan', 'D-003', '0734 567 803', '2011003', 'SHIF-7003', 'A112233443D', 'Security Officer supervisor'], ['Naomi Kiprop', 'D-004', '0745 678 904', '2011004', 'SHIF-7004', 'A112233444E', 'Dog handler']].map(x => ({ id: uid(), name: x[0], no: x[1], phone: x[2], nssf: x[3], shif: x[4], kra: x[5], des: x[6] }));
    db.shiftDemo = [['Collins Otieno', 'D-D21', 'Office Complex guarding', 'Day', -40], ['Susan Akinyi', 'D-D22', 'Warehouse guarding', 'Day', -33], ['Samson Kiplagat', 'D-N31', 'Office Complex guarding', 'Night', -28], ['Dorcas Achieng', 'D-N32', 'Warehouse guarding', 'Night', -17]].map(x => ({ id: uid(), name: x[0], no: x[1], assign: x[2], shift: x[3], since: addDays(d, x[4]) }));
    /* Uniform store: stock, a few Security Officers and what was issued to them */
    ensureUniformStock(); const STD = { Trousers: 30, Boots: 30, Belts: 30 };
    Object.entries(STD).forEach(([n, q]) => { const x = db.uniformStock.find(y => uKey(y.name) === uKey(n)); if (x) x.received = (Number(x.received) || 0) + q; });
    db.uniformDemoStock = STD;
    const ses = [['Induction', addDays(d, -45), addDays(d, -30)], ['Fire safety', addDays(d, -20), addDays(d, -8)]];
    const lab = i => ses[i][0] + ' (' + fmtD(ses[i][1]) + ' to ' + fmtD(ses[i][2]) + ')';
    const made = [['Kevin Maina', 'D-01', '0722 000 001', 0], ['Beatrice Auma', 'D-02', '0722 000 002', 0], ['Hassan Ali', 'D-03', '0722 000 003', 0], ['Joyce Muthoni', 'D-04', '0722 000 004', 1], ['Daniel Rono', 'D-05', '0722 000 005', 1]].map(x => { const r = { id: uid(), sourceId: 'demo', sessionId: 'demo-s' + x[3], name: x[0], idno: x[1], phone: x[2], recruited: addDays(d, -50), programme: ses[x[3]][0], sessionStart: ses[x[3]][1], sessionEnd: ses[x[3]][2], daysPresent: 12, status: 'Completed', transferredOn: addDays(ses[x[3]][2], 1), by: 'Demo', created: t, demo: true }; db.storeTrainees.push(r); return r; });
    const issue = (r, items, date) => db.uniformIssues.push({ id: uid(), pk: uKey(r.idno), name: r.name, idno: r.idno, phone: r.phone, sessionId: r.sessionId, sessionLabel: lab(r.sessionId === 'demo-s0' ? 0 : 1), date, items, by: 'Demo', created: t, demo: true });
    issue(made[0], [{ name: 'Trousers', qty: 2, ret: 0 }, { name: 'Boots', qty: 1, ret: 0 }, { name: 'Belts', qty: 1, ret: 0 }], addDays(d, -28));
    issue(made[1], [{ name: 'Trousers', qty: 2, ret: 0 }, { name: 'Boots', qty: 1, ret: 0 }], addDays(d, -28));
    issue(made[3], [{ name: 'Trousers', qty: 2, ret: 0 }, { name: 'Belts', qty: 1, ret: 0 }], addDays(d, -6));
    /* Stores Items & Equipments forms: these officers appear in the Uniform search list with their items */
    const sf = (r, items, date) => db.storeForms.push({ id: uid(), date, idno: r.idno, tel: r.phone, resd: 'Town centre', name: r.name, items, signed: true, created: t, by: 'Demo' });
    sf(made[2], [{ name: 'Trouser', old: 0, new: 2 }, { name: 'Shirts', old: 0, new: 2 }, { name: 'Cap', old: 1, new: 0 }, { name: 'Boots', old: 0, new: 1 }], addDays(d, -5));
    sf(made[4], [{ name: 'Holder', old: 0, new: 1 }, { name: 'Whistle', old: 0, new: 1 }, { name: 'Batton', old: 1, new: 0 }], addDays(d, -2));
    sf({ idno: 'D-D21', phone: '0722 111 021', name: 'Collins Otieno' }, [{ name: 'Rain coat', old: 0, new: 1 }, { name: 'Reflector jackets', old: 0, new: 1 }], addDays(d, -1));
    /* Office Staff Portal sample records (shown for the demo person 'Demo Office Staff Portal') */
    const osN = 'Demo Office Staff Portal';
    db.osAttendance = [-3, -2, -1].map((n, i) => mk({ staffId: 'demo', name: osN, date: addDays(d, n), timeIn: ['07:52', '08:05', '07:58'][i], timeOut: ['17:04', '17:10', '16:58'][i] }));
    db.osLeave = [mk({ staffId: 'demo', name: osN, type: 'Annual leave', start: addDays(d, 14), end: addDays(d, 20), days: 7, contact: '0711 000 321', reason: 'Family visit upcountry.', status: 'Pending', desig: 'Office Staff' }),
      mk({ staffId: 'demo2', name: 'Ms. Jane Wanjiku', desig: 'Receptionist', type: 'Sick leave', start: addDays(d, -1), end: addDays(d, 2), days: 4, contact: '0722 000 654', reason: 'Medical appointment and rest.', status: 'Approved', hrBy: 'Demo HR Manager', hrAt: addDays(d, -2), apprMonth: addDays(d, -2).slice(0, 7), accSeen: false }),
      mk({ staffId: 'demo3', name: 'Mr. Peter Kamau', desig: 'Records Clerk', type: 'Annual leave', start: addDays(d, 5), end: addDays(d, 11), days: 7, contact: '0733 000 987', reason: 'Annual rest.', status: 'Approved', hrBy: 'Demo HR Manager', hrAt: addDays(d, -1), apprMonth: addDays(d, -1).slice(0, 7), accSeen: false })];
    db.lvForms = (db.lvForms || []).concat([mk({ ver: 'b', src: 'os', staffId: 'demo', name: osN, desig: 'Office Staff', mobile: '0711 000 321', idno: '12345678', type: 'Annual leave', days: '7', year: addDays(d, 0).slice(0, 4), from: addDays(d, 14), to: addDays(d, 20), start: addDays(d, 14), end: addDays(d, 20), contact: '0711 000 321', reason: 'Family visit upcountry.', rName: 'Ms. Jane Wanjiku', rDesig: 'Receptionist', hName: 'Mr. Peter Kamau', status: 'Pending', by: osN })]);
    db.leaves = (db.leaves || []).concat([mk({ type: 'Sick leave', kind: 'Staff', refId: 'demo2', name: 'Ms. Jane Wanjiku', number: '', idno: '', phone: '0722 000 654', site: '', designation: 'Receptionist', start: addDays(d, -1), end: addDays(d, 2), by: 'Demo HR Manager' })]);
    /* End Reports sample records: spread over the last months and years so the graphs show a comparison */
    const erAgo = (mo, day) => { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - mo); x.setDate(day); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const erGen = (counts, fn) => counts.forEach((n, mo) => { for (let i = 0; i < n; i++) fn(erAgo(mo, 3 + i * 6), mo * 10 + i); });
    const erNm = ['Kevin Maina', 'Beatrice Auma', 'Hassan Ali', 'Joyce Muthoni', 'Daniel Rono', 'Collins Otieno'];
    db.clrRecs = (db.clrRecs || []).slice();
    erGen([2, 1, 3, 1, 2, 1, 2, 0, 1, 2, 1, 1, 2, 1, 3, 2, 1, 2], (dd, k) => db.clrRecs.push(mk({ pid: 'er-r' + k, kind: 'guard', name: erNm[k % 6], idno: 'D-R' + k, job: '-', phone: '-', cat: 'Security Officer', site: '', type: 'Resigned', resKind: 'Resigned with notice', from: dd, to: '', notes: '', file: null, at: t })));
    erGen([1, 2, 1, 0, 2, 1, 1, 1, 0, 2, 1, 0, 1, 2, 1, 1, 0, 1], (dd, k) => db.clrRecs.push(mk({ pid: 'er-d' + k, kind: 'guard', name: erNm[(k + 2) % 6], idno: 'D-D' + k, job: '-', phone: '-', cat: 'Security Officer', site: '', type: 'Deserter / Absentee', resKind: '', from: dd, to: '', notes: '', file: null, at: t })));
    db.discCases = (db.discCases || []).slice();
    erGen([3, 2, 4, 2, 1, 3, 2, 3, 1, 2, 2, 1, 3, 2, 2, 1, 2, 3], (dd, k) => db.discCases.push(mk({ caseNo: 'DC-' + (100 + k), date: dd, guardId: '', guardName: erNm[k % 6], idno: 'D-C' + k, offence: ['Absent from post', 'Sleeping on duty', 'Late reporting', 'Insubordination'][k % 4], details: 'Sample case.', status: ['Open', 'Under review', 'Closed'][k % 3], files: [] })));
    db.dsClr = (db.dsClr || []).slice();
    erGen([2, 1, 2, 3, 1, 2, 1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 1, 1], (dd, k) => db.dsClr.push(mk({ created: t, date: dd, type: 'Sick off', name: erNm[(k + 1) % 6], gid: '', note: 'Sick sheet attached.', file: null, byId: 'demo', status: 'saved' })));
    db.salaryHolds = (db.salaryHolds || []).slice();
    erGen([1, 2, 1, 1, 0, 2, 1, 1, 2, 0, 1, 1, 2, 1, 0, 1, 1, 2], (dd, k) => db.salaryHolds.push(mk({ name: erNm[(k + 3) % 6], area: 'Eastern', reqDes: 'Field officer', date: dd, des: 'Security Officer', status: 'actioned', rows: SW_REASONS.map((x, j) => ({ tick: j === k % 5, reason: '', from: '', to: '', days: '' })), checkedBy: 'Demo', checkedDes: 'Operation manager', checkedDate: dd, comments: '', hr: { name: 'Demo', des: 'HR Manager', date: dd, ok: true, reason: '' }, acc: { name: 'Demo', des: 'Accounts and Finance', date: dd } })));
    /* Business Development Manager sample records */
    db.bdmRecs = [mk({ division: 'NAIROBI', inst: 'NO', instSite: '', bd: 'YES', bdSite: 'Garden Mall', purpose: 'Installation: NO\nBusiness Development: YES - Garden Mall', outcome: 'Proposal requested. Quotation sent.', followUp: 'Call the mall manager on Friday and book a site survey.', created: addDays(d, -4) + 'T09:00:00.000Z' }),
      mk({ division: 'DIANI', inst: 'YES', instSite: 'Coast Beach Hotel', bd: 'YES', bdSite: 'Coast Beach Hotel', purpose: 'Installation: YES - Coast Beach Hotel\nBusiness Development: YES - Coast Beach Hotel', outcome: 'Interested. Waiting for their board decision.', followUp: 'Send the company profile and two references.', created: addDays(d, -2) + 'T11:30:00.000Z' }),
      mk({ division: 'CENTRAL', inst: 'NO', instSite: '', bd: 'NO', bdSite: '', purpose: 'Installation: NO\nBusiness Development: NO', outcome: 'Renewal signed for 12 months.', followUp: '', created: addDays(d, -1) + 'T14:15:00.000Z' }),
      mk({ division: 'NAIROBI', inst: 'YES', instSite: 'Westgate Apartments', instComplete: 'NO', instIncomplete: 'YES', instReason: '', instFu: 'YES', instFuDate: addDays(d, 5), bd: 'YES', bdSite: 'Westgate Apartments', bdService: 'ELECTRIC FENCE INSTALLATION', bdStatus: 'Client approved the quotation. Waiting for the deposit.', bdFu: 'YES', bdFuDate: addDays(d, 7), purpose: 'Installation: YES - Westgate Apartments\nBusiness Development: YES - Westgate Apartments', outcome: 'Installation: Complete NO, Incomplete YES\nService required: ELECTRIC FENCE INSTALLATION - Client approved the quotation. Waiting for the deposit.', followUp: 'Installation: ' + addDays(d, 5) + '\nBusiness Development: ' + addDays(d, 7), status: 'Pending HR', submittedAt: new Date().toISOString(), created: new Date().toISOString() })];
    db.osTime = [mk({ staffId: 'demo', name: osN, date: addDays(d, 2), from: '14:00', to: '16:00', hours: '2h 00m', reason: 'Bank appointment.', status: 'Pending' })];
  }

  /* sample off days: a division, its supervisor, a duty roster and two keyed off days */
  function demoOffDays(dept) {
    let area = (db.areas || []).find(a => /central/i.test(a.name));
    if (!area) { area = { id: 'demo-central', name: 'Central' }; (db.areas = db.areas || []).push(area); }
    const sup = (db.staff || []).find(x => x.designation === 'Division Supervisor');
    if (sup) { sup.areaId = area.id; if (dept === 'Division Supervisor') sup.id = 'demo'; }
    const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()], g = db.guards.slice(0, 6);
    db.dutyRows = g.slice(0, 4).map((x, i) => ({ id: uid(), area: 'CENTRAL', name: x.name, assignment: 'Office Complex', off: i < 2 ? day : 'Sunday', reliever: g[4].name, relOff: 'Monday' }));
    const by = sup ? sup.name : 'Demo supervisor', mk = (x, rel, type, status) => ({ id: uid(), date: today(), name: x.name, reliever: rel.name, type, status, gid: x.id, by, byId: sup ? sup.id : 'demo' });
    /* some of the sample attendance is recorded by this Division Supervisor, so his own list and counts have something to show */
    if (dept === 'Division Supervisor') db.attendance.forEach((a, i) => { if (i % 2 === 0 || i === 9) { a.supId = 'demo'; a.supDiv = area.name; a.by = 'Demo ' + dept; } });
    db.dsOff = [mk(g[0], g[4], 'Regular', 'Off due to sickness. He called in the morning and is at the clinic.'), mk(g[5], g[4], 'Stand by', '')];
  }

  const DEPT_LIST = ['Administration', 'Division Supervisor', 'Field officer', 'Operation manager', 'Store officer', 'Accounts and Finance', 'HR Manager', 'Control Room', 'Training Manager', 'Transport Manager', 'Union', 'Planning Officer', 'Office Staff Portal', 'Business Development Manager', 'Main Admin'];
  function startDemo(dept) {
    firmId = ''; db = {}; COLS().forEach(c => { db[c] = []; });
    Object.assign(db, demoSeed()); demoExtras(); normalize(); demoOffDays(dept);
    signIn({ email: 'demo@example.com', name: 'Demo ' + dept, salutation: '', role: dept === 'Administration' ? 'admin' : (ROLE_OF[dept] || 'staff'), dept, staffId: 'demo', firmId: 'demo' });
    const tag = document.querySelector('.topbar .tag'); if (tag) tag.textContent = 'DEMO';
  }
  window.setNet = () => { const t = document.querySelector('.topbar .tag'); if (t) t.textContent = 'DEMO'; };

  document.head.insertAdjacentHTML('beforeend', '<style>#loginForm,#pwForm{display:none!important}body{padding-top:26px}.demo-ribbon{position:fixed;top:0;left:0;right:0;z-index:500;background:#9B2F33;color:#fff;text-align:center;padding:5px 8px;font-size:12px;font-weight:700;letter-spacing:.4px}.demo-pick{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:14px}.demo-pick button{padding:12px;font-weight:700;cursor:pointer}@media print{.demo-ribbon{display:none}}</style>');
  document.body.insertAdjacentHTML('afterbegin', '<div class="demo-ribbon">PROJECT DEMO - sample data only. Nothing here is real and nothing is saved.</div>');
  const sub = document.getElementById('loginSub'); if (sub) sub.textContent = 'Project demo. Choose a department to see how the system looks for them.';
  const card = document.querySelector('.login-card');
  if (card) {
    card.insertAdjacentHTML('beforeend', '<div class="demo-pick">' + DEPT_LIST.map(x => '<button class="btn primary" type="button" data-demo="' + x + '">' + x + '</button>').join('') + '</div>');
    card.addEventListener('click', e => { const b = e.target.closest('[data-demo]'); if (b) startDemo(b.dataset.demo); });
  }
})();
