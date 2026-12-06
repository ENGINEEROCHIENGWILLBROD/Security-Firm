'use strict';
/* CREST SECURITY MANAGEMENT SYSTEM - Phase 2 (local mode)
   Data lives in this browser's localStorage. All reads/writes go through
   load(), save() and the db object, so Firebase can replace them later. */

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let _n = 0;
const uid = () => Date.now().toString(36) + (_n++).toString(36) + Math.random().toString(36).slice(2, 5);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const nowT = () => new Date().toTimeString().slice(0, 5);
const KEY = 'csms_phase2';

/* ---------- Demo accounts (replace with Firebase Auth) ---------- */
const USERS = [
  { email: 'admin@crest.demo', pass: 'admin123', name: 'Admin Demo', role: 'admin', dept: 'Administration' },
  { email: 'supervisor@crest.demo', pass: 'super123', name: 'Supervisor Demo', role: 'supervisor', dept: 'Area Supervisor' },
  { email: 'guard@crest.demo', pass: 'guard123', name: 'Security Officer Demo', role: 'guard', dept: 'Senior Security Officer (in charge)' },
  { email: 'hr@crest.demo', pass: 'hr12345', name: 'HR Demo', role: 'supervisor', dept: 'HR Manager' },
  { email: 'store@crest.demo', pass: 'store123', name: 'Store Demo', role: 'staff', dept: 'Store officer' },
  { email: 'field@crest.demo', pass: 'field123', name: 'Field Demo', role: 'supervisor', dept: 'Field officer' },
  { email: 'accounts@crest.demo', pass: 'acc12345', name: 'Accounts Demo', role: 'staff', dept: 'Accountant' },
  { email: 'finance@crest.demo', pass: 'fin12345', name: 'Finance Demo', role: 'supervisor', dept: 'Finance Manager' },
  { email: 'ops@crest.demo', pass: 'ops12345', name: 'Operations Demo', role: 'supervisor', dept: 'Operation manager' }
];
/* ---------- Departments (Management portal) ---------- */
const DEPTS = ['Senior Security Officer (in charge)', 'Area Supervisor', 'Field officer', 'Operation manager', 'General manager', 'Store officer', 'Accountant', 'HR Manager', 'Finance Manager', 'Administration Manager', 'Control Room Supervisor', 'Training Manager', 'Compliance Officer', 'ICT Manager'];
const LOGIN_DEPTS = ['Administration'].concat(DEPTS);
const ROLE_OF = { 'Senior Security Officer (in charge)': 'guard', 'Senior security guard (in charge)': 'guard', 'Area Supervisor': 'supervisor', 'Field officer': 'supervisor', 'Operation manager': 'supervisor', 'General manager': 'supervisor', 'Store officer': 'staff', 'Accountant': 'staff', 'HR Manager': 'supervisor', 'Finance Manager': 'supervisor', 'Administration Manager': 'supervisor', 'Control Room Supervisor': 'supervisor', 'Training Manager': 'supervisor', 'Compliance Officer': 'staff', 'ICT Manager': 'supervisor' };
const SALUTES = ['Mr', 'Mrs', 'Miss', 'Ms', 'Mx', 'Dr', 'Prof', 'Eng.', 'Hon.', 'Rev.', 'Pastor', 'Sheikh', 'Capt.', 'Maj.', 'Col.', 'Lt.', 'Gen.', 'Amb.', 'Adv.', 'Sir', 'Madam'];
let user = null;
const state = { page: 'overview', q: {}, edit: null };
const can = a => user.role === 'admin' || (user.role === 'supervisor' && a !== 'delete') || (user.role === 'guard' && a === 'add');
const TRK = ['trainees', 'trRegister', 'trAttendance', 'trProgrammes', 'trAssess', 'trSkills', 'trSchedule', 'trCompleted', 'trReports'], isTrain = () => user && user.dept === 'Training Manager', isStore = () => user && user.dept === 'Store officer', isHR = () => user && user.dept === 'HR Manager', isOps = () => user && user.dept === 'Operation manager';
const isField = () => user && user.dept === 'Field officer';
const allowed = k => k === 'salary' ? (isField() || isOps() || isHR() || ['Accountant', 'Finance Manager'].includes(user.dept) || user.role === 'admin') : k === 'assignments' || k === 'cases' ? (isHR() || user.role === 'admin') : k === 'deployment' && isHR() ? false : k === 'ops' ? (isOps() || user.role === 'admin') : k === 'storeTrainees' || k === 'uniform' ? (isStore() || user.role === 'admin') : k === 'employees' ? (user.role === 'admin' || user.dept === 'HR Manager') : k === 'disciplinary' ? (user.role === 'admin' || ['HR Manager', 'Area Supervisor', 'Field officer'].includes(user.dept)) : TRK.includes(k) ? (isTrain() || user.role === 'admin') : isTrain() ? k === 'overview' : user.role === 'guard' ? ['overview', 'attendance', 'occurrence', 'incidents'].includes(k) : user.role === 'staff' ? ['overview', 'reports'].includes(k) : (k !== 'settings' && k !== 'management' && k !== 'areas') || user.role === 'admin';

/* ---------- Modules ---------- */
const M = {
  guards: { title: 'All Security Officers', sub: 'Every Security Officer on record, with the current client assignment. Press Details for the full assignment history.', icon: '♙', noun: 'Security Officer', fields: [
    { k: 'name', l: 'Full name', req: 1 }, { k: 'idno', l: 'Security Officer number', req: 1 }, { k: 'phone', l: 'Phone', type: 'tel' },
    { k: 'siteId', l: 'Assigned site', tl: 'Current assignment', type: 'ref', ref: 'sites', cur: 1 },
    { k: 'status', l: 'Status', type: 'sel', opts: ['Active', 'On leave', 'Suspended', 'Terminated'], pill: 1 },
    { k: 'gtype', l: 'Security Officer type', type: 'sel', opts: ['Regular', 'Reliever'], nl: 1, hr: 1 },
    { k: 'designation', l: 'Designation', nl: 1, hr: 1 },
    { k: 'nssf', l: 'NSSF no', nl: 1, hr: 1 }, { k: 'shif', l: 'SHIF no', nl: 1, hr: 1 }, { k: 'kra', l: 'KRA PIN', nl: 1, hr: 1 },
    { k: 'enlisted', l: 'Date of enlistment', type: 'date', nl: 1, hr: 1 },
    { k: 'cStart', l: 'Contract start date', type: 'date', nl: 1, hr: 1 }, { k: 'cEnd', l: 'Contract end date', type: 'date', minFrom: 'cStart', nl: 1, hr: 1 },
    { k: 'conduct', l: 'Good conduct status', type: 'sel', opts: ['Active', 'Inactive'], blank: 1, nl: 1, hr: 1 }] },
  clients: { title: 'Clients', sub: 'Contracts, signed agreements, renewals and client assignments.', icon: '▤', noun: 'Client', fields: [
    { k: 'name', l: 'Client name', req: 1 }, { k: 'assignment', l: 'Assignment' }, { k: 'areaId', l: 'Area', type: 'ref', ref: 'areas' }, { k: 'phone', l: 'Phone', type: 'tel' },
    { k: 'email', l: 'Email', type: 'email' }, { k: 'address', l: 'Address', nl: 1 }] },
  sites: { title: 'Site Management', sub: 'Client premises and security posts.', icon: '⌖', noun: 'Site', fields: [
    { k: 'name', l: 'Site name', req: 1 }, { k: 'clientId', l: 'Client', type: 'ref', ref: 'clients' }, { k: 'location', l: 'Location' },
    { k: 'need', l: 'Security Officers required', type: 'number' }, { k: 'status', l: 'Status', type: 'sel', opts: ['Active', 'Inactive'], pill: 1 }] },
  deployment: { title: 'Security Officer Deployment', sub: 'Permanent posts and reliever cover, with a history of every change.', icon: '⇄', noun: 'Deployment', addLabel: 'Deploy new Security Officer', newGuard: [
    { k: 'g_name', l: 'Full name', req: 1 }, { k: 'g_idno', l: 'Security Officer number (ID)', req: 1 }, { k: 'g_phone', l: 'Phone', type: 'tel' },
    { k: 'g_status', l: 'Status', type: 'sel', opts: ['Active', 'On leave', 'Suspended', 'Terminated'] }], fields: [
    { k: 'guardId', l: 'Security Officer', type: 'ref', ref: 'guards', req: 1, newOpt: 1 },
    { k: 'assignType', l: 'Assignment type', type: 'sel', opts: ['Permanent', 'Reliever'], def: 'Permanent', pill: 1 },
    { k: 'siteId', l: 'Site', type: 'ref', ref: 'sites', req: 1 }, { k: 'shift', l: 'Shift', type: 'sel', opts: ['Day', 'Night'] },
    { k: 'reliefReason', l: 'Relief reason', type: 'sel', opts: ['Off day', 'Annual leave', 'Sick leave', 'Emergency', 'Replacement'], blank: 1, rel: 1, req: 1 },
    { k: 'replacesId', l: 'Replacement for', type: 'ref', ref: 'guards', perm: 1, rel: 1, req: 1 },
    { k: 'startDate', l: 'Start date', type: 'date', def: '@today', req: 1 }, { k: 'endDate', l: 'End date (relief)', type: 'date', rel: 1, req: 1 },
    { k: 'availability', l: 'Reliever availability', type: 'sel', opts: ['Available', 'Deployed', 'Unavailable'], def: 'Deployed', rel: 1, pill: 1 },
    { k: 'notes', l: 'Notes', type: 'area', nl: 1 }] },
  attendance: { title: 'Attendance', sub: 'Daily clock-in and clock-out records.', icon: '◷', noun: 'Record', fields: [
    { k: 'date', l: 'Date', type: 'date', def: '@today', req: 1 }, { k: 'guardId', l: 'Security Officer', type: 'ref', ref: 'guards', req: 1 },
    { k: 'siteId', l: 'Site', type: 'ref', ref: 'sites', req: 1 }, { k: 'timeIn', l: 'Time in', type: 'time', def: '@now' }, { k: 'timeOut', l: 'Time out', type: 'time' },
    { k: 'status', l: 'Status', type: 'sel', opts: ['Present', 'Late', 'Absent', 'Off duty'], pill: 1 }] },
  occurrence: { title: 'Occurrence Book', sub: 'Daily site log and shift handovers.', icon: '▣', noun: 'Entry', fields: [
    { k: 'date', l: 'Date', type: 'date', def: '@today', req: 1 }, { k: 'time', l: 'Time', type: 'time', def: '@now' },
    { k: 'siteId', l: 'Site', type: 'ref', ref: 'sites', req: 1 }, { k: 'guardId', l: 'Recorded by', type: 'ref', ref: 'guards' },
    { k: 'type', l: 'Entry type', type: 'sel', opts: ['Routine patrol', 'Visitor', 'Vehicle', 'Handover', 'Maintenance issue', 'Other'] },
    { k: 'details', l: 'Details', type: 'area', req: 1 }] },
  incidents: { title: 'Incident Reports', sub: 'Record, review and close out incidents.', icon: '⚠', noun: 'Incident', fields: [
    { k: 'title', l: 'Incident', req: 1 }, { k: 'date', l: 'Date', type: 'date', def: '@today', req: 1 }, { k: 'time', l: 'Time', type: 'time', def: '@now' },
    { k: 'siteId', l: 'Site', type: 'ref', ref: 'sites', req: 1 }, { k: 'guardId', l: 'Reported by', type: 'ref', ref: 'guards' },
    { k: 'severity', l: 'Severity', type: 'sel', opts: ['Low', 'Medium', 'High', 'Critical'], pill: 1 },
    { k: 'status', l: 'Status', type: 'sel', opts: ['Open', 'Under review', 'Closed'], pill: 1 },
    { k: 'description', l: 'What happened', type: 'area', nl: 1, req: 1 }, { k: 'action', l: 'Action taken', type: 'area', nl: 1 }] },
  patrols: { title: 'Patrol Management', sub: 'Patrol rounds and checkpoint coverage.', icon: '◎', noun: 'Patrol', fields: [
    { k: 'date', l: 'Date', type: 'date', def: '@today', req: 1 }, { k: 'siteId', l: 'Site', type: 'ref', ref: 'sites', req: 1 },
    { k: 'guardId', l: 'Security Officer', type: 'ref', ref: 'guards' }, { k: 'start', l: 'Start', type: 'time' }, { k: 'end', l: 'End', type: 'time' },
    { k: 'checks', l: 'Checkpoints checked', type: 'number' }, { k: 'notes', l: 'Notes', type: 'area', nl: 1 }] },
  supervisors: { title: 'Supervisors', sub: 'Other supervisor records (no login account).', icon: '♟', noun: 'Supervisor', fields: [
    { k: 'name', l: 'Full name', req: 1 }, { k: 'phone', l: 'Phone', type: 'tel' }, { k: 'area', l: 'Area covered' },
    { k: 'status', l: 'Status', type: 'sel', opts: ['Active', 'On leave'], pill: 1 }] }
};
Object.assign(M, {
  trAttendance: { title: 'Training Attendance', sub: 'Who attended each training session.', icon: '◷', noun: 'Attendance', addLabel: 'Record attendance', fields: [
    { k: 'date', l: 'Date', type: 'date', def: '@today', req: 1 }, { k: 'programmeId', l: 'Programme', type: 'ref', ref: 'trProgrammes', req: 1 },
    { k: 'guardId', l: 'Security Officer', type: 'ref', ref: 'guards', req: 1 }, { k: 'status', l: 'Status', type: 'sel', opts: ['Present', 'Late', 'Absent'], pill: 1 },
    { k: 'remarks', l: 'Remarks', nl: 1 }] },
  trProgrammes: { title: 'Training Programmes', sub: 'Courses offered to Security Officers and their progress.', icon: '▤', noun: 'Programme', fields: [
    { k: 'name', l: 'Programme name', req: 1 }, { k: 'category', l: 'Category', type: 'sel', opts: ['Induction', 'First aid', 'Fire safety', 'Patrol and surveillance', 'Customer care', 'Report writing', 'Other'] },
    { k: 'hours', l: 'Duration (hours)', type: 'number' }, { k: 'trainer', l: 'Trainer' },
    { k: 'status', l: 'Status', type: 'sel', opts: ['Planned', 'Ongoing', 'Completed'], pill: 1 }, { k: 'notes', l: 'Notes', type: 'area', nl: 1 }] },
  trAssess: { title: 'Training Assessment & Exams', sub: 'Assessment and exam results for each Security Officer.', icon: '✎', noun: 'Result', addLabel: 'Record result', fields: [
    { k: 'date', l: 'Date', type: 'date', def: '@today', req: 1 }, { k: 'programmeId', l: 'Programme', type: 'ref', ref: 'trProgrammes', req: 1 },
    { k: 'guardId', l: 'Security Officer', type: 'ref', ref: 'guards', req: 1 }, { k: 'type', l: 'Type', type: 'sel', opts: ['Assessment', 'Exam'] },
    { k: 'score', l: 'Score (%)', type: 'number' }, { k: 'passMark', l: 'Pass mark (%)', type: 'number', def: '50' },
    { k: 'result', l: 'Result', type: 'sel', opts: ['Pass', 'Fail', 'Pending'], pill: 1 }, { k: 'remarks', l: 'Remarks', nl: 1 }] },
  trSkills: { title: 'Security Officer Skills & Competency', sub: 'Skills each Security Officer has and how competent he is.', icon: '★', noun: 'Skill', fields: [
    { k: 'guardId', l: 'Security Officer', type: 'ref', ref: 'guards', req: 1 }, { k: 'skill', l: 'Skill', req: 1 },
    { k: 'level', l: 'Competency level', type: 'sel', opts: ['Beginner', 'Competent', 'Advanced', 'Expert'], pill: 1 },
    { k: 'certified', l: 'Certified', type: 'sel', opts: ['No', 'Yes'] }, { k: 'date', l: 'Date assessed', type: 'date', def: '@today' }, { k: 'notes', l: 'Notes', type: 'area', nl: 1 }] },
  trSchedule: { title: 'Training Schedule', sub: 'Training sessions. Status changes by itself: Scheduled, then Ongoing from the start date, then Ended after the end date.', icon: '▦', noun: 'Session', addLabel: 'Add session', fields: [
    { k: 'programmeId', l: 'Programme', type: 'ref', ref: 'trProgrammes', req: 1 },
    { k: 'startDate', l: 'Start date', type: 'date', def: '@today', req: 1 }, { k: 'endDate', l: 'End date', type: 'date', req: 1, minFrom: 'startDate' },
    { k: 'startTime', l: 'Start time', type: 'time' }, { k: 'endTime', l: 'End time', type: 'time' }, { k: 'venue', l: 'Venue' }, { k: 'trainer', l: 'Trainer' },
    { k: 'status', l: 'Status', type: 'sel', opts: ['Scheduled', 'Cancelled'], pill: 1, hint: 'Leave on Scheduled. It becomes Ongoing on the start date and Ended after the end date automatically. Choose Cancelled only to stop a session.' }, { k: 'notes', l: 'Notes', type: 'area', nl: 1 }] },
  trainees: { title: 'Trainees', sub: 'Recruits who are in training with the Training Manager.', icon: '☺', noun: 'Trainee', addLabel: 'Add trainee', fields: [
    { k: 'name', l: 'Full name', req: 1 }, { k: 'idno', l: 'ID No', req: 1 }, { k: 'phone', l: 'Phone', type: 'tel' },
    { k: 'recruited', l: 'Date recruited', type: 'date', def: '@today', req: 1 },
    { k: 'sessionId', l: 'Training session', type: 'session', hint: 'Pick the session created under Training Schedule. The start and end dates below fill in automatically.' },
    { k: 'startDate', l: 'Start date', type: 'date', eff: 1 }, { k: 'endDate', l: 'End date', type: 'date', eff: 1, minFrom: 'startDate' },
    { k: 'status', l: 'Status', type: 'sel', opts: ['In training', 'Completed', 'Withdrawn'], pill: 1 }] }
});
const P = Object.assign({ overview: { title: 'Dashboard', sub: 'Operations at a glance.', icon: '⌂' } }, M, {
  management: { title: 'Management', sub: 'Department portal.', icon: '▦' },
  trReports: { title: 'Training Reports', sub: 'Training summary and results.', icon: '▥' },
  trCompleted: { title: 'Completed Training Programmes', sub: 'Open a finished session, select the trainees who completed it or were present, and transfer a copy of them to the Store Officer.', icon: '✔' },
  employees: { title: 'Employee Search', sub: 'Name, employee number, mobile, NSSF, SHIF, KRA PIN and designation.', icon: '⌕' },
  disciplinary: { title: 'Disciplinary', sub: 'Cases, scanned statements and reports, and PDF.', icon: '⚖' },
  uniform: { title: 'Uniform', sub: 'Issue uniform, record returns on clearance and track stock.', icon: '▦' },
  storeTrainees: { title: 'Transferred Trainees', sub: 'Trainees sent to the Store Officer by the Training Manager after completing a training session.', icon: '⇄' },
  trRegister: { title: 'Trainee Attendance', sub: 'Mark the register for every trainee recruited since the Training Manager started.', icon: '◷' },
  leave: { title: 'Leave', sub: 'Leave records.', icon: '☰' },
  assignments: { title: 'Assignments', sub: 'Every client assignment with the Security Officers and shifts on it.', icon: '☷' },
  cases: { title: 'Cases', sub: 'Active cases by forum, as plaintiff or defendant.', icon: '⚖' },
  ops: { title: 'Operations', sub: 'Site visits, security risks, client feedback, action items and field feedback.', icon: '◈' },
  areas: { title: 'Area', sub: 'Areas supervisors can cover.', icon: '⌖' },
  salary: { title: 'Salary Withhold', sub: 'Salary withhold and salary cash payment requests.', icon: '▣' },
  shifts: { title: 'Shift', sub: 'Day and night shift Security Officers. Search a Security Officer or use Change shift.', icon: '◐' },
  reports: { title: 'Reports & Analytics', sub: 'Summaries you can print or export.', icon: '▥' },
  settings: { title: 'Settings', sub: 'Backup, restore and system options.', icon: '⚙' } });
const ORDER = ['overview', 'storeTrainees', 'uniform', 'areas', 'guards', 'employees', 'shifts', 'salary', 'clients', 'sites', 'deployment', 'assignments', 'attendance', 'occurrence', 'incidents', 'disciplinary', 'patrols', 'supervisors', 'management', 'reports', 'settings'];

/* ---------- Storage ---------- */
let db;
const COLS = () => Object.keys(M).concat('depHistory', 'staff', 'areas', 'leaves', 'departments', 'contracts', 'gassign', 'trRegister', 'storeTrainees', 'uniformStock', 'uniformIssues', 'asgLog', 'discCases', 'empDemo', 'shiftDemo', 'opsRec', 'cases', 'thirdParty', 'caseFiles', 'caseDemoOff');
/* Training sessions: status follows the dates; trainees take their dates from the session */
const sessStatus = x => { if (x.status === 'Cancelled') return 'Cancelled'; const a = x.startDate || x.date || '', b = x.endDate || a, t = today(); if (!a) return x.status || 'Scheduled'; return t < a ? 'Scheduled' : t > b ? 'Ended' : 'Ongoing'; };
function syncSessions() {
  let ch = false;
  (db.trSchedule || []).forEach(x => { if (!x.startDate && x.date) { x.startDate = x.date; ch = true; } if (!x.endDate && x.startDate) { x.endDate = x.startDate; ch = true; } const n = sessStatus(x); if (n !== x.status) { x.status = n; ch = true; } });
  return ch;
}
function ensureRecurring() {
  if (db.trProgrammes.some(p => String(p.name).trim().toLowerCase() === 'recurring training')) return false;
  db.trProgrammes.unshift({ id: uid(), name: 'Recurring Training', category: 'Other', hours: '', trainer: '', status: 'Ongoing', notes: 'Training that repeats. Pick it when you add a session.', created: new Date().toISOString(), by: 'System' }); return true;
}
const trDates = t => { const x = db.trSchedule.find(y => y.id === t.sessionId); return { startDate: x ? x.startDate : (t.startDate || ''), endDate: x ? x.endDate : (t.endDate || '') }; };
const sessLabel = x => nameOf('trProgrammes', x.programmeId) + ' · ' + (x.startDate || '') + ' to ' + (x.endDate || '') + ' · ' + x.status;
function inPeriod(t) {
  const f = state.trFrom, e = state.trTo; if (!f && !e) return true;
  const d = trDates(t); if (!d.startDate && !d.endDate) return false;
  const a = d.startDate || d.endDate, b = d.endDate || d.startDate; return (!e || a <= e) && (!f || b >= f);
}
function normalize() { COLS().forEach(k => { if (!Array.isArray(db[k])) db[k] = []; }); ensureRecurring(); ensureUniformStock(); syncSessions();
  db.clients.forEach(c => { if (Array.isArray(c.guardIds)) return; const ss = db.sites.filter(x => x.clientId === c.id); c.names = c.names || [c.name]; c.assignment = c.assignment || (ss[0] ? ss[0].name : ''); c.areaId = c.areaId || '';
    c.guardIds = db.guards.filter(g => g.status !== 'Terminated' && ss.some(x => x.id === g.siteId)).map(g => g.id);
    c.guardIds.forEach(gid => { if (!db.gassign.some(r => r.guardId === gid && !r.to)) db.gassign.push({ id: uid(), guardId: gid, clientId: c.id, clientName: c.name, assignment: c.assignment, areaName: '—', from: String((db.guards.find(g => g.id === gid) || {}).created || '').slice(0, 10) || today(), to: '', by: 'System' }); }); }); db.deployment.forEach(d => { if (!d.assignType) d.assignType = 'Permanent'; });
  db.clients.forEach(c => { if (Array.isArray(c.dayGuardIds)) return; const sh = gid => { const d = db.deployment.find(x => x.guardId === gid && x.assignType !== 'Reliever'); return d && d.shift === 'Night' ? 'Night' : 'Day'; };
    c.dayGuardIds = (c.guardIds || []).filter(x => sh(x) === 'Day'); c.nightGuardIds = (c.guardIds || []).filter(x => sh(x) === 'Night'); });
  db.gassign.forEach(r => { if (!r.shift) { const c = db.clients.find(x => x.id === r.clientId); r.shift = c && (c.nightGuardIds || []).includes(r.guardId) ? 'Night' : 'Day'; } }); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { toast('Could not save: browser storage is blocked or full'); return false; } }
function load() {
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
  if (!db || typeof db !== 'object') { db = seed(); save(); }
  normalize(); save();
}
function seed() {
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
  const deployment = guards.slice(0, 11).map((g, i) => mk({ guardId: g.id, siteId: g.siteId, assignType: 'Permanent', shift: i % 3 === 2 ? 'Night' : 'Day', startDate: d }));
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

/* ---------- Helpers ---------- */
const nameOf = (col, id) => { const r = (db[col] || []).find(x => x.id === id); return r ? r.name : '—'; };
const tone = v => ({ Active: 'success', Present: 'success', Closed: 'success', Low: 'info', Medium: 'warning', High: 'danger', Critical: 'danger', Open: 'danger', 'Under review': 'warning', Late: 'warning', 'On leave': 'warning', Absent: 'danger', Suspended: 'danger', 'In training': 'info', Completed: 'success', Withdrawn: 'danger', Terminated: 'danger', Permanent: 'info', Reliever: 'warning', Available: 'success', Unavailable: 'danger', Assigned: 'success', Removed: 'danger', Expired: 'danger', Upcoming: 'info', Scheduled: 'info', Ongoing: 'success', Ended: 'danger', Cancelled: 'danger', 'Renewal due': 'warning', 'Renewal overdue': 'danger' }[v] || 'info');
const pill = v => v ? `<span class="pill ${tone(v)}">${esc(v)}</span>` : '';
function cell(f, v, plain, r) {
  if (f.cur && r) { const t = curText(r.id) || (v ? nameOf('sites', v) : '—'); return plain ? t : esc(t); }
  if (f.type === 'session' && r) { const ss = db.trSchedule.find(x => x.id === v), t = ss ? nameOf('trProgrammes', ss.programmeId) : (r.programmeId ? nameOf('trProgrammes', r.programmeId) : '—'); return plain ? t : esc(t); }
  if (f.eff && r) { const t = trDates(r)[f.k] || ''; return plain ? t : esc(t || '—'); }
  if (f.type === 'ref') return plain ? nameOf(f.ref, v) : esc(nameOf(f.ref, v));
  if (plain) return v == null ? '' : v;
  return f.pill ? pill(v) : esc(v);
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function csv(k) {
  const f = M[k].fields, rows = [f.map(x => x.tl || x.l)].concat(db[k].map(r => f.map(x => cell(x, r[x.k], 1, r))));
  download(`crest-${k}-${today()}.csv`, rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n'), 'text/csv');
}
const head = (k, extra) => `<div class="page-head"><div><h1>${P[k].title}</h1><p class="muted">${P[k].sub}</p></div><div class="head-actions">${extra || ''}</div></div>`;

/* ---------- Deployment: relievers and history ---------- */
const permDep = id => db.deployment.find(d => d.guardId === id && d.assignType !== 'Reliever');
function logDep(action, rec, old) {
  const ch = [], val = (f, v) => v ? String(cell(f, v, 1)) : '';
  if (old) M.deployment.fields.forEach(f => { const a = val(f, old[f.k]), b = val(f, rec[f.k]); if (a !== b) ch.push(f.l + ': ' + (a || 'none') + ' → ' + (b || 'none')); });
  db.depHistory.push({ id: uid(), at: new Date().toISOString(), by: user ? user.name : 'System', action, depId: rec.id, guardId: rec.guardId, guardName: nameOf('guards', rec.guardId), siteName: nameOf('sites', rec.siteId),
    assignType: rec.assignType || 'Permanent', shift: rec.shift || '', reason: rec.reliefReason || '', replacesName: rec.replacesId ? nameOf('guards', rec.replacesId) : '', start: rec.startDate || '', end: rec.endDate || '', availability: rec.availability || '', changes: old ? (ch.join('; ') || 'No changes') : '' });
  if (db.depHistory.length > 1000) db.depHistory.splice(0, db.depHistory.length - 1000);
}
function histRow(h) {
  const rel = h.assignType === 'Reliever', inner = [h.reason, h.replacesName && 'covering ' + h.replacesName].filter(Boolean).join(', ');
  const what = (rel ? 'Reliever' : 'Permanent') + ' at ' + h.siteName + (h.shift ? ', ' + h.shift + ' shift' : '') + (rel && inner ? ' (' + inner + ')' : '');
  const dates = rel ? (h.start || '?') + ' to ' + (h.end || '?') : (h.start ? 'from ' + h.start : '');
  return `<div class="row"><div class="grow"><strong>${esc(h.guardName)}</strong><p>${esc(what)}${dates ? ', ' + esc(dates) : ''}</p>${h.changes ? `<p>${esc(h.changes)}</p>` : ''}<p>${esc(h.by)}, ${esc(new Date(h.at).toLocaleString())}</p></div>${pill(h.action)}</div>`;
}
const histList = (arr, n) => arr.length ? arr.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, n).map(histRow).join('') : '<p class="empty">No deployment changes recorded yet.</p>';
function depPanels() {
  const last = {}; db.deployment.filter(d => d.assignType === 'Reliever').sort((a, b) => String(a.startDate).localeCompare(String(b.startDate))).forEach(d => { last[d.guardId] = d; });
  return `<div class="grid2" style="margin-top:14px"><section class="panel"><div class="panel-head"><h2>Deployment history</h2></div>${histList(db.depHistory, 15)}</section>` +
    `<section class="panel"><div class="panel-head"><h2>Reliever availability</h2></div>${tally(Object.values(last), d => d.availability)}<p class="muted" style="margin-top:10px">Based on each reliever's latest assignment.</p></section></div>`;
}
function showHist(id) {
  const r = db.deployment.find(x => x.id === id); if (!r) return;
  state.edit = null;
  $('#modalForm').innerHTML = `<h2>Deployment history: ${esc(nameOf('guards', r.guardId))}</h2><div class="hist">${histList(db.depHistory.filter(h => h.guardId === r.guardId), 50)}</div><div class="form-acts"><button type="button" class="btn" data-act="close">Close</button></div>`;
  $('#modal').hidden = false;
}
function syncDep() {
  const g = $('#modalForm [name=guardId]');
  document.querySelectorAll('#modalForm [data-ng]').forEach(l => { const off = !g || g.value !== '__new'; l.hidden = off; l.querySelectorAll('input,select,textarea').forEach(i => { i.disabled = off; }); });
  const t = $('#modalForm [name=assignType]'); if (!t) return;
  document.querySelectorAll('#modalForm [data-rel]').forEach(l => { l.hidden = t.value !== 'Reliever'; l.querySelectorAll('input,select,textarea').forEach(i => { i.disabled = t.value !== 'Reliever'; }); });
}
function prepDep(o, id) {
  if (o.assignType !== 'Reliever') { Object.assign(o, { assignType: 'Permanent', reliefReason: '', replacesId: '', endDate: '', availability: '' }); return true; }
  const bad = m => { toast(m); return false; };
  if (!o.startDate || !o.endDate) return bad('Enter both the relief start date and end date');
  if (o.endDate < o.startDate) return bad('The end date must be on or after the start date');
  if (o.replacesId === o.guardId) return bad('A reliever cannot replace themselves');
  const clash = db.deployment.find(d => d.id !== id && d.assignType === 'Reliever' && d.guardId === o.guardId && d.startDate <= o.endDate && o.startDate <= (d.endDate || '9999-12-31'));
  if (clash) return bad(nameOf('guards', o.guardId) + ' already has relief cover for those dates at ' + nameOf('sites', clash.siteId));
  return true;
}
document.addEventListener('change', e => {
  if (!state.edit || state.edit.k !== 'deployment') return;
  if (e.target.name === 'assignType' || e.target.name === 'guardId') syncDep();
  else if (e.target.name === 'replacesId') { const d = permDep(e.target.value), f = $('#modalForm').elements; if (d) { f.siteId.value = d.siteId; if (d.shift) f.shift.value = d.shift; } }
});

/* ---------- Pages ---------- */
function dash(extra) {
  const d = today(), att = db.attendance.filter(a => a.date === d), onDuty = a => a.status === 'Present' || a.status === 'Late';
  const sites = db.sites.filter(s => s.status === 'Active'), open = db.incidents.filter(i => i.status !== 'Closed').length;
  const cnt = f => new Set(att.filter(f).map(a => a.guardId)).size;
  const duty = cnt(onDuty), absent = cnt(a => a.status === 'Absent'), leave = leaveCount();
  const box = (l, n) => `<div class="dsh-card"><span class="dsh-lbl">${l}</span><div class="dsh-num">${n}</div></div>`;
  const rows = sites.map(s => {
    const need = Number(s.need) || 0, on = att.filter(a => a.siteId === s.id && onDuty(a)).length, ab = att.filter(a => a.siteId === s.id && a.status === 'Absent').length;
    return `<tr><td>${esc(s.name)}</td><td>${need}</td><td>${db.guards.filter(g => g.siteId === s.id && g.status === 'Active').length}</td><td>${on}</td><td>${ab}</td><td>${Math.max(0, need - on)}</td></tr>`;
  }).join('') || '<tr><td colspan="6">No active sites yet</td></tr>';
  const days = s => s ? Math.max(0, Math.floor((Date.now() - new Date(s + 'T00:00:00')) / 864e5)) : '';
  const dep = db.deployment.slice().sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || ''))).slice(0, 8).map(r =>
    `<tr><td>${esc(nameOf('guards', r.guardId))}</td><td>${esc(nameOf('sites', r.siteId))}</td><td>${esc(r.assignType || '')}</td><td>${esc(r.startDate || '')}</td><td>${esc(r.endDate || 'None')}</td><td>${days(r.startDate)}</td></tr>`).join('') || '<tr><td colspan="6">No deployments yet</td></tr>';
  const btn = (t, a) => `<button class="dsh-btn" ${a}>${t}</button>`;
  let btns = [['attendance', 'RECORD ATTENDANCE'], ['occurrence', 'OCCURRENCE ENTRY'], ['incidents', 'REPORT INCIDENT']]
    .filter(q => allowed(q[0]) && can('add')).map(q => btn(q[1], `data-act="add" data-k="${q[0]}"`)).join('')
    + (allowed('guards') ? btn('VIEW SECURITY OFFICERS', 'data-page="guards"') : '') + (!isField() && allowed('shifts') ? btn('SHIFT', 'data-page="shifts"') : '') + (allowed('salary') ? swBtn() : '') + (allowed('uniform') ? btn('UNIFORM', 'data-page="uniform"') : '') + (allowed('disciplinary') ? btn('DISCIPLINARY', 'data-page="disciplinary"') : '') + (allowed('management') ? btn('MANAGEMENT', 'data-page="management"') : '') + (allowed('reports') ? btn('REPORTS', 'data-page="reports"') : '') + hrJumpBtns + (allowed('storeTrainees') ? btn('TRANSFERRED TRAINEES (' + db.storeTrainees.length + ')', 'data-page="storeTrainees"') : '')
    + (user.role === 'admin' ? btn('BACKUP', 'data-act="backup"') : '');
  if (isOps()) btns = OPS_KEYS.map(k => btn(OPS[k].btn, `data-opsv="${k}"`)).join('') + swBtn();
  const ico = p => `<svg viewBox="0 0 48 48" width="62" height="62" fill="#e4e8e4" stroke="#5a5f5a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${p}</svg>`;
  const strip = [
    '<path d="M24 4 L40 10 V25 C40 34 33 40 24 44 C15 40 8 34 8 25 V10 Z"/><circle cx="24" cy="21" r="4"/><path d="M24 25 V32"/>',
    '<rect x="4" y="12" width="26" height="14" rx="3"/><circle cx="14" cy="19" r="4"/><path d="M30 16 L42 10 V28 L30 22M12 26 V38 H26"/>',
    '<rect x="10" y="22" width="28" height="20" rx="3"/><path d="M15 22 V15 a9 9 0 0 1 18 0 V22"/><circle cx="24" cy="31" r="3"/>',
    '<path d="M6 42 V19 L24 6 L42 19 V42 Z"/><rect x="16" y="24" width="16" height="10"/><path d="M3 42 H45"/>',
    '<rect x="12" y="14" width="22" height="28" rx="3"/><path d="M30 14 V4"/><circle cx="23" cy="26" r="5"/><path d="M17 36 H29"/>'].map(ico).join('');
  return `<div class="dsh"><div class="dsh-top"><img class="dsh-logo" src="${esc(coLogo())}" alt="${esc(co().name)}"><div class="dsh-mid"><div class="dsh-title">${db.company && db.company.name ? esc(db.company.name.toUpperCase()) : 'CREST SECURITY DASHBOARD'}</div>${coAddr()}<div class="dsh-user">Logged in: ${esc(fullName(user).toUpperCase())} (${esc((user.dept || user.role).toUpperCase())})</div></div><div class="dsh-strip">${strip}</div><button class="dsh-btn dsh-out" data-act="signout">LOG OUT</button></div>` +
    `<div class="dsh-cards four">${box('ON DUTY TODAY', duty)}${box('ABSENT TODAY', absent)}${allowed('assignments') ? `<button type="button" class="dsh-card dsh-card-btn" data-page="assignments" aria-label="Open assignments"><span class="dsh-lbl">TOTAL ASSIGNMENTS</span><div class="dsh-num">${db.clients.length}</div><span class="dsh-open">OPEN ›</span></button>` : box('TOTAL ASSIGNMENTS', db.clients.length)}${box('ACTIVE SITES', sites.length)}</div>` +
    `<div class="dsh-btns">${btns}</div>` +
    (allowed('guards') ? `<div class="dsh-sec">SEARCH SECURITY OFFICER</div><div class="dsh-search"><label for="dq">SECURITY OFFICER NAME / NUMBER / PHONE:</label><input id="dq" type="search" autocomplete="off">${btn('SEARCH', 'data-act="dsearch"')}${btn('CLEAR', 'data-act="dclear"')}</div>` : '') +
    `<div class="dsh-sec">SECURITY OFFICERS BY SITE</div><div class="dsh-tbl"><table><thead><tr><th>SITE</th><th>REQUIRED</th><th>ASSIGNED</th><th>ON DUTY</th><th>ABSENT</th><th>SHORT</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<div class="dsh-sec">RECENT DEPLOYMENTS</div><div class="dsh-tbl"><table><thead><tr><th>SECURITY OFFICER</th><th>SITE</th><th>TYPE</th><th>START</th><th>END</th><th>DAYS ON SITE</th></tr></thead><tbody>${dep}</tbody></table></div>${extra || ''}</div>`;
}
const periodBar = () => `<form id="trPeriod" class="period" autocomplete="off" onsubmit="return false"><div class="period-t">SEARCH BY TRAINING SESSION PERIOD</div><div class="period-r">${calField('From date', 'trFrom', state.trFrom, { maxFrom: 'trTo' })}${calField('To date', 'trTo', state.trTo, { minFrom: 'trFrom' })}<div class="period-b"><button type="button" class="btn primary" data-act="trPeriod">Search</button><button type="button" class="btn" data-act="trPeriodClear">Clear</button></div></div><p class="muted" id="periodNote"></p></form>`;
function list(k) {
  const m = M[k];
  return head(k, (can('edit') ? `<button class="btn" data-act="csv" data-k="${k}">Export CSV</button>` : '') + (can('add') ? `<button class="btn primary" data-act="add" data-k="${k}">+ ${m.addLabel || 'Add ' + m.noun.toLowerCase()}</button>` : '')) +
    `<div class="panel">${k === 'trainees' ? periodBar() : ''}<div class="toolbar"><input class="search" id="q" type="search" placeholder="Search ${m.title.toLowerCase()}" aria-label="Search" value="${esc(state.q[k] || '')}"><span class="muted" id="count"></span></div>${k === 'guards' ? '<h3 class="sub-h">Regular Security Officers (permanent) <span class="muted" id="countR"></span></h3>' : ''}` +
    `<div class="table-wrap"><table><thead><tr>${m.fields.filter(f => !f.nl).map(f => `<th>${f.tl || f.l}</th>`).join('')}<th></th></tr></thead><tbody id="rows"></tbody></table></div>` +
    (k === 'guards' ? `<h3 class="sub-h">Relievers <span class="muted" id="countV"></span></h3><div class="table-wrap"><table><thead><tr>${m.fields.filter(f => !f.nl).map(f => `<th>${f.tl || f.l}</th>`).join('')}<th></th></tr></thead><tbody id="rowsV"></tbody></table></div>` : '') + `</div>`;
}
function drawRows(k) {
  const m = M[k], q = (state.q[k] || '').toLowerCase(), cols = m.fields.filter(f => !f.nl), key = r => String(r.date || r.recruited || r.startDate || r.created || '');
  const rows = db[k].filter(r => !q || m.fields.some(f => String(cell(f, r[f.k], 1, r)).toLowerCase().includes(q)) || (k === 'guards' && gHistText(r.id).includes(q))).filter(r => k !== 'trainees' || inPeriod(r)).sort((a, b) => key(b).localeCompare(key(a)));
  $('#count').textContent = rows.length + ' of ' + db[k].length;
  if (k === 'trainees' && $('#periodNote')) { const f = state.trFrom, e = state.trTo, ss = db.trSchedule.filter(x => (!e || x.startDate <= e) && (!f || x.endDate >= f));
    $('#periodNote').textContent = f || e ? `Sessions from ${f || 'the beginning'} to ${e || 'today onwards'}: ${ss.length ? ss.map(x => nameOf('trProgrammes', x.programmeId) + ' (' + x.startDate + ' to ' + x.endDate + ')').join('; ') : 'none'}. Only trainees on those sessions are listed.` : 'Pick a From date and a To date to list only the trainees who were on a session in that period. All trainees are shown until you search.'; }
  if (k === 'guards' && $('#ghist')) $('#ghist').innerHTML = q && rows.length && rows.length <= 5 ? guardHistPanels(rows) : '';
  const rowHtml = r => `<tr>${cols.map(f => `<td>${cell(f, r[f.k], 0, r)}</td>`).join('')}<td class="acts">${k === 'deployment' ? `<button class="btn sm" data-act="hist" data-id="${r.id}">History</button> ` : ''}${k === 'guards' ? `<button class="btn sm" data-cact="gdet" data-id="${r.id}">Details</button> ` + (can('edit') ? `<button class="btn sm" data-cact="ghr" data-id="${r.id}">HR details</button> ` : '') : can('edit') ? `<button class="btn sm" data-act="edit" data-k="${k}" data-id="${r.id}">Edit</button> ` : ''}${can('delete') ? `<button class="btn sm danger" data-act="del" data-k="${k}" data-id="${r.id}">Delete</button>` : ''}</td></tr>`;
  const emptyRow = `<tr><td class="empty" colspan="${cols.length + 1}">${db[k].length ? 'No matches for your search.' : 'No ' + m.title.toLowerCase() + ' yet.' + (can('add') ? ' Use “Add ' + m.noun.toLowerCase() + '” to create the first one.' : '')}</td></tr>`;
  const fill = (sel, arr) => { $(sel).innerHTML = arr.length ? arr.map(rowHtml).join('') : emptyRow; };
  if (k === 'guards' && $('#rowsV')) {
    const reg = rows.filter(r => guardKind(r) !== 'Reliever'), rel = rows.filter(r => guardKind(r) === 'Reliever');
    fill('#rows', reg); fill('#rowsV', rel); $('#countR').textContent = '(' + reg.length + ')'; $('#countV').textContent = '(' + rel.length + ')';
  } else fill('#rows', rows);
}
function tally(arr, fn) {
  const t = {}; arr.forEach(x => { const k = fn(x) || 'Unspecified'; t[k] = (t[k] || 0) + 1; });
  const e = Object.entries(t);
  return e.length ? `<div class="tally">${e.map(([k, v]) => `<div><span>${esc(k)}</span><strong>${v}</strong></div>`).join('')}</div>` : '<p class="muted">No records yet.</p>';
}
function reports() {
  const att = db.attendance.filter(a => a.date === today());
  const box = (t, b) => `<section class="panel"><div class="panel-head"><h2>${t}</h2></div>${b}</section>`;
  return `<div class="print-head"><img src="${esc(coLogo())}" alt=""><div><strong>${esc(co().name)}</strong><p>Operations report, ${today()}</p></div></div>` +
    head('reports', '<button class="btn primary" data-act="print">Print report</button>') +
    `<div class="stats"><div class="stat"><b>${db.guards.length}</b><strong>Security Officers</strong></div><div class="stat"><b>${db.sites.length}</b><strong>Sites</strong></div><div class="stat"><b>${db.incidents.length}</b><strong>Incidents</strong></div><div class="stat"><b>${db.occurrence.length}</b><strong>Occurrence entries</strong></div></div>` +
    `<div class="grid2">${box('Incidents by severity', tally(db.incidents, i => i.severity))}${box('Incidents by status', tally(db.incidents, i => i.status))}</div>` +
    `<div class="grid2">${box('Attendance today', tally(att, a => a.status))}${box('Security Officers by site', tally(db.guards, g => nameOf('sites', g.siteId)))}</div>` +
    `<div class="grid2">${box('Contracts by status', tally(db.contracts, cStatus))}${box('Contracts by client', tally(db.contracts, c => nameOf('clients', c.clientId)))}</div>` +
    (can('edit') ? `<section class="panel"><div class="panel-head"><h2>Export data</h2></div><div class="head-actions">${['guards', 'sites', 'attendance', 'occurrence', 'incidents', 'patrols'].map(k => `<button class="btn" data-act="csv" data-k="${k}">${M[k].title}</button>`).join('')}<button class="btn" data-cact="ccsv">Contracts</button></div></section>` : '');
}
function settings() {
  return head('settings') + companySection() +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Backup and restore</h2></div><p class="muted">Download every record as one file, or restore from an earlier backup.</p><div class="head-actions" style="margin-top:12px"><button class="btn" data-act="backup">Download backup</button><label class="btn" style="display:inline-block;cursor:pointer">Restore from backup<input type="file" id="restore" accept=".json" hidden></label></div></section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Sample data</h2></div><p class="muted">The app starts with fictional sample records. Delete them before entering real company data.</p><div class="head-actions" style="margin-top:12px"><button class="btn danger" data-act="wipe">Delete all records</button><button class="btn" data-act="reseed">Load sample data</button></div></section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Before real use</h2></div><p class="muted">Records are stored in this browser only, and the demo sign-in is not secure. Firebase Authentication and Firestore security rules come next, so staff can share one live database with proper roles.</p></section>`;
}

/* ---------- Company profile ---------- */
const co = () => Object.assign({ name: 'Crest Security Services Ltd.' }, db.company || {});
const coLogo = () => (db.company && db.company.logo) || 'logo.png';
const webUrl = v => { v = String(v || '').trim(); if (!v) return ''; if (!/^https?:\/\//i.test(v)) v = 'https://' + v; return /^https?:\/\/[^\s"'<>]+$/.test(v) ? v : ''; };
function coAddr() {
  const c = db.company || {}, L = [];
  const l1 = [c.box && (/^p\.?\s?o/i.test(c.box) ? c.box : 'P.O. Box ' + c.box), c.location, c.county].filter(Boolean).map(esc).join(', ');
  const l2 = [c.tel && 'Tel: ' + esc(c.tel), c.mobile && 'Mobile: ' + esc(c.mobile)].filter(Boolean).join(' &nbsp;|&nbsp; ');
  const w = webUrl(c.website), l3 = [w && `<a href="${esc(w)}" target="_blank" rel="noopener noreferrer">${esc(c.website)}</a>`, c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`].filter(Boolean).join(' &nbsp;|&nbsp; ');
  [l1, l2, l3].forEach(l => { if (l) L.push(`<div>${l}</div>`); });
  return L.length ? `<div class="dsh-addr">${L.join('')}</div>` : '';
}
function applyBrand() { const i = document.querySelector('#login img'); if (i) { i.src = coLogo(); i.alt = co().name; } }
function readLogo(file, cb) {
  if (!/^image\//.test(file.type)) return toast('Choose an image file');
  if (file.size > 8e6) return toast('That image is too large (max 8 MB)');
  const r = new FileReader();
  r.onload = () => { const im = new Image(); im.onload = () => {
    const k = Math.min(1, 400 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
    const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, cv.width, cv.height);
    let d = cv.toDataURL('image/png'); if (d.length > 450000) { cx.globalCompositeOperation = 'destination-over'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); d = cv.toDataURL('image/jpeg', .85); }
    cb(d); }; im.onerror = () => toast('That image could not be read'); im.src = r.result; };
  r.readAsDataURL(file);
}
function companySection() {
  const c = db.company || {}, f = (l, n, v, t) => `<label>${l}<input name="${n}" type="${t || 'text'}" value="${esc(v || '')}" autocomplete="off"></label>`;
  return `<section class="panel"><div class="panel-head"><h2>Company profile</h2></div><p class="muted">Shown on the dashboard of everyone who signs in.</p><form id="companyForm" class="dp-form" style="padding:12px 0 0">` +
    `<label style="grid-column:1/-1">Company name<input name="name" required maxlength="80" value="${esc(c.name || co().name)}" autocomplete="off"></label>` +
    `<div style="grid-column:1/-1" class="co-logo"><img id="coPrev" src="${esc(coLogo())}" alt="Logo preview"><div><label class="btn" style="display:inline-block;cursor:pointer;width:auto">Upload logo<input type="file" id="coLogo" accept="image/*" hidden></label> <button type="button" class="btn" data-co="rmlogo">Remove logo</button><p class="muted" style="margin:6px 0 0">PNG, JPG or SVG. It is resized automatically.</p></div></div>` +
    f('P.O. Box', 'box', c.box) + f('Location', 'location', c.location) + f('County', 'county', c.county) + f('Tel', 'tel', c.tel, 'tel') + f('Mobile', 'mobile', c.mobile, 'tel') + f('Website link', 'website', c.website) + f('Email', 'email', c.email, 'email') +
    `<div class="dp-actions"><button class="btn primary" type="submit">Save company profile</button></div></form></section>`;
}
document.addEventListener('change', e => {
  if (e.target.id !== 'coLogo' || !e.target.files[0]) return;
  readLogo(e.target.files[0], d => { state.pendLogo = d; state.rmLogo = false; $('#coPrev').src = d; toast('Logo ready. Press Save company profile.'); });
  e.target.value = '';
});
document.addEventListener('click', e => { const b = e.target.closest('[data-co="rmlogo"]'); if (!b) return; state.pendLogo = ''; state.rmLogo = true; $('#coPrev').src = 'logo.png'; toast('Logo will be removed when you save'); });
document.addEventListener('submit', e => {
  if (e.target.id !== 'companyForm') return; e.preventDefault(); if (!user || user.role !== 'admin') return;
  const f = new FormData(e.target), g = k => String(f.get(k) || '').trim(), c = {};
  ['name', 'box', 'location', 'county', 'tel', 'mobile', 'website', 'email'].forEach(k => c[k] = g(k));
  if (!c.name) return toast('Type the company name');
  if (c.website && !webUrl(c.website)) return toast('The website link is not valid');
  c.logo = state.rmLogo ? '' : (state.pendLogo || (db.company || {}).logo || ''); c.updated = new Date().toISOString();
  db.company = c; state.pendLogo = ''; state.rmLogo = false; save(); applyBrand(); render(); toast('Company profile saved');
});

/* ---------- Management: Department Portal ---------- */
const genPass = () => { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = new Uint32Array(8); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 8; i++) a[i] = Math.floor(Math.random() * 4294967296); } return Array.from(a, n => c[n % c.length]).join(''); };
const fullName = u => (u.salutation ? u.salutation + ' ' : '') + u.name;
const toUser = s => ({ email: s.email, name: s.name, salutation: s.salutation || '', role: ROLE_OF[s.designation] || 'staff', dept: s.designation, staffId: s.id });
const fmtD = d => { if (!d) return '—'; const x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const staffStatus = s => s.status === 'Resigned' ? 'Resigned' : (s.mustChange ? 'Awaiting first login' : 'Active');
const staffPill = s => `<span class="pill ${s.status === 'Resigned' ? 'danger' : s.mustChange ? 'warning' : 'success'}">${staffStatus(s)}</span>`;
function staffDetails(s) {
  const row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v == null || v === '' ? '—' : esc(v)}</strong></div>`, res = s.status === 'Resigned';
  $('#sCard').innerHTML = `<h2>${esc(fullName(s))}</h2><div class="dlist">` + row('ID No', s.idno) + row('M/No', s.mno) + row('Phone', s.phone) + row('Designation', s.designation) + row('Department', s.deptId ? deptName(s.deptId) + ((deptById(s.deptId) || {}).headId === s.id ? ' (Head)' : '') : '') + (isSup(s) ? row('Area', s.areaId ? areaName(s.areaId) : '') + row('Shift', s.shift) : '') + row('Email (login)', s.email) + row('Start date', s.startDate ? fmtD(s.startDate) : '') +
    `<div class="drow"><span>Status</span>${staffPill(s)}</div>` + row('Resignation date', res ? fmtD(s.resignDate) : '') + `</div>` +
    ((res || user.role !== 'admin') ? `<div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button></div>` :
      `<form id="resignForm" data-id="${s.id}"><label>Resignation date<input type="date" name="resignDate" ${s.startDate ? 'min="' + esc(s.startDate) + '"' : ''} required></label><div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button><button class="btn primary" type="submit">Save</button></div></form>`);
  $('#sModal').hidden = false;
}
const emailTaken = em => USERS.some(u => u.email === em) || db.staff.some(s => s.email === em);
const isSup = s => s.designation === 'Area Supervisor';
const areaName = id => (db.areas.find(a => a.id === id) || {}).name || '—';
const SHIFTS = ['Day', 'Night'];
const staffTbl = sup => `<div class="table-wrap"><table><thead><tr><th>Name</th><th>ID No</th><th>M/No</th><th>Phone</th>${sup ? '<th>Area</th><th>Shift</th>' : '<th>Designation</th><th>Department</th>'}<th>Start date</th><th>Resignation date</th><th>Status</th><th></th></tr></thead><tbody id="srows"></tbody></table></div>`;
const supLabel = s => fullName(s) + ' (' + (s.mno || s.idno) + ')';
function supervisorPortal() {
  const adm = user.role === 'admin', act = db.staff.filter(s => isSup(s) && s.status !== 'Resigned');
  return `<div class="page-head"><div><h1>SUPERVISOR PORTAL</h1><p class="muted">Area Supervisors added under Management appear here. Use Indicate to give a supervisor an area and shift.</p></div></div>` +
    `<div class="panel"><div class="toolbar"><input class="search" id="sq" type="search" placeholder="Search supervisors" aria-label="Search" value="${esc(state.q.staff || '')}">${adm ? '<button class="btn primary" data-sact="indicate">Indicate</button>' : ''}<span class="muted" id="scount"></span></div>` +
    (adm ? `<form id="indForm" class="staff-form" hidden><datalist id="supList">${act.map(s => `<option value="${esc(supLabel(s))}"></option>`).join('')}</datalist><div class="srow-scroll"><div class="srow srow3">` +
      `<label>Supervisor (search)<input name="sup" list="supList" required autocomplete="off" placeholder="Type a name"></label>` +
      `<label>Area<span class="selbox"><select name="area" required><option value="">${db.areas.length ? 'Select…' : 'Add areas under Area first'}</option>${db.areas.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></span></label>` +
      `<label>Shift<span class="selbox"><select name="shift" required><option value="">Select…</option>${SHIFTS.map(x => `<option>${x}</option>`).join('')}</select></span></label>` +
      `<div class="sacts"><button type="button" class="btn" data-sact="indcancel">Cancel</button><button class="btn primary" type="submit">Save</button></div></div></div></form>` : '') +
    staffTbl(true) + `</div><div style="height:22px"></div>`;
}
function areasPage() {
  const rows = db.areas.map(a => {
    const cl = db.clients.filter(c => c.areaId === a.id), sup = supOfArea(a.id), none = '<span class="muted">None yet</span>';
    const asg = cl.length ? cl.map(c => `<button type="button" class="lnk" data-aasg="${c.id}">${esc(c.assignment || '—')}<small class="muted">${esc(c.name)} · ${(c.guardIds || []).length} Security Officer${(c.guardIds || []).length === 1 ? '' : 's'}</small></button>`).join('<hr style="border:0;border-top:1px solid #e3e8ef;margin:5px 0">') : none;
    const sp = sup.length ? sup.map(s => `<button type="button" class="lnk inline" data-asup="${s.id}">${esc(fullName(s))}</button>` + (s.shift ? ' <small class="muted">(' + esc(s.shift) + ')</small>' : '')).join('<br>') : none;
    return `<tr class="click-row" data-aopen="${a.id}"><td><button type="button" class="lnk">${esc(a.name)}</button></td><td>${asg}</td><td>${sp}</td><td class="acts"><button class="btn sm danger" data-sact="areadel" data-id="${a.id}">Delete</button></td></tr>`;
  }).join('');
  return `<div class="page-head"><div><h1>AREAS</h1><p class="muted">List the areas here (for example Eastern, Western). They appear in the Area drop-down under Supervisors &gt; Indicate and when adding a client. Each area shows its assignments and its supervisor. Click an area, an assignment or a supervisor to see the details and the Security Officers signed in.</p></div></div>` +
    `<div class="panel"><form id="areaForm" class="toolbar"><input class="search" name="area" placeholder="New area name" aria-label="Area name" required autocomplete="off"><button class="btn primary" type="submit">Add area</button></form>` +
    `<div class="table-wrap"><table><thead><tr><th>Area</th><th>Assignment (client, Security Officers)</th><th>Supervisor of the area</th><th></th></tr></thead><tbody>${rows || '<tr><td class="empty" colspan="4">No areas yet. Add the first one above.</td></tr>'}</tbody></table></div></div>`;
}
function drawStaff() {
  const sup = state.page === 'supervisors', q = (state.q.staff || '').toLowerCase(), all = db.staff.filter(s => sup ? isSup(s) : !isSup(s));
  const rows = all.filter(s => !q || [s.salutation, s.name, s.idno, s.mno, s.phone, s.designation, s.email, areaName(s.areaId), s.shift, deptName(s.deptId), s.startDate, fmtD(s.startDate), s.resignDate, fmtD(s.resignDate), staffStatus(s)].some(v => String(v || '').toLowerCase().includes(q))).sort((a, b) => String(b.created).localeCompare(String(a.created)));
  $('#scount').textContent = rows.length + ' of ' + all.length;
  $('#srows').innerHTML = rows.length ? rows.map(s => `<tr><td>${esc(fullName(s))}<br><small class="muted">${esc(s.email)}</small></td><td>${esc(s.idno)}</td><td>${esc(s.mno)}</td><td>${esc(s.phone)}</td>${sup ? `<td>${esc(areaName(s.areaId))}</td><td>${esc(s.shift || '—')}</td>` : `<td>${esc(s.designation)}</td><td>${esc(deptName(s.deptId))}${s.deptId && (deptById(s.deptId) || {}).headId === s.id ? ' <small><strong>(Head)</strong></small>' : ''}</td>`}<td>${fmtD(s.startDate)}</td><td>${fmtD(s.resignDate)}</td><td>${staffPill(s)}</td><td class="acts"><button class="btn sm" data-sact="details" data-id="${s.id}">Details</button></td></tr>`).join('')
    : `<tr><td class="empty" colspan="${sup ? 10 : 10}">${all.length ? 'No matches for your search.' : (sup ? 'No supervisors yet. Add an Area Supervisor under Management.' : 'No department staff yet. Use “Add new” to create the first account.')}</td></tr>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sact]'); if (!b || !user) return;
  const a = b.dataset.sact, s = db.staff.find(x => x.id === b.dataset.id);
  if (a === 'details') { if (s) staffDetails(s); return; }
  if (a === 'close') { $('#sModal').hidden = true; return; }
  if (user.role !== 'admin') return;
  if (a === 'add') { state.mv = 'register'; render(); window.scrollTo(0, 0); }
  else if (a === 'cancel') { state.mv = 'home'; render(); window.scrollTo(0, 0); }
  else if (a === 'dismiss') { state.notice = null; render(); }
  else if (a === 'indicate') { const f = $('#indForm'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); }
  else if (a === 'indcancel') { const f = $('#indForm'); f.reset(); f.hidden = true; }
  else if (a === 'areadel') {
    const ar = db.areas.find(x => x.id === b.dataset.id); if (!ar) return;
    if (db.staff.some(x => x.areaId === ar.id && x.status !== 'Resigned')) return toast('Area is in use. Indicate those supervisors to another area first.');
    if (db.clients.some(x => x.areaId === ar.id)) return toast('Area is in use by a client assignment. Edit those clients first.');
    if (confirm('Delete the area “' + ar.name + '”?')) { db.areas = db.areas.filter(x => x.id !== ar.id); save(); render(); toast('Area deleted'); }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'sq') { state.q.staff = e.target.value; drawStaff(); } });
document.addEventListener('submit', e => {
  if (e.target.id === 'areaForm') {
    e.preventDefault(); if (!user || user.role !== 'admin') return;
    const n = String(new FormData(e.target).get('area') || '').trim(); if (!n) return;
    if (db.areas.some(a => a.name.toLowerCase() === n.toLowerCase())) return toast('That area already exists');
    db.areas.push({ id: uid(), name: n, created: new Date().toISOString() }); save(); render(); toast('Area added'); return;
  }
  if (e.target.id === 'indForm') {
    e.preventDefault(); if (!user || user.role !== 'admin') return;
    const f = new FormData(e.target), label = String(f.get('sup') || '').trim().toLowerCase();
    const s = db.staff.find(x => isSup(x) && x.status !== 'Resigned' && supLabel(x).toLowerCase() === label) || (() => { const m = db.staff.filter(x => isSup(x) && x.status !== 'Resigned' && fullName(x).toLowerCase().includes(label)); return m.length === 1 ? m[0] : null; })();
    if (!s) return toast('Pick a supervisor from the search list');
    const ar = db.areas.find(a => a.id === f.get('area')), sh = String(f.get('shift') || '');
    if (!ar) return toast('Choose an area'); if (!SHIFTS.includes(sh)) return toast('Choose a shift');
    s.areaId = ar.id; s.shift = sh; save(); render(); toast(fullName(s) + ' will cover ' + ar.name + ' (' + sh + ' shift)'); return;
  }
  if (e.target.id === 'resignForm') {
    e.preventDefault(); if (!user || user.role !== 'admin') return;
    const s = db.staff.find(x => x.id === e.target.dataset.id), d = String(new FormData(e.target).get('resignDate') || ''); if (!s || !d) return;
    if (s.startDate && d < s.startDate) return toast('Resignation date cannot be before the start date');
    s.status = 'Resigned'; s.resignDate = d; db.departments.forEach(x => { if (x.headId === s.id) x.headId = null; }); save(); $('#sModal').hidden = true; drawStaff(); toast(s.name + ' marked as resigned'); return;
  }
  if (e.target.id !== 'staffForm') return; e.preventDefault();
  if (!user || user.role !== 'admin') return;
  const f = new FormData(e.target), o = {}; ['salutation', 'name', 'idno', 'mno', 'phone', 'designation', 'email', 'startDate'].forEach(k => o[k] = String(f.get(k) || '').trim());
  o.email = o.email.toLowerCase(); const pass = String(f.get('pass') || '').trim();
  if (!SALUTES.includes(o.salutation)) return toast('Choose a salutation');
  if (!DEPTS.includes(o.designation)) return toast('Choose a designation');
  if (!o.startDate) return toast('Choose a start date');
  const deptId = String(f.get('deptId') || ''), needDept = e.target.dataset.req === '1';
  if (needDept && !deptId) return toast('Choose a department');
  if (deptId && !activeDepts().some(d => d.id === deptId)) return toast('Choose an active department');
  if (pass.length < 6) return toast('Temporary password needs at least 6 characters');
  if (emailTaken(o.email)) return toast('That email already has an account');
  if (db.staff.some(s => s.idno === o.idno)) return toast('That ID No is already registered');
  db.staff.push(Object.assign({ id: uid() }, o, { deptId, pass, status: 'Active', mustChange: true, created: new Date().toISOString(), by: user.name }));
  save(); state.notice = { note: isSup(o) ? 'Area Supervisors are listed under Supervisors in the menu, not on this page.' : '', title: 'Account created for ' + fullName(o) + ' (' + o.designation + ')', name: fullName(o), email: o.email, pass }; state.mv = 'home'; render(); window.scrollTo(0, 0);
});

/* ---------- Department Portal ---------- */
const DP_ITEMS = [['depts', '＋', 'Add departments'], ['rename', '✎', 'Edit department names'], ['heads', '★', 'Assign department heads'], ['regemp', '♙', 'Register department employees'], ['assign', '⇄', 'Assign employees to departments'], ['perf', '▥', 'View department performance'], ['status', '◐', 'Activate or deactivate departments'], ['rpt', '⎙', 'Generate departmental reports']];
const deptById = id => db.departments.find(d => d.id === id);
const deptName = id => (deptById(id) || {}).name || 'Unassigned';
const deptStaff = id => db.staff.filter(s => s.deptId === id);
const deptHead = d => { const s = db.staff.find(x => x.id === d.headId); return s && s.deptId === d.id && s.status !== 'Resigned' ? s : null; };
const isActiveDept = d => d.active !== false;
const activeDepts = () => db.departments.filter(isActiveDept);
const yrOverlap = (l, y) => { const a = l.start > y + '-01-01' ? l.start : y + '-01-01', b = l.end < y + '-12-31' ? l.end : y + '-12-31'; return b < a ? 0 : Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5) + 1; };
function deptStats(d) {
  const all = deptStaff(d.id), act = all.filter(s => s.status !== 'Resigned'), ids = new Set(all.map(s => s.id));
  const lv = db.leaves.filter(l => l.kind === 'Management' && ids.has(l.refId)), y = today().slice(0, 4);
  const ten = act.filter(s => s.startDate).map(s => Math.max(0, (Date.now() - new Date(s.startDate + 'T00:00:00')) / (864e5 * 365.25)));
  const target = Number(d.target) || 0;
  return { all, act, resigned: all.length - act.length, target, level: target ? Math.round(act.length / target * 100) : null, attr: all.length ? Math.round((all.length - act.length) / all.length * 100) : 0,
    onLeave: new Set(lv.filter(l => leaveStatus(l) === 'On leave').map(l => l.refId)).size, leaveDays: lv.reduce((n, l) => n + yrOverlap(l, y), 0), tenure: ten.length ? (ten.reduce((a, b) => a + b, 0) / ten.length).toFixed(1) : null, leaves: lv, head: deptHead(d) };
}
const dpHd = (t, sub) => `<div class="page-head"><div><h1>${t}</h1><p class="muted">${sub}</p></div></div>`;
function dpBar(v) {
  return `<div class="dp-bar no-print"><div class="menu-wrap dp-menu" id="dpMenu"><button class="menu-btn" data-dpt="toggle" aria-label="Department portal menu" aria-haspopup="true" aria-expanded="false">☰</button><div class="menu-drop" id="dpDrop" hidden><nav class="nav" aria-label="Department portal menu">` +
    `<button class="nav-item${v === 'home' ? ' active' : ''}" data-mv="home"><span class="nav-icon">▦</span><span>Department staff list</span></button>` +
    DP_ITEMS.map(i => `<button class="nav-item${v === i[0] ? ' active' : ''}" data-mv="${i[0]}"><span class="nav-icon">${i[1]}</span><span>${i[2]}</span></button>`).join('') +
    `<button class="nav-item" data-dpa="dash"><span class="nav-icon">⌂</span><span>Back to main dashboard</span></button></nav></div></div><button class="btn" data-dpa="dash">← Back to main dashboard</button></div>`;
}
function management() {
  const v = state.mv || 'home', f = { home: dpHome, register: () => dpRegister(false), regemp: () => dpRegister(true), depts: dpDepts, rename: dpRename, heads: dpHeads, assign: dpAssign, perf: dpPerf, status: dpStatus, rpt: dpReport }[v] || dpHome;
  return dpBar(v) + f();
}
function dpHome() {
  const n = state.notice;
  return dpHd('DEPARTMENT PORTAL', 'Add management staff and create their sign-in accounts. Use the ☰ menu for departments, heads, performance and reports.') +
    (n ? `<div class="notice"><strong>${esc(n.title)}</strong><div>Email: <code>${esc(n.email)}</code></div><div>Temporary password: <code>${esc(n.pass)}</code></div>${n.note ? `<small><strong>${esc(n.note)}</strong></small>` : ''}<small>Give these to ${esc(n.name)}. They will be asked to create their own password at first sign-in. This password is not shown again.</small><button class="btn sm" data-sact="dismiss">Dismiss</button></div>` : '') +
    `<div class="panel"><div class="toolbar"><input class="search" id="sq" type="search" placeholder="Search department staff" aria-label="Search" value="${esc(state.q.staff || '')}"><button class="btn primary" data-sact="add">+ Add new</button><span class="muted" id="scount"></span></div>` + staffTbl(false) + `</div>`;
}
function dpRegister(req) {
  const ds = activeDepts(), fld = (l, h) => `<label>${l}${h}</label>`;
  return dpHd(req ? 'REGISTER DEPARTMENT EMPLOYEE' : 'REGISTER NEW MANAGEMENT', 'Fill in the details and create the account. The person signs in with the email and temporary password, then creates their own password.') +
    (req && !ds.length ? `<div class="notice warn"><strong>There is no active department yet.</strong><button class="btn sm" data-mv="depts">Add a department</button></div>` : '') +
    `<form id="staffForm" class="panel dp-form" data-req="${req ? 1 : 0}">` +
    fld('Name', `<span class="namebox"><span class="selbox"><select name="salutation" required aria-label="Salutation"><option value="">Title</option>${SALUTES.map(t => `<option>${esc(t)}</option>`).join('')}</select></span><input name="name" required autocomplete="off" placeholder="Full name"></span>`) +
    fld('ID No', '<input name="idno" required autocomplete="off">') + fld('M/No', '<input name="mno" required autocomplete="off">') + fld('Phone', '<input name="phone" type="tel" required>') +
    fld('Designation', `<span class="selbox"><select name="designation" required><option value="">Select…</option>${DEPTS.map(d => `<option>${esc(d)}</option>`).join('')}</select></span>`) +
    fld('Department', `<span class="selbox"><select name="deptId"${req ? ' required' : ''}><option value="">${req ? 'Select…' : 'Unassigned'}</option>${ds.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></span>`) +
    fld('Start date', `<input name="startDate" type="date" value="${today()}" required>`) + fld('Email (their login)', '<input name="email" type="email" required autocomplete="off">') +
    fld('Temporary password', `<input name="pass" value="${genPass()}" required minlength="6" autocomplete="off">`) +
    `<div class="dp-actions"><button type="button" class="btn" data-sact="cancel">Cancel</button><button class="btn primary" type="submit">Create account</button></div></form>`;
}
function dpDeptTable() {
  return `<div class="table-wrap"><table><thead><tr><th>Department</th><th>Status</th><th>Head</th><th>Employees</th><th>Target</th></tr></thead><tbody>${db.departments.length ? db.departments.map(d => { const st = deptStats(d); return `<tr><td>${esc(d.name)}</td><td>${deptPill(d)}</td><td>${st.head ? esc(fullName(st.head)) : '<span class="muted">Vacant</span>'}</td><td>${st.act.length}</td><td>${st.target || '—'}</td></tr>`; }).join('') : '<tr><td class="empty" colspan="5">No departments yet.</td></tr>'}</tbody></table></div>`;
}
const deptPill = d => `<span class="pill ${isActiveDept(d) ? 'success' : 'danger'}">${isActiveDept(d) ? 'Active' : 'Inactive'}</span>`;
function dpDepts() {
  return dpHd('ADD DEPARTMENTS', 'Create the departments of the company. Then assign heads and employees to them.') +
    `<div class="panel"><form id="deptForm" class="dp-row"><label>Department name<input name="name" required maxlength="60" autocomplete="off" placeholder="e.g. Operations"></label><label>Target employees (optional)<input name="target" type="number" min="1" max="9999" inputmode="numeric"></label><button class="btn primary" type="submit">Add department</button></form></div>` +
    `<div class="panel"><h3 class="dp-h3">Departments</h3>${dpDeptTable()}</div>`;
}
function dpRename() {
  return dpHd('EDIT DEPARTMENT NAMES', 'Change a name, then press Save on that row.') +
    `<div class="panel"><div class="table-wrap"><table><thead><tr><th>Current name</th><th>New name</th><th></th></tr></thead><tbody>${db.departments.length ? db.departments.map(d => `<tr><td>${esc(d.name)}</td><td><input class="dp-in" id="rn-${d.id}" value="${esc(d.name)}" maxlength="60" aria-label="New name for ${esc(d.name)}"></td><td class="acts"><button class="btn sm primary" data-dpa="rename" data-id="${d.id}">Save</button></td></tr>`).join('') : '<tr><td class="empty" colspan="3">No departments yet. Add one first.</td></tr>'}</tbody></table></div></div>`;
}
function dpHeads() {
  return dpHd('ASSIGN DEPARTMENT HEADS', 'A head must be an employee of that department. Assign employees to the department first if the list is empty.') +
    `<div class="panel"><div class="table-wrap"><table><thead><tr><th>Department</th><th>Current head</th><th>Choose head</th><th></th></tr></thead><tbody>${db.departments.length ? db.departments.map(d => {
      const st = deptStats(d), h = st.head;
      return `<tr><td>${esc(d.name)}<br>${deptPill(d)}</td><td>${h ? esc(fullName(h)) : '<span class="muted">Vacant</span>'}</td><td>${st.act.length ? `<span class="selbox"><select class="dp-in" id="hd-${d.id}" aria-label="Head of ${esc(d.name)}"><option value="">— No head —</option>${st.act.map(s => `<option value="${s.id}"${h && h.id === s.id ? ' selected' : ''}>${esc(fullName(s) + ' · ' + s.designation)}</option>`).join('')}</select></span>` : '<span class="muted">No employees in this department</span>'}</td><td class="acts">${st.act.length ? `<button class="btn sm primary" data-dpa="head" data-id="${d.id}">Assign</button>` : ''}</td></tr>`;
    }).join('') : '<tr><td class="empty" colspan="4">No departments yet. Add one first.</td></tr>'}</tbody></table></div></div>`;
}
function dpAssign() {
  return dpHd('ASSIGN EMPLOYEES TO DEPARTMENTS', 'Pick a department in the list. It saves as soon as you choose.') +
    `<div class="panel"><div class="toolbar"><input class="search" id="aq" type="search" placeholder="Search employees" aria-label="Search" value="${esc(state.q.asg || '')}"><span class="muted" id="acount"></span></div><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Designation</th><th>Department</th></tr></thead><tbody id="arows"></tbody></table></div></div>`;
}
function drawAssign() {
  const q = (state.q.asg || '').toLowerCase(), all = db.staff.filter(s => s.status !== 'Resigned');
  const rows = all.filter(s => !q || [fullName(s), s.designation, s.mno, deptName(s.deptId)].some(v => String(v || '').toLowerCase().includes(q))).sort((a, b) => fullName(a).localeCompare(fullName(b)));
  $('#acount').textContent = rows.length + ' of ' + all.length;
  $('#arows').innerHTML = rows.length ? rows.map(s => `<tr><td>${esc(fullName(s))}<br><small class="muted">${esc(s.mno)}</small></td><td>${esc(s.designation)}</td><td><span class="selbox"><select class="dp-in" data-asg="${s.id}" aria-label="Department for ${esc(fullName(s))}"><option value="">Unassigned</option>${db.departments.map(d => `<option value="${d.id}"${s.deptId === d.id ? ' selected' : ''}${!isActiveDept(d) && s.deptId !== d.id ? ' disabled' : ''}>${esc(d.name)}${isActiveDept(d) ? '' : ' (inactive)'}</option>`).join('')}</select></span></td></tr>`).join('')
    : `<tr><td class="empty" colspan="3">${all.length ? 'No matches for your search.' : 'No employees yet. Register employees first.'}</td></tr>`;
}
function dpPerf() {
  const ds = db.departments, S = ds.map(d => [d, deptStats(d)]), un = db.staff.filter(s => !deptById(s.deptId) && s.status !== 'Resigned').length;
  const k = (n, l) => `<div class="dp-kpi"><b>${n}</b><span>${l}</span></div>`;
  return dpHd('DEPARTMENT PERFORMANCE', 'Based on the staffing and leave records in this system. Set a target number of employees to see the staffing level.') +
    `<div class="dp-kpis">${k(activeDepts().length + ' / ' + ds.length, 'Active departments')}${k(S.reduce((n, x) => n + x[1].act.length, 0), 'Employees in departments')}${k(un, 'Unassigned employees')}${k(S.reduce((n, x) => n + x[1].onLeave, 0), 'On leave today')}</div>` +
    `<div class="panel"><div class="table-wrap"><table><thead><tr><th>Department</th><th>Head</th><th>Employees</th><th>Target</th><th>Staffing level</th><th>On leave today</th><th>Leave days (${today().slice(0, 4)})</th><th>Resigned</th><th>Attrition</th><th>Avg tenure (yrs)</th></tr></thead><tbody>${S.length ? S.map(([d, s]) => `<tr><td>${esc(d.name)}<br>${deptPill(d)}</td><td>${s.head ? esc(fullName(s.head)) : '<span class="muted">Vacant</span>'}</td><td>${s.act.length}</td><td>${s.target || '—'}</td><td>${s.level === null ? '<span class="muted">No target</span>' : `<div class="bar" title="${s.level}%"><span style="width:${Math.min(100, s.level)}%"></span></div>${s.level}%`}</td><td>${s.onLeave}</td><td>${s.leaveDays}</td><td>${s.resigned}</td><td>${s.attr}%</td><td>${s.tenure === null ? '—' : s.tenure}</td></tr>`).join('') : '<tr><td class="empty" colspan="10">No departments yet.</td></tr>'}</tbody></table></div></div>`;
}
function dpStatus() {
  return dpHd('ACTIVATE OR DEACTIVATE DEPARTMENTS', 'Inactive departments cannot receive new employees. Existing employees stay on record.') +
    `<div class="panel"><div class="table-wrap"><table><thead><tr><th>Department</th><th>Employees</th><th>Head</th><th>Status</th><th></th></tr></thead><tbody>${db.departments.length ? db.departments.map(d => { const s = deptStats(d); return `<tr><td>${esc(d.name)}</td><td>${s.act.length}</td><td>${s.head ? esc(fullName(s.head)) : '<span class="muted">Vacant</span>'}</td><td>${deptPill(d)}</td><td class="acts"><button class="btn sm ${isActiveDept(d) ? 'danger' : 'primary'}" data-dpa="status" data-id="${d.id}">${isActiveDept(d) ? 'Deactivate' : 'Activate'}</button></td></tr>`; }).join('') : '<tr><td class="empty" colspan="5">No departments yet. Add one first.</td></tr>'}</tbody></table></div></div>`;
}
function rptSel() { const r = state.rpt; return r ? (r === 'all' ? db.departments : db.departments.filter(d => d.id === r)) : null; }
function dpReport() {
  const sel = rptSel(), y = today().slice(0, 4);
  let out = dpHd('DEPARTMENTAL REPORTS', 'Choose a department (or all), then generate. You can print or save it as PDF, or download it as CSV.') +
    `<div class="panel no-print"><div class="dp-row"><label>Department<span class="selbox"><select id="rptDept"><option value="all"${state.rpt === 'all' ? ' selected' : ''}>All departments</option>${db.departments.map(d => `<option value="${d.id}"${state.rpt === d.id ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></span></label><button class="btn primary" data-dpa="gen">Generate report</button>${sel && sel.length ? '<button class="btn" data-dpa="print">Print / Save PDF</button><button class="btn" data-dpa="csv">Download CSV</button>' : ''}</div></div>`;
  if (!sel) return out;
  if (!sel.length) return out + '<div class="panel"><p class="muted">No departments to report on yet.</p></div>';
  out += `<div class="dp-report"><div class="rpt-head"><img src="${esc(coLogo())}" alt=""><div><strong>${esc(co().name)}</strong><p>Departmental report · ${esc(sel.length === 1 ? sel[0].name : 'All departments')} · ${fmtD(today())}</p><small>Prepared by ${esc(fullName(user))}</small></div></div>`;
  sel.forEach(d => {
    const s = deptStats(d);
    out += `<div class="panel rpt-sec"><h3 class="dp-h3">${esc(d.name)} ${deptPill(d)}</h3><div class="dp-kpis">` +
      [[s.head ? fullName(s.head) : 'Vacant', 'Head'], [s.act.length, 'Active employees'], [s.target || '—', 'Target'], [s.level === null ? '—' : s.level + '%', 'Staffing level'], [s.onLeave, 'On leave today'], [s.leaveDays, 'Leave days ' + y], [s.resigned, 'Resigned'], [s.attr + '%', 'Attrition']].map(x => `<div class="dp-kpi"><b>${esc(x[0])}</b><span>${x[1]}</span></div>`).join('') + `</div>` +
      `<h4 class="dp-h4">Employees</h4><div class="table-wrap"><table><thead><tr><th>Name</th><th>Designation</th><th>ID No</th><th>M/No</th><th>Phone</th><th>Start</th><th>Resignation</th><th>Status</th></tr></thead><tbody>${s.all.length ? s.all.map(e => `<tr><td>${esc(fullName(e))}${s.head && s.head.id === e.id ? ' <strong>(Head)</strong>' : ''}</td><td>${esc(e.designation)}</td><td>${esc(e.idno)}</td><td>${esc(e.mno)}</td><td>${esc(e.phone)}</td><td>${fmtD(e.startDate)}</td><td>${fmtD(e.resignDate)}</td><td>${staffStatus(e)}</td></tr>`).join('') : '<tr><td class="empty" colspan="8">No employees in this department.</td></tr>'}</tbody></table></div>` +
      `<h4 class="dp-h4">Leave records</h4><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Type</th><th>Start</th><th>End</th><th>Days</th><th>Status</th></tr></thead><tbody>${s.leaves.length ? s.leaves.slice().sort((a, b) => String(b.start).localeCompare(String(a.start))).map(l => `<tr><td>${esc(l.name)}</td><td>${esc(l.type)}</td><td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${leaveDays(l)}</td><td>${leaveStatus(l)}</td></tr>`).join('') : '<tr><td class="empty" colspan="6">No leave recorded.</td></tr>'}</tbody></table></div></div>`;
  });
  return out + '</div>';
}
function dpCsv() {
  const sel = rptSel(); if (!sel || !sel.length) return toast('Generate a report first');
  const y = today().slice(0, 4), rows = [['Department', 'Department status', 'Name', 'Designation', 'Head of department', 'ID No', 'M/No', 'Phone', 'Email', 'Start date', 'Resignation date', 'Status', 'Leave days ' + y]];
  sel.forEach(d => { const s = deptStats(d); s.all.forEach(e => rows.push([d.name, isActiveDept(d) ? 'Active' : 'Inactive', fullName(e), e.designation, s.head && s.head.id === e.id ? 'Yes' : 'No', e.idno, e.mno, e.phone, e.email, e.startDate || '', e.resignDate || '', staffStatus(e), s.leaves.filter(l => l.refId === e.id).reduce((n, l) => n + yrOverlap(l, y), 0)])); });
  download(`crest-department-report-${today()}.csv`, rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\n'), 'text/csv');
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-dpt],[data-mv],[data-dpa]');
  if (!t) { if (!e.target.closest('#dpMenu')) { const d = $('#dpDrop'); if (d) d.hidden = true; } return; }
  if (!user || user.role !== 'admin') return;
  if (t.dataset.dpt) { const d = $('#dpDrop'); d.hidden = !d.hidden; t.setAttribute('aria-expanded', String(!d.hidden)); return; }
  if (t.dataset.mv) { state.mv = t.dataset.mv; if (state.mv === 'rpt') state.rpt = state.rpt || null; render(); window.scrollTo(0, 0); return; }
  const a = t.dataset.dpa, id = t.dataset.id, d = deptById(id);
  if (a === 'dash') { state.mv = 'home'; location.hash = 'overview'; }
  else if (a === 'rename' && d) {
    const n = String(($('#rn-' + id) || {}).value || '').trim();
    if (!n) return toast('Type the new name');
    if (db.departments.some(x => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) return toast('Another department already has that name');
    if (n === d.name) return toast('That is already the name');
    d.name = n; save(); render(); toast('Department renamed');
  } else if (a === 'head' && d) {
    const v = ($('#hd-' + id) || {}).value, s = db.staff.find(x => x.id === v);
    if (v && !(s && s.deptId === d.id && s.status !== 'Resigned')) return toast('Choose an employee of this department');
    d.headId = v || null; save(); render(); toast(v ? fullName(s) + ' is now head of ' + d.name : 'Head removed from ' + d.name);
  } else if (a === 'status' && d) {
    const on = isActiveDept(d), n = deptStats(d).act.length;
    if (on && n && !confirm(d.name + ' still has ' + n + ' employee' + (n === 1 ? '' : 's') + '. Deactivate it anyway? They stay on record.')) return;
    d.active = !on; save(); render(); toast(d.name + (on ? ' deactivated' : ' activated'));
  } else if (a === 'gen') { state.rpt = $('#rptDept').value; render(); }
  else if (a === 'print') window.print();
  else if (a === 'csv') dpCsv();
});
document.addEventListener('input', e => { if (e.target.id === 'aq') { state.q.asg = e.target.value; drawAssign(); } });
document.addEventListener('change', e => {
  const sel = e.target.closest('select[data-asg]'); if (!sel || !user || user.role !== 'admin') return;
  const s = db.staff.find(x => x.id === sel.dataset.asg); if (!s) return;
  const nd = sel.value, old = s.deptId || ''; if (nd === old) return;
  const od = deptById(old); if (od && od.headId === s.id) od.headId = null;
  s.deptId = nd || ''; save(); drawAssign(); toast(fullName(s) + (nd ? ' assigned to ' + deptName(nd) : ' is now unassigned'));
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'deptForm') return; e.preventDefault(); if (!user || user.role !== 'admin') return;
  const f = new FormData(e.target), n = String(f.get('name') || '').trim(), tg = parseInt(f.get('target'), 10);
  if (!n) return toast('Type the department name');
  if (db.departments.some(d => d.name.toLowerCase() === n.toLowerCase())) return toast('That department already exists');
  db.departments.push({ id: uid(), name: n, active: true, headId: null, target: tg > 0 ? tg : '', created: new Date().toISOString(), by: user.name });
  save(); render(); toast('Department added');
});

/* ---------- Leave ---------- */
const LEAVE_TYPES = ['Annual leave', 'Sick leave', 'Maternity leave', 'Paternity leave', 'Compassionate leave', 'Study leave', 'Emergency leave', 'Unpaid leave'];
const leaveStatus = l => { const t = today(); return t < l.start ? 'Upcoming' : t > l.end ? 'Completed' : 'On leave'; };
const leaveDays = l => Math.round((new Date(l.end + 'T00:00:00') - new Date(l.start + 'T00:00:00')) / 864e5) + 1;
const leaveCount = () => { const k = new Set(db.guards.filter(g => g.status === 'On leave').map(g => 'Guard' + g.id)); db.leaves.filter(l => leaveStatus(l) === 'On leave').forEach(l => k.add(l.kind + l.refId)); return k.size; };
function findPerson(no) {
  const n = String(no || '').trim().toLowerCase(); if (!n) return null;
  const g = db.guards.find(x => String(x.idno || '').toLowerCase() === n);
  if (g) return { kind: 'Guard', refId: g.id, name: g.name, number: g.idno, idno: g.idno, phone: g.phone || '', site: g.siteId ? nameOf('sites', g.siteId) : '', designation: 'Security Officer', status: g.status || '' };
  const s = db.staff.find(x => String(x.mno || '').toLowerCase() === n);
  if (s) return s.status === 'Resigned' ? { resigned: true, name: fullName(s) } : { kind: 'Management', refId: s.id, name: fullName(s), number: s.mno, idno: s.idno, phone: s.phone || '', site: '', designation: s.designation, status: staffStatus(s), email: s.email };
  return null;
}
const LV_SOON = 5, kindLbl = k => k === 'Guard' ? 'Security Officer' : k;
const lvIso = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const lvOn = () => db.leaves.filter(l => leaveStatus(l) === 'On leave').sort((a, b) => String(a.end).localeCompare(String(b.end)));
const lvUp = () => db.leaves.filter(l => leaveStatus(l) === 'Upcoming').sort((a, b) => String(a.start).localeCompare(String(b.start)));
const lvBack = () => db.leaves.filter(l => leaveStatus(l) === 'Completed').sort((a, b) => String(b.end).localeCompare(String(a.end)));
function lvTable(heads, rows, cols) {
  return `<div class="dsh-tbl lv-tbl"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${cols}">Nothing to show here.</td></tr>`}</tbody></table></div>`;
}
function leavePage() {
  const v = state.lv || 'home', t = today(), up = lvUp(), on = lvOn(), bk = lvBack(), soon = up.filter(l => dayDiff(t, l.start) <= LV_SOON).length;
  const sec = x => `<div class="dsh-sec">${x}</div>`, back = '<div class="dsh-btns lv-nav"><button type="button" class="dsh-btn" data-lv="home">‹ BACK TO LEAVE DASHBOARD</button><button type="button" class="dsh-btn" data-page="overview">MAIN DASHBOARD</button></div>';
  const common = l => `<td>${esc(l.name)}</td><td>${esc(l.number)}</td><td>${esc(l.type)}</td><td>${esc(kindLbl(l.kind))}</td>`;
  const head = `<div class="dsh-top"><img class="dsh-logo" src="${esc(coLogo())}" alt="${esc(co().name)}"><div class="dsh-mid"><div class="dsh-title">LEAVE DASHBOARD</div><div class="dsh-user">Logged in: ${esc(fullName(user).toUpperCase())} (${esc((user.dept || user.role).toUpperCase())})</div></div><button class="dsh-btn dsh-out" data-act="signout">LOG OUT</button></div>`;
  let body;
  if (v === 'on') body = back + sec('ON LEAVE (' + on.length + ')') + lvTable(['NAME', 'NO.', 'TYPE', 'CATEGORY', 'START', 'END', 'DAYS LEFT', 'BACK ON'], on.map(l => `<tr>${common(l)}<td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${dayDiff(t, l.end) + 1}</td><td>${fmtD(lvIso(l.end, 1))}</td></tr>`), 8);
  else if (v === 'up') body = back + sec('UPCOMING LEAVE (' + up.length + ')') + (soon ? `<p class="lv-alert">${soon} leave${soon === 1 ? '' : 's'} starting within ${LV_SOON} days</p>` : '') +
    lvTable(['STARTS IN (DAYS)', 'NAME', 'NO.', 'TYPE', 'CATEGORY', 'START', 'END', 'DAYS'], up.map(l => { const n = dayDiff(t, l.start), hot = n <= LV_SOON; return `<tr class="${hot ? 'lv-soon' : ''}"><td class="${hot ? 'lv-red' : ''}">${n}</td>${common(l)}<td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${leaveDays(l)}</td></tr>`; }), 8);
  else if (v === 'back') body = back + sec('BACK FROM LEAVE (' + bk.length + ')') + lvTable(['NAME', 'NO.', 'TYPE', 'CATEGORY', 'START', 'END', 'DAYS', 'BACK ON', 'DAYS SINCE BACK'], bk.map(l => `<tr>${common(l)}<td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${leaveDays(l)}</td><td>${fmtD(lvIso(l.end, 1))}</td><td>${Math.max(0, dayDiff(lvIso(l.end, 1), t))}</td></tr>`), 9);
  else if (v === 'setup') body = back + sec('SET UP LEAVE') + leaveSetup();
  else {
    const card = (k, l, n, extra) => `<button type="button" class="dsh-card dsh-card-btn" data-lv="${k}" aria-label="${l}"><span class="dsh-lbl">${l}</span><div class="dsh-num">${n}</div>${extra || ''}<span class="dsh-open">OPEN ›</span></button>`;
    body = `<div class="dsh-cards lv4">${card('on', 'ON LEAVE', on.length)}${card('up', 'UPCOMING LEAVE', up.length, soon ? `<span class="lv-sub">${soon} within ${LV_SOON} days</span>` : '')}${card('back', 'BACK FROM LEAVE', bk.length)}${card('setup', 'SET UP', '＋')}</div>` +
      `<div class="dsh-btns"><button type="button" class="dsh-btn" data-page="overview">BACK TO DASHBOARD</button></div>` +
      sec('LEAVE STARTING SOON') + lvTable(['STARTS IN (DAYS)', 'NAME', 'NO.', 'TYPE', 'CATEGORY', 'START', 'END', 'DAYS'], up.filter(l => dayDiff(t, l.start) <= LV_SOON).map(l => `<tr class="lv-soon"><td class="lv-red">${dayDiff(t, l.start)}</td>${common(l)}<td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${leaveDays(l)}</td></tr>`), 8);
  }
  return `<div class="dsh">${head}${body}</div>`;
}
function leaveSetup() {
  const names = db.guards.map(g => `<option value="${esc(g.name + ' (' + g.idno + ')')}"></option>`).concat(db.staff.filter(s => s.status !== 'Resigned').map(s => `<option value="${esc(fullName(s) + ' (' + s.mno + ')')}"></option>`)).join('');
  return `<p class="muted">Record leave for Security Officers and management staff. Enter the Security Officer No (or M/No for management) and the details fill in.</p>` +
    `<div class="panel"><form id="leaveForm"><datalist id="lvNames">${names}</datalist><div class="srow srow4 lv-fit">` +
    `<label>Type<span class="selbox"><select name="type" required><option value="">Select…</option>${LEAVE_TYPES.map(t => `<option>${esc(t)}</option>`).join('')}</select></span></label>` +
    `<label>Full name<input id="lvName" list="lvNames" autocomplete="off" placeholder="Type a name or number"></label>` +
    `<label>Security Officer No / M/No<input id="lvNo" name="no" required autocomplete="off"></label>` +
    `<label>ID No<input id="lvId" readonly tabindex="-1"></label><label>Phone<input id="lvPhone" readonly tabindex="-1"></label></div>` +
    `<p class="muted lv-msg" id="lvMsg"></p><div id="lvCard"></div>` +
    `<div class="lv-setup"><button type="button" class="btn primary" data-lact="setup" id="lvSetup">Set up</button></div>` +
    `<div id="lvDates" class="lv-dates" hidden><div class="srow srow5"><label>Start date<input type="date" name="start" value="${today()}"></label><label>End date<input type="date" name="end"></label><div class="sacts"><button type="button" class="btn" data-lact="cancel">Cancel</button><button class="btn primary" type="submit">Save</button></div></div></div></form></div>` +
    `<div class="panel"><div class="toolbar"><input class="search" id="lq" type="search" placeholder="Search leave records" aria-label="Search" value="${esc(state.q.leave || '')}"><span class="muted" id="lcount"></span></div>` +
    `<div class="table-wrap"><table><thead><tr><th>Type</th><th>Name</th><th>Security Officer No / M/No</th><th>ID No</th><th>Phone</th><th>Category</th><th>Site / Designation</th><th>Start</th><th>End</th><th>Days</th><th>Status</th></tr></thead><tbody id="lrows"></tbody></table></div></div>`;
}
function drawLeaves() {
  const q = (state.q.leave || '').toLowerCase(), all = db.leaves;
  const rows = all.filter(l => !q || [l.type, l.name, l.number, l.idno, l.phone, l.kind, l.site, l.designation, l.start, l.end, fmtD(l.start), fmtD(l.end), leaveStatus(l)].some(v => String(v || '').toLowerCase().includes(q))).sort((a, b) => String(b.start).localeCompare(String(a.start)));
  $('#lcount').textContent = rows.length + ' of ' + all.length;
  $('#lrows').innerHTML = rows.length ? rows.map(l => `<tr><td>${esc(l.type)}</td><td>${esc(l.name)}</td><td>${esc(l.number)}</td><td>${esc(l.idno)}</td><td>${esc(l.phone)}</td><td>${esc(kindLbl(l.kind))}</td><td>${esc(l.site || l.designation || '')}</td><td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${leaveDays(l)}</td><td>${pill(leaveStatus(l))}</td></tr>`).join('')
    : `<tr><td class="empty" colspan="11">${all.length ? 'No matches for your search.' : 'No leave recorded yet.'}</td></tr>`;
}
let lvPerson = null;
function lvFill() {
  const no = $('#lvNo').value, p = findPerson(no); lvPerson = p && !p.resigned ? p : null;
  $('#lvName').value = lvPerson ? lvPerson.name : ''; $('#lvId').value = lvPerson ? lvPerson.idno : ''; $('#lvPhone').value = lvPerson ? lvPerson.phone : '';
  $('#lvMsg').textContent = !no.trim() ? '' : !p ? 'No Security Officer or management staff found with that number.' : p.resigned ? p.name + ' has resigned and cannot be given leave.' : '';
  const hist = lvPerson ? db.leaves.filter(l => l.kind === lvPerson.kind && l.refId === lvPerson.refId).sort((a, b) => String(b.start).localeCompare(String(a.start))) : [];
  const row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v ? esc(v) : '—'}</strong></div>`;
  $('#lvCard').innerHTML = lvPerson ? `<div class="lv-card"><h3>Record</h3><div class="dlist">` + row('Category', kindLbl(lvPerson.kind)) + row('Full name', lvPerson.name) + row(lvPerson.kind === 'Guard' ? 'Security Officer No' : 'M/No', lvPerson.number) + row('ID No', lvPerson.idno) + row('Phone', lvPerson.phone) +
    (lvPerson.kind === 'Guard' ? row('Assigned site', lvPerson.site) : row('Designation', lvPerson.designation)) + row('Status', lvPerson.status) + `</div>` +
    `<h3>Leave history</h3>` + (hist.length ? `<div class="dlist">${hist.map(l => `<div class="drow"><span>${esc(l.type)}</span><strong>${fmtD(l.start)} – ${fmtD(l.end)} (${leaveStatus(l)})</strong></div>`).join('')}</div>` : '<p class="muted">No leave on record.</p>') + `</div>` : '';
}
document.addEventListener('input', e => {
  if (e.target.id === 'lq') { state.q.leave = e.target.value; drawLeaves(); }
  else if (e.target.id === 'lvNo') { lvFill(); }
  else if (e.target.id === 'lvName') {
    const v = e.target.value.trim().toLowerCase(), g = db.guards.find(x => (x.name + ' (' + x.idno + ')').toLowerCase() === v), s = db.staff.find(x => x.status !== 'Resigned' && (fullName(x) + ' (' + x.mno + ')').toLowerCase() === v);
    if (g || s) { $('#lvNo').value = g ? g.idno : s.mno; lvFill(); }
  }
});
document.addEventListener('click', e => {
  const v = e.target.closest('[data-lv]');
  if (v) { state.lv = v.dataset.lv; lvPerson = null; render(); window.scrollTo(0, 0); return; }
  const b = e.target.closest('[data-lact]'); if (!b) return;
  if (b.dataset.lact === 'setup') {
    const f = $('#leaveForm');
    if (!f.type.value) return toast('Choose the type of leave first');
    if (!lvPerson) return toast('Enter a valid Security Officer No or M/No first');
    $('#lvDates').hidden = false; f.end.focus();
  } else if (b.dataset.lact === 'cancel') $('#lvDates').hidden = true;
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'leaveForm') return; e.preventDefault();
  const f = e.target; if (!user || !lvPerson) return toast('Enter a valid Security Officer No or M/No first');
  const type = f.type.value, start = f.start.value, end = f.end.value;
  if (!LEAVE_TYPES.includes(type)) return toast('Choose the type of leave');
  if (!start || !end) return toast('Choose a start date and an end date');
  if (end < start) return toast('End date cannot be before the start date');
  if (db.leaves.some(l => l.kind === lvPerson.kind && l.refId === lvPerson.refId && !(end < l.start || start > l.end))) return toast(lvPerson.name + ' already has leave in that period');
  db.leaves.push({ id: uid(), type, kind: lvPerson.kind, refId: lvPerson.refId, name: lvPerson.name, number: lvPerson.number, idno: lvPerson.idno, phone: lvPerson.phone, site: lvPerson.site, designation: lvPerson.designation, email: lvPerson.email || '', start, end, created: new Date().toISOString(), by: user.name });
  save(); lvPerson = null; state.lv = 'home'; render(); toast('Leave saved');
});

/* ---------- Clients: contracts, agreements, renewals, contacts ---------- */
const RENEW_WARN = 30, RENEW_LIST = 90, MAX_FILE = 2200000;
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
function cStatus(c) {
  const t = today();
  if (c.endDate && c.endDate < t) return 'Expired';
  if (c.startDate && c.startDate > t) return 'Upcoming';
  if (c.renewalDeadline && c.renewalDeadline < t) return 'Renewal overdue';
  if (c.renewalDeadline && dayDiff(t, c.renewalDeadline) <= RENEW_WARN) return 'Renewal due';
  return 'Active';
}
const cSites = c => c.siteId ? db.sites.filter(s => s.id === c.siteId) : db.sites.filter(s => s.clientId === c.clientId);
const cNeed = c => cSites(c).reduce((n, s) => n + (Number(s.need) || 0), 0);
const cGuards = c => { const cl = db.clients.find(x => x.id === c.clientId); return cl ? (cl.guardIds || []).map(id => db.guards.find(g => g.id === id)).filter(g => g && g.status !== 'Terminated') : []; };
const cSiteLabel = c => c.siteId ? nameOf('sites', c.siteId) : 'All client sites';
const dueText = d => { const n = dayDiff(today(), d); return n === 0 ? 'today' : n > 0 ? 'in ' + n + ' day' + (n === 1 ? '' : 's') : 'overdue by ' + (-n) + ' day' + (n === -1 ? '' : 's'); };
const mailLink = v => v ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : '—';
const telLink = v => v ? `<a href="tel:${esc(String(v).replace(/[^\d+]/g, ''))}">${esc(v)}</a>` : '—';
function dataBlob(d) {
  const i = d.indexOf(','), semi = d.indexOf(';'), mime = d.slice(5, semi > 0 && semi < i ? semi : i) || 'application/octet-stream', bin = atob(d.slice(i + 1)), a = new Uint8Array(bin.length);
  for (let j = 0; j < bin.length; j++) a[j] = bin.charCodeAt(j);
  return new Blob([a], { type: mime });
}
function cFile(id, dl) {
  const c = db.contracts.find(x => x.id === id); if (!c || !c.file) return toast('No signed agreement uploaded for this contract');
  try {
    const u = URL.createObjectURL(dataBlob(c.file.data));
    if (dl) { const a = document.createElement('a'); a.href = u; a.download = c.file.name; document.body.appendChild(a); a.click(); a.remove(); }
    else if (!window.open(u, '_blank')) toast('Your browser blocked the new tab. Use Download instead.');
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  } catch (x) { toast('Could not open the agreement file'); }
}
function readAgreement(file, cb) {
  if (!(/^(application\/pdf|image\/)/.test(file.type) || /\.(pdf|docx?|jpe?g|png|webp)$/i.test(file.name))) return toast('Upload a PDF, a Word file or a photo/scan (JPG, PNG)');
  const fin = (d, type, name) => { if (d.length > MAX_FILE) return toast('That file is too large (about 1.5 MB maximum). Compress it or use a smaller scan'); cb({ name, type, size: file.size, data: d, at: new Date().toISOString() }); };
  const r = new FileReader();
  if (/^image\//.test(file.type)) {
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
      fin(cv.toDataURL('image/jpeg', .8), 'image/jpeg', file.name.replace(/\.[^.]+$/, '') + '.jpg'); };
      im.onerror = () => toast('That image could not be read'); im.src = r.result; };
  } else r.onload = () => fin(r.result, file.type || 'application/octet-stream', file.name);
  r.onerror = () => toast('That file could not be read');
  r.readAsDataURL(file);
}
function clientsPage() {
  const t = today(), cs = db.contracts, n = f => cs.filter(f).length, stat = (b, l, al) => `<div class="stat${al ? ' alert' : ''}"><b>${b}</b><strong>${l}</strong></div>`;
  const due = cs.filter(c => c.endDate >= t && c.renewalDeadline && dayDiff(t, c.renewalDeadline) <= RENEW_LIST).sort((a, b) => a.renewalDeadline.localeCompare(b.renewalDeadline));
  const dueRows = due.map(c => { const s = cStatus(c); return `<tr><td>${esc(nameOf('clients', c.clientId))}</td><td>${esc(c.number)}</td><td>${fmtD(c.renewalDeadline)}</td><td>${pill(s === 'Active' ? 'Active' : s)} <small class="muted">${esc(dueText(c.renewalDeadline))}</small></td><td>${fmtD(c.endDate)}</td><td class="acts">${can('edit') ? `<button class="btn sm primary" data-cact="crenew" data-id="${c.id}">Renew</button>` : ''}</td></tr>`; }).join('');
  return head('clients', (can('edit') ? '<button class="btn" data-cact="ccsv">Export CSV</button>' : '') + (can('add') ? '<button class="btn" data-act="add" data-k="clients">+ Add client</button><button class="btn primary" data-cact="cadd">+ Register contract</button>' : '')) +
    `<div class="stats">${stat(cs.length, 'Contracts')}${stat(n(c => c.startDate <= t && c.endDate >= t), 'Active contracts')}${stat(n(c => ['Renewal due', 'Renewal overdue'].includes(cStatus(c))), 'Renewals due', 1)}${stat(n(c => c.endDate < t), 'Expired')}</div>` +
    `<section class="panel"><div class="panel-head"><h2>Renewal deadlines</h2><span class="muted">Next ${RENEW_LIST} days and overdue</span></div><div class="table-wrap"><table><thead><tr><th>Client</th><th>Contract no</th><th>Renewal deadline</th><th>Status</th><th>Expiry</th><th></th></tr></thead><tbody>${dueRows || '<tr><td class="empty" colspan="6">No renewal deadlines in the next ' + RENEW_LIST + ' days.</td></tr>'}</tbody></table></div></section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Client contracts</h2></div><div class="toolbar"><input class="search" id="cq" type="search" placeholder="Search contracts and clients" aria-label="Search" value="${esc(state.q.clients || '')}"><span class="muted" id="ccount"></span></div><div class="table-wrap"><table><thead><tr><th>Client</th><th>Contract no</th><th>Site</th><th>Commencement</th><th>Expiry</th><th>Renewal deadline</th><th>Security Officers assigned</th><th>Signed agreement</th><th>Status</th><th></th></tr></thead><tbody id="crows"></tbody></table></div></section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Clients, assignments and Security Officers</h2></div><div class="table-wrap"><table><thead><tr><th>Client</th><th>Assignment</th><th>Area</th><th>Security Officers assigned</th><th>Phone</th><th>Email</th><th>Address</th><th>Contracts</th><th></th></tr></thead><tbody id="clrows"></tbody></table></div></section>`;
}
function drawClients() {
  const q = (state.q.clients || '').toLowerCase(), has = v => String(v || '').toLowerCase().includes(q);
  const cs = db.contracts.filter(c => !q || [nameOf('clients', c.clientId), c.number, cSiteLabel(c), cStatus(c), c.startDate, fmtD(c.startDate), c.endDate, fmtD(c.endDate), c.renewalDeadline, fmtD(c.renewalDeadline), c.notes, c.file && c.file.name].some(has))
    .sort((a, b) => String(a.endDate).localeCompare(String(b.endDate)));
  $('#ccount').textContent = cs.length + ' of ' + db.contracts.length;
  $('#crows').innerHTML = cs.length ? cs.map(c => {
    const g = cGuards(c).length, need = cNeed(c);
    return `<tr><td>${esc(nameOf('clients', c.clientId))}</td><td>${esc(c.number)}</td><td>${esc(cSiteLabel(c))}</td><td>${fmtD(c.startDate)}</td><td>${fmtD(c.endDate)}</td><td>${fmtD(c.renewalDeadline)}</td><td><strong>${g}</strong>${need ? ` <small class="muted">of ${need} required</small>` : ''}</td>` +
      `<td>${c.file ? `<button class="btn sm" data-cact="cfile" data-id="${c.id}">View</button>` : '<span class="muted">Not uploaded</span>'}</td><td>${pill(cStatus(c))}</td>` +
      `<td class="acts"><button class="btn sm" data-cact="cview" data-id="${c.id}">Details</button> ${can('edit') ? `<button class="btn sm" data-cact="cedit" data-id="${c.id}">Edit</button> <button class="btn sm" data-cact="crenew" data-id="${c.id}">Renew</button> ` : ''}${can('delete') ? `<button class="btn sm danger" data-cact="cdel" data-id="${c.id}">Delete</button>` : ''}</td></tr>`;
  }).join('') : `<tr><td class="empty" colspan="10">${db.contracts.length ? 'No matches for your search.' : 'No contracts yet.' + (can('add') ? ' Use “Register contract” to add the first one.' : '')}</td></tr>`;
  const cl = db.clients.filter(c => !q || [c.name, c.assignment, c.areaId ? areaName(c.areaId) : '', c.phone, c.email, c.address].concat((c.guardIds || []).map(id => nameOf('guards', id))).some(has)).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  $('#clrows').innerHTML = cl.length ? cl.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.assignment || '—')}</td><td>${esc(c.areaId ? areaName(c.areaId) : '—')}</td><td>${(c.guardIds || []).length ? ['Day', 'Night'].map(sh => { const a = (sh === 'Day' ? c.dayGuardIds : c.nightGuardIds) || []; return a.length ? '<strong>' + sh + ' (' + a.length + ')</strong><br><small class="muted">' + esc(a.map(id => nameOf('guards', id)).join(', ')) + '</small>' : ''; }).filter(Boolean).join('<br>') : '—'}</td><td>${telLink(c.phone)}</td><td>${mailLink(c.email)}</td><td>${esc(c.address || '—')}</td><td>${db.contracts.filter(x => x.clientId === c.id).length}</td>` +
    `<td class="acts">${can('edit') ? `<button class="btn sm" data-act="edit" data-k="clients" data-id="${c.id}">Edit</button> ` : ''}${can('delete') ? `<button class="btn sm danger" data-act="del" data-k="clients" data-id="${c.id}">Delete</button>` : ''}</td></tr>`).join('')
    : `<tr><td class="empty" colspan="9">${db.clients.length ? 'No matches for your search.' : 'No clients yet.' + (can('add') ? ' Use “Add client” to enter the first one.' : '')}</td></tr>`;
}
function siteOpts(clientId, sel) {
  return '<option value="">All sites of this client</option>' + db.sites.filter(s => s.clientId === clientId).map(s => `<option value="${s.id}"${s.id === sel ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
}
function contractForm(id, renew) {
  const c = id ? db.contracts.find(x => x.id === id) : null;
  if (id && !c) return;
  if (!can(c ? 'edit' : 'add')) return;
  if (!db.clients.length) return toast('Add the client first (Add client), then register the contract');
  state.edit = { k: 'contracts', id: id || '', renew: !!renew }; state.pendFile = null;
  const v = k => esc(c && c[k] != null ? c[k] : ''), file = c && c.file;
  const fileBox = lbl => `<label>${lbl}<input type="file" id="cFile" accept=".pdf,.doc,.docx,image/*"><small class="muted" id="cFileName">${file ? 'Current file: ' + esc(file.name) + '. Choose a file to replace it.' : 'PDF, Word file or photo of the signed agreement (about 1.5 MB maximum).'}</small></label>`;
  if (renew) {
    $('#modalForm').innerHTML = `<h2>Renew contract</h2><p class="muted">${esc(nameOf('clients', c.clientId))}, contract ${esc(c.number)}. Currently expires ${fmtD(c.endDate)}.</p>` +
      calField('New expiry date *', 'endDate', '', { min: addDays(c.endDate, 1) }) +
      calField('New renewal deadline *', 'renewalDeadline', '', { maxFrom: 'endDate' }) +
      fileBox('Renewed signed agreement (optional)') + `<label>Renewal notes<textarea name="notes" rows="2"></textarea></label>` +
      `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Save renewal</button></div>`;
  } else {
    $('#modalForm').innerHTML = `<h2>${c ? 'Edit contract' : 'Register client contract'}</h2>` +
      `<label>Client *<select name="clientId" required><option value="">Select…</option>${db.clients.map(x => `<option value="${x.id}"${c && c.clientId === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` +
      `<label>Contract number *<input name="number" required value="${v('number')}" autocomplete="off"></label>` +
      `<label>Site covered<select name="siteId">${siteOpts(c ? c.clientId : '', c ? c.siteId : '')}</select></label>` +
      calField('Commencement date *', 'startDate', c ? c.startDate : '') +
      calField('Expiry date *', 'endDate', c ? c.endDate : '', { minFrom: 'startDate' }) +
      calField('Renewal deadline *', 'renewalDeadline', c ? c.renewalDeadline : '', { minFrom: 'startDate', maxFrom: 'endDate', hint: '<small class="muted">Fills in 30 days before expiry. Change it if the contract needs more notice.</small>' }) +
      fileBox('Signed agreement') + (file ? '<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="rmFile" value="1" style="width:auto"> Remove the current signed agreement</label>' : '') +
      `<label>Notes<textarea name="notes" rows="2">${v('notes')}</textarea></label>` +
      `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">${c ? 'Save contract' : 'Register contract'}</button></div>`;
  }
  $('#modal').hidden = false;
  const first = $('#modalForm select,#modalForm input'); if (first) first.focus();
}
function saveContract(form) {
  const { id, renew } = state.edit, f = form.elements, g = n => f[n] ? String(f[n].value || '').trim() : '', c = id ? db.contracts.find(x => x.id === id) : null, t = new Date().toISOString();
  if (id && !c) return closeModal();
  const old = c ? JSON.parse(JSON.stringify(c)) : null;
  let msg;
  if (renew) {
    const end = g('endDate'), dl = g('renewalDeadline');
    if (!end) return toast('Enter the new expiry date');
    if (end <= c.endDate) return toast('The new expiry date must be after the current one (' + fmtD(c.endDate) + ')');
    if (end < today()) return toast('The new expiry date is already in the past');
    if (!dl) return toast('Enter the new renewal deadline');
    if (dl > end) return toast('The renewal deadline must be on or before the new expiry date');
    if (dl <= c.renewalDeadline && dl < today()) return toast('The new renewal deadline is already in the past');
    c.history = (c.history || []).concat({ at: t, by: user.name, prevEnd: c.endDate, newEnd: end, note: g('notes') });
    c.endDate = end; c.renewalDeadline = dl; c.renewals = (c.renewals || 0) + 1; c.updated = t; if (state.pendFile) c.file = state.pendFile;
    msg = 'Contract renewed until ' + fmtD(end);
  } else {
    const o = { clientId: g('clientId'), number: g('number'), siteId: g('siteId'), startDate: g('startDate'), endDate: g('endDate'), renewalDeadline: g('renewalDeadline'), notes: g('notes') };
    if (!db.clients.some(x => x.id === o.clientId)) return toast('Choose the client');
    if (!o.number) return toast('Enter the contract number');
    if (db.contracts.some(x => x.id !== id && String(x.number).toLowerCase() === o.number.toLowerCase())) return toast('Contract number ' + o.number + ' is already registered');
    if (!o.startDate) return toast('Enter the commencement date');
    if (!o.endDate) return toast('Enter the expiry date');
    if (o.endDate < o.startDate) return toast('The expiry date cannot be before the commencement date');
    if (!o.renewalDeadline) return toast('Enter the renewal deadline');
    if (o.renewalDeadline < o.startDate || o.renewalDeadline > o.endDate) return toast('The renewal deadline must fall between the commencement and expiry dates');
    if (o.siteId) { const s = db.sites.find(x => x.id === o.siteId); if (!s || s.clientId !== o.clientId) return toast('That site does not belong to the chosen client'); }
    if (state.pendFile) o.file = state.pendFile; else if (f.rmFile && f.rmFile.checked) o.file = null;
    if (c) { Object.assign(c, o, { updated: t }); if (o.file === null) delete c.file; }
    else db.contracts.push(Object.assign({ id: uid(), history: [], renewals: 0, created: t, by: user.name }, o));
    msg = c ? 'Contract updated' : 'Contract registered';
  }
  if (!save()) {
    if (old) db.contracts[db.contracts.findIndex(x => x.id === id)] = old; else db.contracts.pop();
    return toast('Not saved: browser storage is full. Use a smaller agreement file or delete old files.');
  }
  state.pendFile = null; closeModal(); render(); toast(msg);
}
function contractDetails(id) {
  const c = db.contracts.find(x => x.id === id); if (!c) return;
  const row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v == null || v === '' ? '—' : v}</strong></div>`, cl = db.clients.find(x => x.id === c.clientId) || {}, gs = cGuards(c), need = cNeed(c), s = cStatus(c);
  $('#sCard').innerHTML = `<h2>Contract ${esc(c.number)}</h2><div class="dlist">` +
    row('Client', esc(cl.name)) + row('Status', pill(s)) + row('Site covered', esc(cSiteLabel(c))) + row('Commencement date', fmtD(c.startDate)) + row('Expiry date', fmtD(c.endDate)) +
    row('Renewal deadline', fmtD(c.renewalDeadline) + (c.endDate >= today() && c.renewalDeadline ? ' <small class="muted">(' + esc(dueText(c.renewalDeadline)) + ')</small>' : '')) +
    row('Security Officers assigned', gs.length + (need ? ' of ' + need + ' required' : '')) + (gs.length ? row('Security Officers', esc(gs.map(g => g.name).join(', '))) : '') +
    row('Signed agreement', c.file ? esc(c.file.name) + '<br><button type="button" class="btn sm" data-cact="cfile" data-id="' + c.id + '">Open</button> <button type="button" class="btn sm" data-cact="cdl" data-id="' + c.id + '">Download</button>' : 'Not uploaded') +
    row('Times renewed', c.renewals || 0) + row('Notes', esc(c.notes)) + `</div>` +
    `<h3 style="font-size:14px;margin-top:6px">Client information</h3><div class="dlist">${row('Assignment', esc(cl.assignment))}${row('Area', esc(cl.areaId ? areaName(cl.areaId) : ''))}${row('Phone', telLink(cl.phone))}${row('Email', mailLink(cl.email))}${row('Address', esc(cl.address))}</div>` +
    ((c.history || []).length ? `<h3 style="font-size:14px;margin-top:6px">Renewal history</h3><div class="dlist">${c.history.slice().reverse().map(h => `<div class="drow"><span>${esc(new Date(h.at).toLocaleDateString('en-GB'))} by ${esc(h.by)}</span><strong>${fmtD(h.prevEnd)} → ${fmtD(h.newEnd)}${h.note ? '<br><small class="muted">' + esc(h.note) + '</small>' : ''}</strong></div>`).join('')}</div>` : '') +
    `<div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button>${can('edit') ? `<button type="button" class="btn" data-cact="cedit" data-id="${c.id}">Edit</button><button type="button" class="btn primary" data-cact="crenew" data-id="${c.id}">Renew</button>` : ''}</div>`;
  $('#sModal').hidden = false;
}
function ccsv() {
  const rows = [['Client', 'Contract no', 'Site', 'Commencement date', 'Expiry date', 'Renewal deadline', 'Security Officers assigned', 'Security Officers required', 'Status', 'Signed agreement', 'Times renewed', 'Assignment', 'Area', 'Phone', 'Email', 'Notes']]
    .concat(db.contracts.map(c => { const cl = db.clients.find(x => x.id === c.clientId) || {}; return [cl.name, c.number, cSiteLabel(c), c.startDate, c.endDate, c.renewalDeadline, cGuards(c).length, cNeed(c), cStatus(c), c.file ? c.file.name : '', c.renewals || 0, cl.assignment, cl.areaId ? areaName(cl.areaId) : '', cl.phone, cl.email, c.notes]; }));
  download(`crest-contracts-${today()}.csv`, rows.map(r => r.map(x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(',')).join('\n'), 'text/csv');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cact]'); if (!b || !user) return;
  const a = b.dataset.cact, id = b.dataset.id;
  if (a === 'cadd') contractForm();
  else if (a === 'cedit') { $('#sModal').hidden = true; contractForm(id); }
  else if (a === 'crenew') { $('#sModal').hidden = true; contractForm(id, true); }
  else if (a === 'cview') contractDetails(id);
  else if (a === 'cfile') cFile(id, false);
  else if (a === 'cdl') cFile(id, true);
  else if (a === 'ccsv') ccsv();
  else if (a === 'cdel') {
    const c = db.contracts.find(x => x.id === id); if (!c || !can('delete')) return;
    if (confirm('Delete contract ' + c.number + ' for ' + nameOf('clients', c.clientId) + '? The signed agreement stored with it is deleted too. This cannot be undone.')) { db.contracts = db.contracts.filter(x => x.id !== id); save(); render(); toast('Contract deleted'); }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'cq') { state.q.clients = e.target.value; drawClients(); } });
document.addEventListener('change', e => {
  if (!state.edit || state.edit.k !== 'contracts') return;
  const f = $('#modalForm').elements, n = e.target.name;
  if (e.target.id === 'cFile') { const fl = e.target.files[0]; if (fl) readAgreement(fl, d => { state.pendFile = d; $('#cFileName').textContent = 'Ready to save: ' + d.name; }); e.target.value = ''; }
  else if (n === 'clientId') f.siteId.innerHTML = siteOpts(e.target.value, '');
  else if (n === 'renewalDeadline') e.target.dataset.manual = '1';
  else if (n === 'endDate' && !state.edit.renew && f.renewalDeadline && (!f.renewalDeadline.value || !f.renewalDeadline.dataset.manual) && e.target.value) {
    let d = addDays(e.target.value, -30); if (f.startDate.value && d < f.startDate.value) d = f.startDate.value; f.renewalDeadline.value = d; calSync(f.renewalDeadline);
  }
});

/* ---------- Client assignments, Security Officers and assignment history ---------- */
const curRec = gid => db.gassign.filter(r => r.guardId === gid && !r.to).sort((a, b) => String(b.from).localeCompare(String(a.from)))[0] || null;
const curText = gid => { const r = curRec(gid); return r ? r.assignment + ' (' + r.clientName + ')' : ''; };
const gHist = gid => db.gassign.filter(r => r.guardId === gid).sort((a, b) => String(b.from).localeCompare(String(a.from)) || (a.to ? 0 : -1));
const gHistText = gid => gHist(gid).map(r => [r.assignment, r.clientName, r.areaName].join(' ')).join(' ').toLowerCase();
const closeRec = (gid, cid) => db.gassign.forEach(r => { if (r.guardId === gid && r.clientId === cid && !r.to) r.to = today(); });
const supOfArea = id => db.staff.filter(s => s.areaId === id && s.status !== 'Resigned');
function histItems(gid) {
  const h = gHist(gid);
  return h.length ? `<div class="dlist">${h.map(r => `<div class="drow"><span>${esc(r.assignment)}<br><small>${esc(r.clientName)}${r.shift ? ' · ' + r.shift + ' shift' : ''}${r.areaName && r.areaName !== '—' ? ' · ' + esc(r.areaName) : ''}</small></span><strong>${fmtD(r.from)} – ${r.to ? fmtD(r.to) : 'Present'}${r.to ? '' : '<br>' + pill('Current')}</strong></div>`).join('')}</div>` : '<p class="muted">No client assignment recorded yet.</p>';
}
function guardDetails(id) {
  const g = db.guards.find(x => x.id === id); if (!g) return;
  const row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v == null || v === '' ? '—' : v}</strong></div>`, r = curRec(id), cl = r ? db.clients.find(x => x.id === r.clientId) : null;
  const sups = cl && cl.areaId ? supOfArea(cl.areaId).map(s => fullName(s) + (s.shift ? ' (' + s.shift + ')' : '')) : [];
  const card = (t, body) => `<section class="gp-card"><h3>${t}</h3><div class="dlist">${body}</div></section>`, cs = gcState(g);
  const ini = String(g.name || '?').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  $('#sCard').innerHTML = `<div class="gp-head"><div class="gp-av">${esc(ini)}</div><div class="gp-id"><h2>${esc(g.name)}</h2><div class="muted">${esc(g.idno)} · ${esc(g.designation || 'Security Officer')} · ${esc(guardKind(g))}</div></div><div class="gp-pills">${pill(g.status)}${g.conduct ? ` <span class="pill ${g.conduct === 'Active' ? 'success' : 'danger'}">Conduct: ${esc(g.conduct)}</span>` : ''}</div></div>` +
    `<div class="gp-grid">` +
    card('Personal and statutory', row('Security Officer number', esc(g.idno)) + row('Phone', telLink(g.phone)) + row('Designation', esc(g.designation || 'Security Officer')) + row('Security Officer type', esc(guardKind(g))) + row('NSSF no', esc(g.nssf)) + row('SHIF no', esc(g.shif)) + row('KRA PIN', esc(g.kra))) +
    card('Employment', row('Date of enlistment', g.enlisted ? fmtD(g.enlisted) : '') + row('Total service', g.enlisted ? esc(svcText(g.enlisted)) : '') + row('Contract start', g.cStart ? fmtD(g.cStart) : '') + row('Contract end', g.cEnd ? fmtD(g.cEnd) : '') + row('Contract status', `<span class="pill ${cs.c}">${esc(cs.t)}</span>`) + row('Good conduct', esc(g.conduct)) + row('Status', pill(g.status))) +
    card('Current assignment', row('Assignment', r ? esc(r.assignment) : (g.siteId ? esc(nameOf('sites', g.siteId)) + ' <small class="muted">(site)</small>' : 'None')) + row('Client', r ? esc(r.clientName) : '') + row('Shift', esc(shiftOf(id))) + row('Last shift change', shiftLog(id)[0] ? fmtD(shiftLog(id)[0].date) + ' <small class="muted">(' + esc(shiftLog(id)[0].from) + ' → ' + esc(shiftLog(id)[0].to) + ')</small>' : '') + row('Area', r ? esc(r.areaName) : '') + row('Area supervisor', sups.length ? esc(sups.join(', ')) : '') + row('On this assignment since', r ? fmtD(r.from) : '')) +
    `<section class="gp-card">${uniformBlock(g.idno)}</section><section class="gp-card"><h3>All assignments</h3>${histItems(id)}</section><section class="gp-card">${shiftHistHtml(id)}</section></div>` +
    `<div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button>${can('edit') ? `<button type="button" class="btn primary" data-cact="ghr" data-id="${g.id}">Edit HR details</button>` : ''}</div>`;
  $('#sModal').hidden = false;
}
function guardHistPanels(rows) {
  return rows.map(g => `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Assignments: ${esc(g.name)} (${esc(g.idno)})</h2></div>${histItems(g.id)}</section>`).join('');
}
function guardBox(shift, c, sel) {
  const sfx = shift === 'Day' ? 'D' : 'N', items = db.guards.filter(g => { if (g.status === 'Terminated' && !sel.has(g.id)) return false; const r = curRec(g.id); return !r || (r.shift || 'Day') === shift; })
    .sort((a, b) => String(a.name).localeCompare(String(b.name))).map(g => {
      const r = curRec(g.id), here = r && c && r.clientId === c.id, hint = r && !here ? ' <small class="muted">· now at ' + esc(r.assignment) + '</small>' : '';
      return `<label class="cg-item" data-t="${esc((g.name + ' ' + g.idno).toLowerCase())}" style="display:flex;gap:8px;align-items:center;font-weight:400;padding:5px 0"><input type="checkbox" name="gid${sfx}" value="${g.id}" style="width:auto"${sel.has(g.id) ? ' checked' : ''}><span>${esc(g.name)} (${esc(g.idno)})${hint}<small class="muted cg-note"></small></span></label>`;
    }).join('');
  return `<div class="gbwrap"><label>${shift} shift Security Officers<input type="search" id="cgq${sfx}" data-box="cgbox${sfx}" placeholder="Search ${shift.toLowerCase()} shift Security Officers" autocomplete="off"></label>` +
    `<div style="max-height:180px;overflow:auto;border:1px solid #cfd7e4;padding:2px 10px;background:#fff" id="cgbox${sfx}">${items || '<p class="muted">No Security Officers available for the ' + shift.toLowerCase() + ' shift.</p>'}</div><small class="muted" id="cgcount${sfx}"></small></div>`;
}
function syncShiftBoxes() {
  const ch = s => new Set([...document.querySelectorAll('#cgbox' + s + ' input:checked')].map(i => i.value));
  [['D', 'N', 'night'], ['N', 'D', 'day']].forEach(([a, b, other]) => {
    const o = ch(b);
    document.querySelectorAll('#cgbox' + a + ' input').forEach(i => { const off = o.has(i.value), l = i.closest('label'); i.disabled = off; l.style.opacity = off ? .45 : 1; l.querySelector('.cg-note').textContent = off ? ' · chosen for ' + other + ' shift' : ''; });
  });
  ['D', 'N'].forEach(s => { const el = $('#cgcount' + s); if (el) el.textContent = ch(s).size + ' selected'; });
}
function clientForm(id) {
  const c = id ? db.clients.find(x => x.id === id) : null;
  if (id && !c) return;
  if (!can(c ? 'edit' : 'add')) return;
  state.edit = { k: 'clients', id: id || '' };
  const names = c ? (c.names && c.names.length ? c.names : [c.name]) : [''], selD = new Set(c ? c.dayGuardIds || [] : []), selN = new Set(c ? c.nightGuardIds || [] : []);
  const rowN = (v, first) => first ? `<label>Client name *<input name="cname" required maxlength="80" value="${esc(v)}" autocomplete="off"></label>` : `<div class="cn-row" style="display:flex;gap:6px"><input name="cname" maxlength="80" value="${esc(v)}" placeholder="Another client name" autocomplete="off" style="flex:1"><button type="button" class="btn sm" data-cact="cnrm" aria-label="Remove this client name">×</button></div>`;
  $('#modalForm').innerHTML = `<h2>${c ? 'Edit client' : 'Add client'}</h2><div id="cnames">${names.map((n, i) => rowN(n, i === 0)).join('')}</div><div><button type="button" class="btn sm" data-cact="cnadd">+ Add another client</button></div>` +
    `<label>Assignment *<input name="assignment" required maxlength="100" value="${esc(c ? c.assignment || '' : '')}" autocomplete="off" placeholder="e.g. Main gate and perimeter"></label>` +
    `<label>Phone<input name="phone" type="tel" value="${esc(c ? c.phone || '' : '')}" autocomplete="off"></label>` +
    `<label>Email<input name="email" type="email" value="${esc(c ? c.email || '' : '')}" autocomplete="off"></label>` +
    `<label>Address<textarea name="address" rows="2">${esc(c ? c.address || '' : '')}</textarea></label>` +
    `<label>Area where the assignment is *<span class="selbox"><select name="areaId" required><option value="">${db.areas.length ? 'Select area…' : 'No areas yet. Add them under Area first'}</option>${db.areas.map(a => `<option value="${a.id}"${c && c.areaId === a.id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select></span></label>` +
    guardBox('Day', c, selD) + guardBox('Night', c, selN) +
    `<label>Reason for the Security Officer changes<textarea name="reason" rows="2" maxlength="400" placeholder="Why are Security Officers being added, removed or moved? Required when the Security Officer list changes."></textarea></label>` +
    `<small class="muted">A Security Officer can be on one shift of one assignment. Security Officers already on a day shift are listed only under Day shift, and night Security Officers only under Night shift. To change a Security Officer's shift, remove him from his current assignment first.</small>` +
    `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Save client</button></div>`;
  $('#modal').hidden = false; syncShiftBoxes(); $('#modalForm input').focus();
}
function saveClient(form) {
  const { id } = state.edit, fd = new FormData(form), g = n => String(fd.get(n) || '').trim(), c = id ? db.clients.find(x => x.id === id) : null;
  if (id && !c) return closeModal();
  const names = [...new Set(fd.getAll('cname').map(s => String(s).trim()).filter(Boolean))];
  if (!names.length) return toast('Enter the client name');
  const low = names.map(n => n.toLowerCase()), clash = db.clients.find(x => x.id !== id && (x.names && x.names.length ? x.names : [x.name]).some(n => low.includes(String(n).toLowerCase())));
  if (clash) return toast('A client named ' + clash.name + ' is already registered');
  if (!g('assignment')) return toast('Enter the assignment');
  if (!db.areas.length) return toast('Add the areas under Area first');
  if (!db.areas.some(a => a.id === g('areaId'))) return toast('Choose the area where the assignment is');
  const ok = x => db.guards.some(y => y.id === x), dayIds = [...new Set(fd.getAll('gidD').map(String))].filter(ok), nightIds = [...new Set(fd.getAll('gidN').map(String))].filter(ok);
  const both = dayIds.find(x => nightIds.includes(x)); if (both) return toast(nameOf('guards', both) + ' cannot be on both the day shift and the night shift');
  for (const [sh, ids] of [['Day', dayIds], ['Night', nightIds]]) { const bad = ids.find(x => { const r = curRec(x); return r && (r.shift || 'Day') !== sh; }); if (bad) return toast(nameOf('guards', bad) + ' is on the ' + (sh === 'Day' ? 'night' : 'day') + ' shift. Remove him from that assignment first to change his shift.'); }
  const gids = dayIds.concat(nightIds), snap = JSON.stringify({ clients: db.clients, gassign: db.gassign, asgLog: db.asgLog }), t = new Date().toISOString(), moved = [];
  const rec = c || { id: uid(), created: t, by: user.name, guardIds: [] }, prev = rec.guardIds || [], reason = g('reason');
  const addedIds = gids.filter(x => !prev.includes(x)), removedIds = prev.filter(x => !gids.includes(x)), movedAny = addedIds.some(x => { const cu = curRec(x); return cu && cu.clientId !== rec.id; });
  if ((removedIds.length || movedAny || (c && addedIds.length)) && !reason) return toast('Enter the reason for the Security Officer changes (why are Security Officers added, removed or moved?)');
  Object.assign(rec, { names, name: names.join(' / '), assignment: g('assignment'), phone: g('phone'), email: g('email'), address: g('address'), areaId: g('areaId'), guardIds: gids, dayGuardIds: dayIds, nightGuardIds: nightIds, updated: t });
  if (!c) db.clients.push(rec);
  prev.filter(x => !gids.includes(x)).forEach(gid => { db.asgLog.push({ id: uid(), at: t, date: today(), guardId: gid, guardName: nameOf('guards', gid), type: 'Removed', from: rec.assignment + ' (' + rec.name + ')', to: 'Unassigned', shift: '', reason, by: user.name }); closeRec(gid, rec.id); });
  gids.filter(x => !prev.includes(x)).forEach(gid => {
    const cur = curRec(gid), mv = cur && cur.clientId !== rec.id;
    db.asgLog.push({ id: uid(), at: t, date: today(), guardId: gid, guardName: nameOf('guards', gid), type: mv ? 'Moved' : 'Assigned', from: mv ? cur.assignment + ' (' + cur.clientName + ')' : 'Unassigned', to: rec.assignment + ' (' + rec.name + ')', shift: nightIds.includes(gid) ? 'Night' : 'Day', reason, by: user.name });
    if (cur && cur.clientId !== rec.id) { closeRec(gid, cur.clientId); const oc = db.clients.find(x => x.id === cur.clientId); if (oc) ['guardIds', 'dayGuardIds', 'nightGuardIds'].forEach(k => { oc[k] = (oc[k] || []).filter(x => x !== gid); }); moved.push(nameOf('guards', gid)); }
    if (!db.gassign.some(r => r.guardId === gid && r.clientId === rec.id && !r.to)) db.gassign.push({ id: uid(), guardId: gid, clientId: rec.id, clientName: rec.name, assignment: rec.assignment, areaName: areaName(rec.areaId), shift: nightIds.includes(gid) ? 'Night' : 'Day', from: today(), to: '', by: user.name });
  });
  db.gassign.forEach(r => { if (r.clientId === rec.id && !r.to) { r.clientName = rec.name; r.assignment = rec.assignment; r.areaName = areaName(rec.areaId); } });
  if (!save()) { const o = JSON.parse(snap); db.clients = o.clients; db.gassign = o.gassign; db.asgLog = o.asgLog; return toast('Not saved: browser storage is full.'); }
  closeModal(); render(); toast((c ? 'Client updated' : 'Client added') + (moved.length ? '. Moved from their previous assignment: ' + moved.join(', ') : ''));
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cact]'); if (!b || !user) return;
  const a = b.dataset.cact;
  if (a === 'cnadd') { const d = document.createElement('div'); d.innerHTML = '<div class="cn-row" style="display:flex;gap:6px"><input name="cname" maxlength="80" placeholder="Another client name" autocomplete="off" style="flex:1"><button type="button" class="btn sm" data-cact="cnrm" aria-label="Remove this client name">×</button></div>'; $('#cnames').appendChild(d.firstChild); $('#cnames').lastChild.querySelector('input').focus(); }
  else if (a === 'cnrm') b.closest('.cn-row').remove();
  else if (a === 'gdet') guardDetails(b.dataset.id);
});
document.addEventListener('input', e => {
  if (!e.target.dataset || !e.target.dataset.box) return;
  const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('#' + e.target.dataset.box + ' .cg-item').forEach(l => { l.hidden = !!q && !l.dataset.t.includes(q); });
});
document.addEventListener('change', e => { if (e.target.name === 'gidD' || e.target.name === 'gidN') syncShiftBoxes(); });

/* ---------- Shift dashboard (Day and Night lists, change shift, shift history) ---------- */
const shiftOf = gid => { const r = curRec(gid); if (r) return r.shift || 'Day'; const d = permDep(gid); if (d && d.shift) return d.shift; const g = db.guards.find(x => x.id === gid); return g && g.shift ? g.shift : 'Day'; };
const shiftLog = gid => ((db.guards.find(x => x.id === gid) || {}).shiftLog || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
const shiftSince = gid => { const l = shiftLog(gid)[0], r = curRec(gid); if (l && l.to === shiftOf(gid)) return l.date; return r ? r.from : ''; };
const shiftGuards = () => db.guards.filter(g => g.status !== 'Terminated').sort((a, b) => String(a.name).localeCompare(String(b.name)));
const gMatch = (g, q) => !q || [g.name, g.idno, g.phone, curText(g.id)].join(' ').toLowerCase().includes(q);
function shiftBand(s) {
  return `<section class="panel sh-band ${s.toLowerCase()}" style="margin-bottom:14px"><div class="panel-head"><h2>${s.toUpperCase()} SHIFT</h2><span class="pill ${s === 'Day' ? 'warning' : 'info'}" id="shn${s}"></span></div>` +
    `<div class="table-wrap"><table><thead><tr><th>Security Officer</th><th>Security Officer no</th><th>Current assignment</th><th>Status</th><th>On this shift since</th></tr></thead><tbody id="shb${s}"></tbody></table></div></section>`;
}
function shiftPage() { return shiftDash(); }
function shiftLayer() {
  if (!can('edit')) return;
  $('#sCard').innerHTML = `<h2>Change shift</h2><p class="muted">Search the Security Officer, then press Change shift. He moves from Day to Night (or Night to Day) and the change is saved on his details with the date.</p>` +
    `<input class="search" id="csq" type="search" placeholder="Search Security Officer by name, number or assignment" aria-label="Search Security Officers" autocomplete="off" style="width:100%"><div id="cslist" class="cs-list"></div>` +
    `<div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button></div>`;
  $('#sModal').hidden = false; drawChangeList(); $('#csq').focus();
}
function drawChangeList() {
  const box = $('#cslist'); if (!box) return;
  const q = ($('#csq').value || '').trim().toLowerCase(), gs = shiftGuards().filter(g => gMatch(g, q)), top = box.scrollTop;
  box.innerHTML = gs.length ? gs.map(g => {
    const s = shiftOf(g.id), o = s === 'Day' ? 'Night' : 'Day', cur = curText(g.id);
    return `<div class="cs-row"><div class="grow"><strong>${esc(g.name)}</strong><small class="muted">${esc(g.idno)}${cur ? ' · ' + esc(cur) : ''}</small></div><span class="pill ${s === 'Day' ? 'warning' : 'info'}">${s}</span><button type="button" class="btn sm primary" data-shact="do" data-id="${g.id}" title="Move to ${o} shift">Change shift</button></div>`;
  }).join('') : '<p class="empty">No Security Officers match your search.</p>';
  box.scrollTop = top;
}
function changeShift(gid, reason) {
  const g = db.guards.find(x => x.id === gid); if (!g || !can('edit')) return;
  const from = shiftOf(gid), to = from === 'Day' ? 'Night' : 'Day', d = today(), t = new Date().toISOString();
  const snap = JSON.stringify({ guards: db.guards, gassign: db.gassign, clients: db.clients, deployment: db.deployment, depHistory: db.depHistory });
  const r = curRec(gid);
  if (r) {
    if (r.from === d) r.shift = to;
    else { r.to = d; db.gassign.push({ id: uid(), guardId: gid, clientId: r.clientId, clientName: r.clientName, assignment: r.assignment, areaName: r.areaName, shift: to, from: d, to: '', by: user.name }); }
    const c = db.clients.find(x => x.id === r.clientId);
    if (c) { c.dayGuardIds = (c.dayGuardIds || []).filter(x => x !== gid); c.nightGuardIds = (c.nightGuardIds || []).filter(x => x !== gid); (to === 'Day' ? c.dayGuardIds : c.nightGuardIds).push(gid); }
  }
  const dp = permDep(gid); if (dp) { const old = Object.assign({}, dp); dp.shift = to; dp.updated = t; logDep('Updated', dp, old); }
  g.shift = to; g.shiftLog = (g.shiftLog || []).concat({ id: uid(), from, to, date: d, at: t, by: user.name, reason: reason || '' });
  if (!save()) { const o = JSON.parse(snap); Object.assign(db, o); return; }
  render(); shiftLayer(); toast(g.name + ' moved from ' + from + ' to ' + to + ' shift on ' + fmtD(d));
}
function shiftReasonForm(gid) {
  const g = db.guards.find(x => x.id === gid); if (!g || !can('edit')) return;
  const from = shiftOf(gid), to = from === 'Day' ? 'Night' : 'Day';
  $('#sCard').innerHTML = `<h2>Change shift: ${esc(g.name)}</h2><p class="muted">${from} shift to ${to} shift. Write the reason from the supervisor's report. The HR Manager will see it.</p><label>Reason for the change *<textarea id="shReason" rows="4" maxlength="400" placeholder="Why is this Security Officer changing shift?" style="width:100%"></textarea></label>` +
    `<div class="form-acts"><button type="button" class="btn" data-shact="back">Back</button><button type="button" class="btn primary" data-shact="confirm" data-id="${gid}">Confirm change</button></div>`;
  const t = $('#shReason'); if (t) t.focus();
}
function shiftHistHtml(gid) {
  const l = shiftLog(gid);
  return `<h3 style="font-size:14px;margin-top:6px">Shift changes</h3>` + (l.length ? `<div class="dlist">${l.map(x => `<div class="drow"><span>${esc(x.from)} → ${esc(x.to)} shift<br><small>by ${esc(x.by)}${x.reason ? ' · Reason: ' + esc(x.reason) : ''}</small></span><strong>${fmtD(x.date)}</strong></div>`).join('')}</div>` : '<p class="muted">No shift change recorded yet.</p>');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-shact]'); if (!b || !user) return;
  if (b.dataset.shact === 'open') shiftLayer(); else if (b.dataset.shact === 'do') shiftReasonForm(b.dataset.id); else if (b.dataset.shact === 'back') shiftLayer();
  else if (b.dataset.shact === 'confirm') { const r = String(($('#shReason') || {}).value || '').trim(); if (!r) return toast('Write the reason for the shift change first'); changeShift(b.dataset.id, r); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'shq') { state.q.shifts = e.target.value; drawShifts(); } else if (e.target.id === 'csq') drawChangeList();
});

/* ---------- Area and assignment details (clickable Areas list) ---------- */
const clientGuards = (c, ids) => (ids || []).map(id => db.guards.find(g => g.id === id)).filter(Boolean);
function guardLine(g, c) {
  const r = curRec(g.id), since = r && r.clientId === c.id ? r.from : '';
  return `<div class="drow"><span><button type="button" class="lnk inline" data-cact="gdet" data-id="${g.id}">${esc(g.name)}</button><br><small>${esc(g.idno)}${g.phone ? ' · ' + esc(g.phone) : ''}</small></span><strong>${since ? 'Since ' + fmtD(since) : ''}</strong></div>`;
}
function guardBlock(label, gs, c) {
  return `<h3 style="font-size:14px;margin-top:6px">${label} (${gs.length})</h3>` + (gs.length ? `<div class="dlist">${gs.map(g => guardLine(g, c)).join('')}</div>` : '<p class="muted">No Security Officers signed on this shift.</p>');
}
function assignmentDetails(cid, fromArea) {
  const c = db.clients.find(x => x.id === cid); if (!c) return;
  const row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v == null || v === '' ? '—' : v}</strong></div>`;
  const day = clientGuards(c, c.dayGuardIds), night = clientGuards(c, c.nightGuardIds), sup = c.areaId ? supOfArea(c.areaId) : [];
  const cons = db.contracts.filter(x => x.clientId === c.id);
  $('#sCard').innerHTML = `<h2>${esc(c.assignment || 'Assignment')}</h2><div class="dlist">` +
    row('Client', esc(c.name)) + row('Area', esc(c.areaId ? areaName(c.areaId) : '')) + row('Area supervisor', sup.length ? esc(sup.map(s => fullName(s) + (s.shift ? ' (' + s.shift + ')' : '')).join(', ')) : '') +
    row('Phone', telLink(c.phone)) + row('Email', mailLink(c.email)) + row('Address', esc(c.address)) +
    row('Contract', cons.length ? cons.map(x => esc(x.number) + ' ' + pill(cStatus(x))).join('<br>') : '') +
    row('Security Officers signed on this assignment', day.length + night.length) + `</div>` +
    guardBlock('Day shift Security Officers', day, c) + guardBlock('Night shift Security Officers', night, c) +
    `<div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button>${fromArea && c.areaId ? `<button type="button" class="btn primary" data-aarea="${c.areaId}">← Back to area</button>` : ''}</div>`;
  $('#sModal').hidden = false; $('#sCard').scrollTop = 0;
}
function areaDetails(id) {
  const a = db.areas.find(x => x.id === id); if (!a) return;
  const row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v == null || v === '' ? '—' : v}</strong></div>`;
  const cl = db.clients.filter(c => c.areaId === id), sup = supOfArea(id), all = new Set();
  cl.forEach(c => (c.guardIds || []).forEach(x => all.add(x)));
  $('#sCard').innerHTML = `<h2>${esc(a.name)} area</h2><div class="dlist">` + row('Assignments', cl.length) + row('Security Officers signed in this area', all.size) +
    row('Area supervisor', sup.length ? sup.map(s => esc(fullName(s)) + (s.shift ? ' (' + esc(s.shift) + ')' : '')).join('<br>') : '') + `</div>` +
    `<h3 style="font-size:14px;margin-top:6px">Assignments in this area</h3>` +
    (cl.length ? cl.map(c => {
      const day = clientGuards(c, c.dayGuardIds), night = clientGuards(c, c.nightGuardIds), nm = l => l.length ? esc(l.map(g => g.name).join(', ')) : '<span class="muted">none</span>';
      return `<div class="dlist" style="margin-bottom:10px"><div class="drow"><span><strong style="color:var(--text)">${esc(c.assignment || '—')}</strong><br><small>${esc(c.name)}</small></span><button type="button" class="btn sm" data-aasg="${c.id}" data-from="1">Open</button></div>` +
        `<div class="drow"><span>Day shift (${day.length})</span><strong>${nm(day)}</strong></div><div class="drow"><span>Night shift (${night.length})</span><strong>${nm(night)}</strong></div></div>`;
    }).join('') : '<p class="muted">No assignments in this area yet.</p>') +
    `<div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button></div>`;
  $('#sModal').hidden = false; $('#sCard').scrollTop = 0;
}
document.addEventListener('click', e => {
  if (!user || state.page !== 'areas' && !e.target.closest('#sCard')) return;
  const back = e.target.closest('[data-aarea]'); if (back) return areaDetails(back.dataset.aarea);
  const asg = e.target.closest('[data-aasg]'); if (asg) return assignmentDetails(asg.dataset.aasg, asg.dataset.from === '1' || !!asg.closest('tr'));
  if (e.target.closest('#sCard')) return;
  const sp = e.target.closest('[data-asup]'); if (sp) { const s = db.staff.find(x => x.id === sp.dataset.asup); if (s) staffDetails(s); return; }
  if (e.target.closest('[data-sact]')) return;
  const row = e.target.closest('tr[data-aopen]'); if (row) areaDetails(row.dataset.aopen);
});

/* ---------- Digital calendar (date picker) ---------- */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const isoD = (y, m, d) => y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
const longD = d => { if (!d) return ''; const x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); };
const CAL_ICO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
function calField(label, name, val, o) {
  o = o || {};
  return `<div class="fld cal-field" data-cf="${name}" data-min="${esc(o.min || '')}" data-max="${esc(o.max || '')}" data-minfrom="${o.minFrom || ''}" data-maxfrom="${o.maxFrom || ''}"><span class="flbl">${label}</span><input type="hidden" name="${name}" value="${esc(val || '')}">` +
    `<button type="button" class="cal-open" data-cal="toggle" aria-expanded="false"${o.ro ? ' disabled' : ''} aria-label="${esc(label.replace(' *', ''))}: choose date"><span class="cal-ico">${CAL_ICO}</span><span class="cal-txt${val ? '' : ' ph'}">${val ? esc(longD(val)) : 'Select date'}</span></button><div class="cal-pop" hidden></div>${o.hint || ''}</div>`;
}
function calSync(inp) { const box = inp && inp.closest('.cal-field'); if (!box) return; const t = box.querySelector('.cal-txt'); t.textContent = inp.value ? longD(inp.value) : 'Select date'; t.classList.toggle('ph', !inp.value); }
function calLimits(box) {
  const f = box.closest('form'), rd = n => n && f.elements[n] ? f.elements[n].value : '';
  let min = box.dataset.min, max = box.dataset.max; const a = rd(box.dataset.minfrom), b = rd(box.dataset.maxfrom);
  if (a && (!min || a > min)) min = a; if (b && (!max || b < max)) max = b; return { min, max };
}
function calDraw(box, y, m) {
  const pop = box.querySelector('.cal-pop'), val = box.querySelector('input').value, { min, max } = calLimits(box), t = today();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), cy = new Date().getFullYear();
  let cells = '<span></span>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const s = isoD(y, m, d), off = (min && s < min) || (max && s > max);
    cells += `<button type="button" class="cal-day${s === val ? ' sel' : ''}${s === t ? ' today' : ''}" data-cal="pick" data-d="${s}"${off ? ' disabled' : ''} aria-label="${esc(longD(s))}"${s === val ? ' aria-pressed="true"' : ''}>${d}</button>`;
  }
  let y0 = Math.min(cy - 3, y), y1 = Math.max(cy + 12, y), ys = ''; for (let i = y0; i <= y1; i++) ys += `<option${i === y ? ' selected' : ''}>${i}</option>`;
  pop.innerHTML = `<div class="cal-head"><button type="button" class="cal-nav" data-cal="prev" aria-label="Previous month">‹</button>` +
    `<span class="selbox"><select data-cal="mon" aria-label="Month">${MONTHS.map((n, i) => `<option value="${i}"${i === m ? ' selected' : ''}>${n}</option>`).join('')}</select></span>` +
    `<span class="selbox"><select data-cal="yr" aria-label="Year">${ys}</select></span><button type="button" class="cal-nav" data-cal="next" aria-label="Next month">›</button></div>` +
    `<div class="cal-wd">${WDAYS.map(w => `<span>${w}</span>`).join('')}</div><div class="cal-grid">${cells}</div>` +
    `<div class="cal-foot"><button type="button" class="btn sm" data-cal="today">Today</button><button type="button" class="btn sm" data-cal="clear">Clear</button><button type="button" class="btn sm" data-cal="close">Close</button></div>`;
  box.dataset.y = y; box.dataset.m = m;
}
function calClose(box) { box.querySelector('.cal-pop').hidden = true; box.querySelector('.cal-open').setAttribute('aria-expanded', 'false'); }
function calSet(box, v) { const inp = box.querySelector('input'); inp.value = v; calSync(inp); inp.dispatchEvent(new Event('change', { bubbles: true })); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cal]'); if (!b) return;
  const box = b.closest('.cal-field'); if (!box) return;
  const a = b.dataset.cal, y = +box.dataset.y, m = +box.dataset.m;
  if (a === 'toggle') {
    const open = !box.querySelector('.cal-pop').hidden;
    document.querySelectorAll('.cal-field').forEach(calClose);
    if (open) return;
    const v = box.querySelector('input').value, { min, max } = calLimits(box); let s = v || (min && min > today() ? min : today()); if (!v && max && s > max) s = max;
    calDraw(box, +s.slice(0, 4), +s.slice(5, 7) - 1); box.querySelector('.cal-pop').hidden = false; b.setAttribute('aria-expanded', 'true');
  } else if (a === 'prev' || a === 'next') { const d = new Date(y, m + (a === 'next' ? 1 : -1), 1); calDraw(box, d.getFullYear(), d.getMonth()); }
  else if (a === 'pick') { calSet(box, b.dataset.d); calClose(box); }
  else if (a === 'today') { const t = today(), { min, max } = calLimits(box); if ((min && t < min) || (max && t > max)) return toast('Today is outside the dates allowed here'); calSet(box, t); calClose(box); }
  else if (a === 'clear') { calSet(box, ''); calDraw(box, y, m); }
  else if (a === 'close') { calClose(box); box.querySelector('.cal-open').focus(); }
});
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('select[data-cal]'); if (!s) return;
  const box = s.closest('.cal-field'); if (!box) return;
  calDraw(box, +box.querySelector('select[data-cal="yr"]').value, +box.querySelector('select[data-cal="mon"]').value);
});

/* ---------- Training Manager portal ---------- */
const trStats = () => {
  const emp = db.guards.filter(g => g.status !== 'Terminated'), ids = new Set(emp.map(g => g.id));
  const trained = new Set(db.trAttendance.filter(a => (a.status === 'Present' || a.status === 'Late') && ids.has(a.guardId)).map(a => a.guardId)).size;
  return { total: emp.length, trained, awaiting: Math.max(0, emp.length - trained),
    upcoming: db.trSchedule.filter(x => x.status === 'Scheduled').length, done: doneSessions().length };
};
function trDash() {
  const t = trStats(), box = (l, n) => `<div class="dsh-card"><span class="dsh-lbl">${l}</span><div class="dsh-num">${n}</div></div>`;
  const btn = (x, a) => `<button class="dsh-btn" ${a}>${x}</button>`;
  const btns = (can('add') ? btn('ADD TRAINEE', 'data-act="add" data-k="trainees"') : '') + btn('ATTENDANCE', 'data-page="trRegister"');
  const tr = db.trainees, byProg = {};
  tr.forEach(x => { const n = x.programmeId ? nameOf('trProgrammes', x.programmeId) : 'Not yet assigned'; (byProg[n] = byProg[n] || []).push(x); });
  const cnt = (a, st) => a.filter(x => x.status === st).length;
  const prow = Object.keys(byProg).sort().map(n => `<tr><td>${esc(n)}</td><td>${byProg[n].length}</td><td>${cnt(byProg[n], 'In training')}</td><td>${cnt(byProg[n], 'Completed')}</td><td>${cnt(byProg[n], 'Withdrawn')}</td></tr>`).join('')
    + (tr.length ? `<tr style="font-weight:700"><td>TOTAL</td><td>${tr.length}</td><td>${cnt(tr, 'In training')}</td><td>${cnt(tr, 'Completed')}</td><td>${cnt(tr, 'Withdrawn')}</td></tr>` : '<tr><td colspan="5">No trainees yet. Press ADD TRAINEE to register the first one.</td></tr>');
  const days = x => x ? Math.max(0, Math.floor((Date.now() - new Date(x + 'T00:00:00')) / 864e5)) : '';
  const rec = tr.slice().sort((a, b) => String(b.recruited || '').localeCompare(String(a.recruited || '')) || String(b.created || '').localeCompare(String(a.created || ''))).slice(0, 8).map(r =>
    `<tr><td>${esc(r.name)}</td><td>${esc(r.idno || '')}</td><td>${esc(r.phone || '')}</td><td>${esc(r.programmeId ? nameOf('trProgrammes', r.programmeId) : '—')}</td><td>${esc(r.recruited || '')}</td><td>${days(r.recruited)}</td></tr>`).join('') || '<tr><td colspan="6">No trainees recruited yet</td></tr>';
  return `<div class="dsh"><div class="dsh-top"><img class="dsh-logo" src="${esc(coLogo())}" alt="${esc(co().name)}"><div class="dsh-mid"><div class="dsh-title">TRAINING DASHBOARD</div>${coAddr()}<div class="dsh-user">Logged in: ${esc(fullName(user).toUpperCase())} (${esc((user.dept || user.role).toUpperCase())})</div></div><button class="dsh-btn dsh-out" data-act="signout">LOG OUT</button></div>` +
    `<div class="dsh-cards tr5">${box('TOTAL EMPLOYEES', t.total)}${box('EMPLOYEES TRAINED', t.trained)}${box('AWAITING TRAINING', t.awaiting)}${box('UPCOMING TRAINING SESSIONS', t.upcoming)}<button type=\"button\" class=\"dsh-card dsh-card-btn\" data-page=\"trCompleted\" aria-label=\"Open completed training programmes\"><span class=\"dsh-lbl\">COMPLETED TRAINING PROGRAMMES</span><div class=\"dsh-num\">${t.done}</div><span class=\"dsh-open\">OPEN ›</span></button></div>` +
    `<div class="dsh-btns">${btns}</div>` +
    `<div class="dsh-sec">SEARCH TRAINEE</div><div class="dsh-search"><label for="dq">TRAINEE NAME / ID NUMBER / PHONE:</label><input id="dq" type="search" autocomplete="off">${btn('SEARCH', 'data-act="dsearch"')}${btn('CLEAR', 'data-act="dclear"')}</div>` +
    `<div class="dsh-sec">TOTAL TRAINEES</div><div class="dsh-tbl"><table><thead><tr><th>PROGRAMME</th><th>TOTAL TRAINEES</th><th>IN TRAINING</th><th>COMPLETED</th><th>WITHDRAWN</th></tr></thead><tbody>${prow}</tbody></table></div>` +
    `<div class="dsh-sec">RECENT TRAINEES RECRUITED</div><div class="dsh-tbl"><table><thead><tr><th>TRAINEE</th><th>ID NO</th><th>PHONE</th><th>PROGRAMME</th><th>RECRUITED</th><th>DAYS IN TRAINING</th></tr></thead><tbody>${rec}</tbody></table></div></div>`;
}
/* Trainee attendance register: every trainee recruited since the Training Manager's start date */
const trStart = () => { const s = user && user.staffId ? db.staff.find(x => x.id === user.staffId) : null; return s && s.startDate ? s.startDate : ''; };
const regList = d => db.trainees.filter(t => t.status !== 'Withdrawn' && String(t.recruited || '') <= d && String(t.recruited || '') >= trStart()).sort((a, b) => String(a.recruited).localeCompare(String(b.recruited)) || a.name.localeCompare(b.name));
function trRegisterPage() {
  const d = state.regDate || today(), list = regList(d), mark = {}, st0 = trStart();
  db.trRegister.filter(r => r.date === d).forEach(r => { mark[r.traineeId] = r.status; });
  const n = v => list.filter(t => (mark[t.id] || '') === v).length;
  const rows = list.map((t, i) => `<tr><td>${i + 1}. ${esc(t.name)}<br><small class="muted">Recruited ${esc(fmtD(t.recruited))}</small></td><td>${esc(t.idno || '')}</td><td><select data-tid="${t.id}" aria-label="Attendance for ${esc(t.name)}">${['', 'Present', 'Late', 'Absent'].map(o => `<option value="${o}"${(mark[t.id] || '') === o ? ' selected' : ''}>${o || 'Not marked'}</option>`).join('')}</select></td></tr>`).join('')
    || `<tr><td class="empty" colspan="3">${db.trainees.length ? 'No trainees were recruited on or before this date.' : 'No trainees yet. Use Add trainee on the dashboard.'}</td></tr>`;
  const dates = {}; db.trRegister.forEach(r => { const x = dates[r.date] = dates[r.date] || { Present: 0, Late: 0, Absent: 0 }; x[r.status]++; });
  const prev = Object.keys(dates).sort().reverse().slice(0, 7).map(x => `<tr><td>${esc(fmtD(x))}</td><td>${dates[x].Present}</td><td>${dates[x].Late}</td><td>${dates[x].Absent}</td><td class="acts"><button class="btn sm" data-act="regdate" data-d="${x}">Open</button></td></tr>`).join('');
  return head('trRegister', '<button class="btn" data-page="overview">Back to main dashboard</button><button class="btn" data-act="print">Print register</button>') +
    `<div class="panel"><div class="toolbar"><label>Register date <input type="date" id="regDate" value="${d}" max="${today()}"${st0 ? ` min="${st0}"` : ''}></label><span class="muted">${st0 ? 'Trainees recruited from ' + esc(fmtD(st0)) + ' (when you started)' : 'All recruited trainees'}</span></div>` +
    `<div class="stats"><div class="stat"><b>${list.length}</b><strong>On register</strong></div><div class="stat"><b>${n('Present')}</b><strong>Present</strong></div><div class="stat"><b>${n('Late')}</b><strong>Late</strong></div><div class="stat"><b>${n('Absent')}</b><strong>Absent</strong></div></div>` +
    `<div class="table-wrap"><table class="reg-tbl"><thead><tr><th>Trainee</th><th>ID No</th><th>Attendance</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    (list.length ? '<div class="form-acts"><button class="btn" data-act="regall">Mark all present</button><button class="btn primary" data-act="regsave">Save register</button></div>' : '') + '</div>' +
    (prev ? `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Previous registers</h2></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Present</th><th>Late</th><th>Absent</th><th></th></tr></thead><tbody>${prev}</tbody></table></div></section>` : '');
}
function regSave() {
  const d = state.regDate || today(), sels = [...document.querySelectorAll('select[data-tid]')];
  if (!sels.length) return;
  const ids = new Set(sels.map(x => x.dataset.tid));
  db.trRegister = db.trRegister.filter(r => !(r.date === d && ids.has(r.traineeId)));
  sels.forEach(x => { if (x.value) db.trRegister.push({ id: uid(), date: d, traineeId: x.dataset.tid, status: x.value, by: user.name, created: new Date().toISOString() }); });
  save(); render(); toast('Register saved for ' + fmtD(d));
}
/* ---------- Completed training programmes: transfer a COPY of trainees to the Store Officer ---------- */
const sessDone = x => x.status !== 'Cancelled' && (sessStatus(x) === 'Ended' || (db.trProgrammes.find(p => p.id === x.programmeId) || {}).status === 'Completed');
const doneSessions = () => db.trSchedule.filter(sessDone).sort((a, b) => String(b.endDate || '').localeCompare(String(a.endDate || '')));
const daysPresent = (t, s) => db.trRegister.filter(r => r.traineeId === t.id && (r.status === 'Present' || r.status === 'Late') && (!s.startDate || r.date >= s.startDate) && (!s.endDate || r.date <= s.endDate)).length;
/* Trainees who completed this session, plus everyone marked present during its dates */
const sessTrainees = s => db.trainees.filter(t => t.status !== 'Withdrawn').map(t => ({ t, days: daysPresent(t, s) }))
  .filter(x => x.t.sessionId ? x.t.sessionId === s.id && (x.t.status === 'Completed' || x.days > 0) : x.days > 0)
  .sort((a, b) => String(a.t.name).localeCompare(String(b.t.name)));
const xferOf = (tid, sid) => db.storeTrainees.find(r => r.sourceId === tid && r.sessionId === sid);
const sessName = s => nameOf('trProgrammes', s.programmeId) + ' · ' + fmtD(s.startDate) + ' to ' + fmtD(s.endDate);
function trCompleted() {
  const s = state.cSess ? db.trSchedule.find(x => x.id === state.cSess) : null;
  const back = '<button class="btn" data-page="overview">Back to dashboard</button>';
  if (!s) {
    const rows = doneSessions().map(x => { const l = sessTrainees(x), n = l.filter(y => xferOf(y.t.id, x.id)).length;
      return `<tr><td>${esc(nameOf('trProgrammes', x.programmeId))}</td><td>${esc(fmtD(x.startDate))} to ${esc(fmtD(x.endDate))}</td><td>${esc(x.venue || '')}</td><td>${esc(x.trainer || '')}</td><td>${l.length}</td><td>${n}</td><td class="acts"><button class="btn sm primary" data-tact="open" data-id="${x.id}">Open</button></td></tr>`; }).join('')
      || '<tr><td class="empty" colspan="7">No completed training sessions yet. A session appears here after its end date.</td></tr>';
    return head('trCompleted', back) + `<div class="panel"><div class="table-wrap"><table><thead><tr><th>Programme</th><th>Session period</th><th>Venue</th><th>Trainer</th><th>Trainees</th><th>Transferred</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  const l = sessTrainees(s), sent = l.filter(y => xferOf(y.t.id, s.id)).length, open = l.length - sent;
  const rows = l.map(({ t, days }) => { const x = xferOf(t.id, s.id);
    return `<tr><td><input type="checkbox" class="xchk" data-xid="${t.id}" ${x ? 'disabled' : 'checked'} aria-label="Select ${esc(t.name)}"></td><td>${esc(t.name)}</td><td>${esc(t.idno || '')}</td><td>${days}</td><td><span class="pill ${tone(t.status)}">${esc(t.status)}</span></td><td>${x ? '<span class="pill success">Sent ' + esc(fmtD(x.transferredOn)) + '</span>' : '<span class="muted">Not yet</span>'}</td></tr>`; }).join('')
    || '<tr><td class="empty" colspan="6">No trainee completed or was marked present in this session. Mark the register under Trainee Attendance, or set the trainee status to Completed.</td></tr>';
  return head('trCompleted', '<button class="btn" data-tact="back">Back to completed sessions</button>' + back) +
    `<div class="panel"><p><strong>${esc(sessName(s))}</strong>${s.venue ? ' · ' + esc(s.venue) : ''}${s.trainer ? ' · Trainer: ' + esc(s.trainer) : ''}</p>` +
    `<div class="stats"><div class="stat"><b>${l.length}</b><strong>Completed or present</strong></div><div class="stat"><b>${sent}</b><strong>Already transferred</strong></div><div class="stat"><b>${open}</b><strong>Waiting to transfer</strong></div></div>` +
    `<div class="table-wrap"><table><thead><tr><th><input type="checkbox" id="xAll" aria-label="Select all" ${open ? 'checked' : 'disabled'}></th><th>Trainee</th><th>ID No</th><th>Days present</th><th>Status</th><th>Store Officer</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p class="muted">Transfer sends a copy to the Store Officer. Your own trainee records, attendance and results stay exactly as they are.</p>` +
    `<div class="form-acts"><button class="btn primary" data-tact="transfer"${open ? '' : ' disabled'}>Transfer selected to Store Officer</button></div></div>`;
}
function doTransfer() {
  const s = db.trSchedule.find(x => x.id === state.cSess); if (!s) return;
  const ids = [...document.querySelectorAll('.xchk:checked')].map(x => x.dataset.xid);
  if (!ids.length) return toast('Tick at least one trainee to transfer');
  if (!confirm('Transfer ' + ids.length + ' trainee' + (ids.length === 1 ? '' : 's') + ' to the Store Officer? Your own records stay unchanged.')) return;
  let n = 0;
  sessTrainees(s).forEach(({ t, days }) => {
    if (!ids.includes(t.id) || xferOf(t.id, s.id)) return;
    db.storeTrainees.push({ id: uid(), sourceId: t.id, sessionId: s.id, name: t.name, idno: t.idno || '', phone: t.phone || '', recruited: t.recruited || '', programme: nameOf('trProgrammes', s.programmeId), sessionStart: s.startDate || '', sessionEnd: s.endDate || '', daysPresent: days, status: t.status, transferredOn: today(), by: user.name, created: new Date().toISOString() }); n++;
  });
  save(); render(); toast(n + ' trainee' + (n === 1 ? '' : 's') + ' transferred to the Store Officer');
}
function storeRows() {
  const q = (state.xq || '').toLowerCase();
  const rows = db.storeTrainees.filter(r => !q || [r.name, r.idno, r.phone, r.programme].some(v => String(v || '').toLowerCase().includes(q))).sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  $('#xCount').textContent = rows.length + ' of ' + db.storeTrainees.length;
  $('#xRows').innerHTML = rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.idno)}</td><td>${esc(r.phone)}</td><td>${esc(r.programme)}</td><td>${esc(fmtD(r.sessionStart))} to ${esc(fmtD(r.sessionEnd))}</td><td>${r.daysPresent}</td><td>${esc(fmtD(r.transferredOn))}<br><small class="muted">by ${esc(r.by || '')}</small></td></tr>`).join('')
    || `<tr><td class="empty" colspan="8">${db.storeTrainees.length ? 'No matches for your search.' : 'No trainees have been transferred yet.'}</td></tr>`;
}
function storeTrainees() {
  return `<div class="print-head"><img src="${esc(coLogo())}" alt=""><div><strong>${esc(co().name)}</strong><p>Transferred trainees, ${today()}</p></div></div>` +
    head('storeTrainees', '<button class="btn" data-page="overview">Back to dashboard</button><button class="btn" data-act="print">Print list</button>') +
    `<div class="panel"><div class="toolbar"><input class="search" id="xq" type="search" placeholder="Search name, ID, phone or programme" aria-label="Search" value="${esc(state.xq || '')}"><span class="muted" id="xCount"></span></div>` +
    `<div class="table-wrap"><table><thead><tr><th>#</th><th>Trainee</th><th>ID No</th><th>Phone</th><th>Programme</th><th>Session period</th><th>Days present</th><th>Transferred</th></tr></thead><tbody id="xRows"></tbody></table></div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tact]'); if (!b) return; const a = b.dataset.tact;
  if (a === 'open') { state.cSess = b.dataset.id; render(); window.scrollTo(0, 0); } else if (a === 'back') { state.cSess = ''; render(); } else if (a === 'transfer') doTransfer();
});
document.addEventListener('change', e => { if (e.target.id === 'xAll') document.querySelectorAll('.xchk:not(:disabled)').forEach(x => { x.checked = e.target.checked; }); });
document.addEventListener('input', e => { if (e.target.id === 'xq') { state.xq = e.target.value; storeRows(); } });
function trReports() {
  const t = trStats(), box = (h, b) => `<section class="panel"><div class="panel-head"><h2>${h}</h2></div>${b}</section>`, as = db.trAssess;
  const done = as.filter(a => a.result === 'Pass' || a.result === 'Fail'), rate = done.length ? Math.round(done.filter(a => a.result === 'Pass').length * 100 / done.length) + '%' : '—';
  return `<div class="print-head"><img src="${esc(coLogo())}" alt=""><div><strong>${esc(co().name)}</strong><p>Training report, ${today()}</p></div></div>` +
    head('trReports', '<button class="btn primary" data-act="print">Print report</button>') +
    `<div class="stats"><div class="stat"><b>${t.total}</b><strong>Total employees</strong></div><div class="stat"><b>${t.trained}</b><strong>Employees trained</strong></div><div class="stat"><b>${t.awaiting}</b><strong>Awaiting training</strong></div><div class="stat"><b>${rate}</b><strong>Assessment pass rate</strong></div></div>` +
    `<div class="grid2">${box('Programmes by status', tally(db.trProgrammes, x => x.status))}${box('Sessions by status', tally(db.trSchedule, x => x.status))}</div>` +
    `<div class="grid2">${box('Training attendance', tally(db.trAttendance, x => x.status))}${box('Assessment and exam results', tally(as, x => x.result))}</div>` +
    `<div class="grid2">${box('Competency levels', tally(db.trSkills, x => x.level))}${box('Security Officers trained by programme', tally(db.trAttendance.filter(a => a.status !== 'Absent'), a => nameOf('trProgrammes', a.programmeId)))}</div>`;
}

/* ---------- Render and routing ---------- */
function render() {
  const k = state.page; if (syncSessions()) save();
  $('#app').appendChild($('#menuWrap'));
  $('#page').innerHTML = k === 'salary' ? salaryPage() : k === 'overview' ? (isTrain() ? trDash() : (hrJumpBtns = '', dash(isHR() || (user && user.role === 'admin') ? hrExtra() : isStore() ? storeExtra() : ''))) : k === 'trReports' ? trReports() : k === 'trRegister' ? trRegisterPage() : k === 'trCompleted' ? trCompleted() : k === 'storeTrainees' ? storeTrainees() : k === 'uniform' ? uniformPage() : k === 'disciplinary' ? disciplinaryPage() : k === 'employees' ? employeesPage() : k === 'reports' ? reports() : k === 'settings' ? settings() : k === 'management' ? management() : k === 'supervisors' ? supervisorPortal() : k === 'areas' ? areasPage() : k === 'shifts' ? shiftPage() : k === 'assignments' ? assignmentsPage() : k === 'cases' ? casesPage() : k === 'ops' ? opsPage() : k === 'leave' ? leavePage() : k === 'clients' ? clientsPage() : list(k) + (k === 'deployment' ? depPanels() : '') + (k === 'guards' ? '<div id="ghist"></div>' : '');
  if (k !== 'overview' && !$('#page [data-page="overview"]')) {
    const bk = '<button class="btn" data-page="overview">Back to dashboard</button>', ha = $('#page .head-actions');
    if (ha) ha.insertAdjacentHTML('afterbegin', bk); else $('#page').insertAdjacentHTML('afterbegin', `<div class="head-actions" style="justify-content:flex-end;margin-bottom:10px">${bk}</div>`);
  }
  if (k !== 'management') ($('#page .dsh') || $('#page')).prepend($('#menuWrap'));
  document.querySelectorAll('#page .cx-head').forEach(x => x.remove());
  if (k !== 'management' && !$('#page .dsh')) $('#menuWrap').insertAdjacentHTML('afterend', `<div class="cx-head"><img class="dsh-logo" src="${esc(coLogo())}" alt="${esc(co().name)}"><div class="dsh-mid"><div class="dsh-title">${esc((db.company && db.company.name ? db.company.name : 'Crest Security').toUpperCase())} ${esc(P[k] ? P[k].title.toUpperCase() : '')}</div>${coAddr()}<div class="dsh-user">Logged in: ${esc(fullName(user).toUpperCase())} (${esc((user.dept || user.role).toUpperCase())})</div></div><button class="dsh-btn dsh-out" data-act="signout">LOG OUT</button></div>`);
  $('#menuWrap').style.display = k === 'management' ? 'none' : '';
  if (k === 'clients') drawClients(); else if (M[k] && k !== 'supervisors') drawRows(k);
  if (k === 'storeTrainees') storeRows();
  if (k === 'uniform') { drawUResults(); drawURows(); }
  if (k === 'disciplinary') drawDisc();
  if (k === 'employees') drawEmp();
  if (k === 'leave' && state.lv === 'setup') drawLeaves();
  if (k === 'ops') drawOps();
  if (k === 'cases') drawCases();
  if (k === 'shifts') drawShifts();
  if (k === 'salary') drawSalary();
  if (k === 'supervisors' || (k === 'management' && (state.mv || 'home') === 'home')) drawStaff();
  if (k === 'management' && state.mv === 'assign') drawAssign();
}
function route() {
  let k = location.hash.slice(1);
  if (!P[k] || !allowed(k)) k = 'overview';
  state.page = k;
  document.querySelectorAll('#nav .nav-item').forEach(b => { const on = b.dataset.page === k; b.classList.toggle('active', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  $('#crumb').textContent = P[k].title; closeMenu(); render(); window.scrollTo(0, 0);
}
function closeMenu() { $('#menuDrop').hidden = true; $('#menuToggle').setAttribute('aria-expanded', 'false'); }

/* ---------- Forms ---------- */
function input(f, v) {
  const val = v !== undefined ? v : (f.def === '@today' ? today() : f.def === '@now' ? nowT() : f.def || ''), a = `name="${f.k}"${f.req ? ' required' : ''}`;
  if (f.type === 'sel') return `<select ${a}>${f.blank ? '<option value="">Select…</option>' : ''}${f.opts.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (f.type === 'ref') {
    const rows = f.perm ? db[f.ref].filter(r => permDep(r.id) || r.id === val) : db[f.ref];
    const isNew = f.newOpt && state.edit && !state.edit.id;
    return `<select ${a}>${isNew ? '<option value="__new" selected>+ New Security Officer (recently recruited)</option>' : '<option value="">Select…</option>'}${rows.map(r => `<option value="${r.id}"${r.id === val && !isNew ? ' selected' : ''}>${esc(r.name)}${f.perm && permDep(r.id) ? ' (' + esc(nameOf('sites', permDep(r.id).siteId)) + ')' : ''}</option>`).join('')}</select>`;
  }
  if (f.type === 'session') return `<select ${a}><option value="">No session (set the dates myself)</option>${db.trSchedule.filter(x => x.status !== 'Cancelled' || x.id === val).slice().sort((p, q) => String(q.startDate).localeCompare(String(p.startDate))).map(x => `<option value="${x.id}"${x.id === val ? ' selected' : ''}>${esc(sessLabel(x))}</option>`).join('')}</select>`;
  if (f.type === 'area') return `<textarea ${a} rows="3">${esc(val)}</textarea>`;
  return `<input ${a} type="${f.type || 'text'}"${f.type === 'number' ? ' min="0"' : ''} value="${esc(val)}">`;
}
function openForm(k, id) {
  if (k === 'clients') return clientForm(id);
  const m = M[k], r = id ? db[k].find(x => x.id === id) : null;
  if ((!r && !can('add')) || (r && !can('edit'))) return;
  state.edit = { k, id };
  if (k === 'trSchedule' || k === 'trainees') { if (ensureRecurring()) save(); }
  const fh = f => {
    const v = r ? (r[f.k] == null ? '' : r[f.k]) : undefined;
    if (f.type !== 'date') return `<label${f.rel ? ' data-rel="1"' : ''}>${f.l}${f.req ? ' *' : ''}${input(f, v)}${f.hint ? `<small class="hint">${f.hint}</small>` : ''}</label>`;
    const val = f.eff && r ? trDates(r)[f.k] : v !== undefined ? v : (f.def === '@today' ? today() : '');
    return `<div${f.rel ? ' data-rel="1"' : ''}>${calField(f.l + (f.req ? ' *' : ''), f.k, val, { minFrom: f.minFrom, ro: !!(f.eff && r && r.sessionId && db.trSchedule.some(x => x.id === r.sessionId)) })}</div>`;
  };
  const ng = k === 'deployment' && !r ? m.newGuard.map(f => `<label data-ng="1">${f.l}${f.req ? ' *' : ''}${input(f)}</label>`).join('') : '';
  $('#modalForm').innerHTML = `<h2>${r ? 'Edit' : (k === 'deployment' ? 'Deploy' : 'Add')} ${r || k !== 'deployment' ? m.noun.toLowerCase() : 'security officer'}</h2>` + m.fields.map(f => fh(f) + (f.newOpt ? ng : '')).join('') +
    `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Save ${m.noun.toLowerCase()}</button></div>`;
  $('#modal').hidden = false;
  if (k === 'deployment') syncDep();
  const first = $('#modalForm input,#modalForm select,#modalForm textarea'); if (first) first.focus();
}
function closeModal() { $('#modal').hidden = true; state.edit = null; state.pendFile = null; }
function del(k, id) {
  if (k === 'clients') { const nc = db.contracts.filter(x => x.clientId === id).length, ns = db.sites.filter(x => x.clientId === id).length; if (nc || ns) return toast('This client still has ' + [nc && nc + ' contract(s)', ns && ns + ' site(s)'].filter(Boolean).join(' and ') + '. Delete or reassign them first.'); }
  if (k === 'sites' && db.contracts.some(x => x.siteId === id)) return toast('A contract is linked to this site. Edit that contract first.');
  if (!can('delete') || !confirm('Delete this ' + M[k].noun.toLowerCase() + '? This cannot be undone.')) return;
  if (k === 'deployment') { const r = db.deployment.find(x => x.id === id); if (r) logDep('Removed', r); }
  if (k === 'clients') db.gassign.forEach(r => { if (r.clientId === id && !r.to) r.to = today(); });
  if (k === 'guards') { db.clients.forEach(c => ['guardIds', 'dayGuardIds', 'nightGuardIds'].forEach(k => { if ((c[k] || []).includes(id)) c[k] = c[k].filter(x => x !== id); })); db.gassign.forEach(r => { if (r.guardId === id && !r.to) r.to = today(); }); }
  db[k] = db[k].filter(x => x.id !== id); save(); render(); toast(M[k].noun + ' deleted');
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-page]'); if (!b) return;
  if (b.dataset.page) { closeMenu(); if (b.dataset.page === 'management') state.mv = 'home'; if (b.dataset.page === 'leave') state.lv = 'home'; if (b.dataset.page === 'cases') { state.cv = 'home'; state.cAdd = false; } if (location.hash.slice(1) === b.dataset.page) route(); else location.hash = b.dataset.page; return; }
  const { act, k, id } = b.dataset;
  if (act === 'add') openForm(k); else if (act === 'edit') openForm(k, id); else if (act === 'del') del(k, id); else if (act === 'hist') showHist(id);
  else if (act === 'signout') $('#logout').click(); else if (act === 'dsearch') dSearch(); else if (act === 'regsave') regSave(); else if (act === 'regall') document.querySelectorAll('select[data-tid]').forEach(x => { x.value = 'Present'; }); else if (act === 'regdate') { state.regDate = b.dataset.d; render(); }
  else if (act === 'dclear') { state.q[isTrain() ? 'trainees' : 'guards'] = ''; const i = $('#dq'); if (i) { i.value = ''; i.focus(); } }
  else if (act === 'trPeriod') { const f = $('#trPeriod'), a = f.elements.trFrom.value, e2 = f.elements.trTo.value; if (!a && !e2) return toast('Pick a From date and a To date'); if (a && e2 && e2 < a) return toast('The To date must be on or after the From date'); state.trFrom = a; state.trTo = e2; drawRows('trainees'); }
  else if (act === 'trPeriodClear') { state.trFrom = ''; state.trTo = ''; render(); }
  else if (act === 'close') closeModal(); else if (act === 'csv') csv(k); else if (act === 'print') window.print();
  else if (act === 'backup') download(`crest-backup-${today()}.json`, JSON.stringify(db, null, 1), 'application/json');
  else if (act === 'wipe' && confirm('Delete ALL records? Download a backup first if unsure.')) { const keep = db.staff, ka = db.areas, kd = db.departments, kc = db.company; db = {}; COLS().forEach(x => db[x] = []); if (kc) db.company = kc; db.staff = keep || []; db.areas = ka || []; db.departments = kd || []; save(); render(); toast('All records deleted'); }
  else if (act === 'reseed' && confirm('Replace all records with sample data?')) { const keep = db.staff, ka = db.areas, kd = db.departments, kc = db.company; db = seed(); if (kc) db.company = kc; db.staff = keep || []; db.areas = ka || []; db.departments = kd || []; normalize(); save(); render(); toast('Sample data loaded'); }
});
function dSearch() { const i = $('#dq'), k = isTrain() ? 'trainees' : 'guards'; state.q[k] = i ? i.value.trim() : ''; location.hash = k; }
document.addEventListener('change', e => { if (e.target.id === 'regDate' && e.target.value) { state.regDate = e.target.value; render(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'dq') dSearch(); });
document.addEventListener('input', e => { if (e.target.id === 'q') { state.q[state.page] = e.target.value; drawRows(state.page); } });
document.addEventListener('change', e => {
  if (e.target.id !== 'restore' || !e.target.files[0]) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const o = JSON.parse(rd.result);
      if (!o || typeof o !== 'object' || !Object.keys(M).some(k => Array.isArray(o[k]))) throw 0;
      if (!confirm('Replace all current records with this backup?')) return;
      db = o; normalize(); save(); render(); toast('Backup restored');
    } catch (x) { toast('That file is not a valid Crest backup'); }
  };
  rd.readAsText(e.target.files[0]);
});
document.addEventListener('change', e => {
  const sel = e.target; if (!sel.name || sel.name !== 'sessionId' || !sel.closest('#modalForm')) return;
  const ss = db.trSchedule.find(x => x.id === sel.value), f = sel.form;
  ['startDate', 'endDate'].forEach(n => { const box = f.querySelector(`[data-cf="${n}"]`); if (!box) return; const inp = box.querySelector('input'); if (ss) inp.value = ss[n] || ''; calSync(inp); box.querySelector('.cal-open').disabled = !!ss; calClose(box); });
});
setInterval(() => { if (user && syncSessions()) { save(); if ($('#modal').hidden) render(); } }, 60000);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeMenu(); } });
$('#modalForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!state.edit) return;
  if (state.edit.k === 'contracts') return saveContract(e.target);
  if (state.edit.k === 'clients') return saveClient(e.target);
  if (state.edit.k === 'guardsHR') return saveGuardHR(e.target);
  if (state.edit.k === 'uniformIssue') return saveUIssue(e.target);
  if (state.edit.k === 'uniformReturn') return saveUReturn(e.target);
  if (state.edit.k === 'discCase') return saveDiscCase(e.target);
  if (state.edit.k === 'discUpload') return saveDiscUpload(e.target);
  const { k, id } = state.edit, o = {}; new FormData(e.target).forEach((v, n) => { o[n] = String(v).trim(); });
  const dm = M[k].fields.find(f => f.type === 'date' && f.req && !o[f.k] && !(f.rel)); if (dm) { toast(dm.l + ' is required. Pick it from the calendar.'); return; }
  if (k === 'trSchedule') { if (o.endDate < o.startDate) { toast('The end date must be on or after the start date'); return; } o.status = sessStatus(o); }
  if (k === 'trainees') {
    const ss = db.trSchedule.find(x => x.id === o.sessionId), ex = id ? db.trainees.find(x => x.id === id) : null;
    if (ss) { o.programmeId = ss.programmeId; o.startDate = ss.startDate; o.endDate = ss.endDate; }
    else { o.sessionId = ''; o.programmeId = ex ? ex.programmeId || '' : ''; if (o.startDate && o.endDate && o.endDate < o.startDate) { toast('The end date must be on or after the start date'); return; } }
  }
  let newG = null;
  if (k === 'deployment' && !prepDep(o, id)) return;
  if (k === 'deployment' && o.guardId === '__new') {
    if (!o.g_name || !o.g_idno) { toast('Enter the new Security Officer\'s name and Security Officer number'); return; }
    if (db.guards.some(g => String(g.idno).toLowerCase() === o.g_idno.toLowerCase())) { toast('Security Officer number ' + o.g_idno + ' is already in use'); return; }
    newG = { id: uid(), name: o.g_name, idno: o.g_idno, phone: o.g_phone || '', siteId: o.assignType === 'Reliever' ? '' : o.siteId, status: o.g_status || 'Active', created: new Date().toISOString(), by: user.name };
    db.guards.push(newG); o.guardId = newG.id;
  }
  if (k === 'trainees' && db.trainees.some(t => t.id !== id && String(t.idno).toLowerCase() === String(o.idno).toLowerCase())) { toast('ID No ' + o.idno + ' is already registered to another trainee'); return; }
  Object.keys(o).forEach(n => { if (n.indexOf('g_') === 0) delete o[n]; });
  let rec, old = null;
  if (id) { rec = db[k].find(x => x.id === id); old = Object.assign({}, rec); Object.assign(rec, o, { updated: new Date().toISOString() }); }
  else { rec = Object.assign({ id: uid() }, o, { created: new Date().toISOString(), by: user.name }); db[k].push(rec); }
  if (k === 'deployment') logDep(id ? 'Updated' : 'Assigned', rec, old);
  if (k === 'trSchedule') db.trainees.forEach(t => { if (t.sessionId === rec.id) { t.programmeId = rec.programmeId; t.startDate = rec.startDate; t.endDate = rec.endDate; } });
  save(); closeModal(); render(); toast(newG ? newG.name + ' registered and deployed' : M[k].noun + (id ? ' updated' : ' added'));
});
$('#menuToggle').addEventListener('click', e => { e.stopPropagation(); const d = $('#menuDrop'); d.hidden = !d.hidden; $('#menuToggle').setAttribute('aria-expanded', String(!d.hidden)); });
document.addEventListener('click', e => { if (!e.target.closest('#menuWrap')) closeMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
window.addEventListener('hashchange', () => { if (user) route(); });


/* ---------- HR Manager dashboard ---------- */
const monthAhead = () => { const n = new Date(), day = n.getDate(); n.setDate(1); n.setMonth(n.getMonth() + 1); n.setDate(Math.min(day, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate())); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
const hrEmps = () => db.guards.filter(g => g.status !== 'Terminated').sort((a, b) => String(a.name).localeCompare(String(b.name)));
const guardKind = g => g.gtype || (db.deployment.some(d => d.guardId === g.id && d.assignType === 'Reliever') && !permDep(g.id) ? 'Reliever' : 'Regular');
const svcMonths = d => { if (!d) return null; const a = new Date(d + 'T00:00:00'), n = new Date(); if (isNaN(a) || a > n) return null; return Math.max(0, (n.getFullYear() - a.getFullYear()) * 12 + n.getMonth() - a.getMonth() - (n.getDate() < a.getDate() ? 1 : 0)); };
const svcText = d => { const m = svcMonths(d); if (m == null) return d ? 'Not started' : '—'; const y = Math.floor(m / 12), r = m % 12; return !m ? 'Under 1 month' : [y && y + (y === 1 ? ' year' : ' years'), r && r + (r === 1 ? ' month' : ' months')].filter(Boolean).join(' '); };
const gcState = g => {
  if (!g.cEnd) return { t: 'No contract end date', c: 'info' };
  const days = dayDiff(today(), g.cEnd);
  if (days < 0) return { t: 'Expired ' + (-days) + (days === -1 ? ' day ago' : ' days ago'), c: 'danger' };
  if (g.cEnd <= monthAhead()) return { t: days === 0 ? 'Expires today' : 'Expires in ' + days + (days === 1 ? ' day' : ' days'), c: 'warning' };
  return { t: 'Active', c: 'success' };
};
const hv = x => x ? esc(x) : '—';
function hrSearchHtml() {
  const q = String(state.hq || '').trim().toLowerCase();
  if (!q) return '<p class="dsh-note">Type a name, Security Officer number, mobile, NSSF, SHIF or KRA PIN, then press SEARCH.</p>';
  const rows = hrEmps().filter(g => [g.name, g.idno, g.phone, g.nssf, g.shif, g.kra].join(' ').toLowerCase().includes(q));
  return `<div class="dsh-tbl wide"><table><thead><tr><th>NAME</th><th>SECURITY OFFICER NO</th><th>MOBILE</th><th>NSSF NO</th><th>SHIF NO</th><th>KRA PIN</th></tr></thead><tbody>` +
    (rows.slice(0, 50).map(g => `<tr><td class="l">${esc(g.name)}</td><td>${hv(g.idno)}</td><td>${hv(g.phone)}</td><td>${hv(g.nssf)}</td><td>${hv(g.shif)}</td><td>${hv(g.kra)}</td></tr>`).join('') || '<tr><td colspan="6">No employee found</td></tr>') + `</tbody></table></div>`;
}
function hrExtra() { return hrJump(hrBody()); }
function hrBody() {
  const emps = hrEmps(), tdy = today(), att = db.attendance.filter(a => a.date === tdy && emps.some(g => g.id === a.guardId));
  const btn = (t, a) => `<button class="dsh-btn" ${a}>${t}</button>`, box = (l, n) => `<div class="dsh-card"><span class="dsh-lbl">${l}</span><div class="dsh-num">${n}</div></div>`;
  const tbl = (cls, heads, body, cols) => `<div class="dsh-tbl ${cls || ''}"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body || `<tr><td colspan="${cols || heads.length}">Nothing to show</td></tr>`}</tbody></table></div>`;
  const cnt = st => new Set(att.filter(a => a.status === st).map(a => a.guardId)).size;
  const recorded = new Set(att.map(a => a.guardId)).size;
  const svcRows = emps.map(g => `<tr><td>${hv(g.idno)}</td><td class="l">${esc(g.name)}</td><td>${g.enlisted ? fmtD(g.enlisted) : '—'}</td><td>${esc(svcText(g.enlisted))}</td></tr>`).join('');
  const ctrRows = emps.map(g => { const s = gcState(g); return `<tr><td>${hv(g.idno)}</td><td class="l">${esc(g.name)}</td><td>${g.cStart ? fmtD(g.cStart) : '—'}</td><td>${g.cEnd ? fmtD(g.cEnd) : '—'}</td><td><span class="pill ${s.c}">${esc(s.t)}</span></td></tr>`; }).join('');
  const exp = emps.filter(g => { const c = gcState(g).c; return c === 'warning' || c === 'danger'; }).sort((a, b) => String(a.cEnd).localeCompare(String(b.cEnd)));
  const expRows = exp.map(g => { const s = gcState(g); return `<tr><td>${hv(g.idno)}</td><td class="l">${esc(g.name)}</td><td>${fmtD(g.cEnd)}</td><td><span class="pill ${s.c}">${esc(s.t)}</span></td></tr>`; }).join('');
  const shiftRows = ['Day', 'Night'].map(sh => { const gs = emps.filter(g => shiftOf(g.id) === sh); return `<tr><td>${sh}</td><td>${gs.length}</td><td class="l">${gs.map(g => esc(g.name)).join(', ') || '—'}</td></tr>`; }).join('');
  const lv = db.leaves.filter(l => leaveStatus(l) !== 'Completed').sort((a, b) => String(a.start).localeCompare(String(b.start))).slice(0, 10)
    .map(l => `<tr><td class="l">${esc(l.name)}</td><td>${esc(l.type)}</td><td>${fmtD(l.start)}</td><td>${fmtD(l.end)}</td><td>${leaveDays(l)}</td><td>${pill(leaveStatus(l))}</td></tr>`).join('');
  const off = db.attendance.filter(a => a.date === tdy && a.status === 'Off duty').map(a => ({ n: nameOf('guards', a.guardId), s: nameOf('sites', a.siteId), note: 'Marked off duty today' }))
    .concat(db.deployment.filter(d => d.assignType === 'Reliever' && d.reliefReason === 'Off day' && d.startDate <= tdy && (d.endDate || '9999-12-31') >= tdy)
      .map(d => ({ n: d.replacesId ? nameOf('guards', d.replacesId) : '—', s: nameOf('sites', d.siteId), note: 'Off day, covered by ' + nameOf('guards', d.guardId) })));
  const offRows = off.map(o => `<tr><td class="l">${esc(o.n)}</td><td>${esc(o.s)}</td><td class="l">${esc(o.note)}</td></tr>`).join('');
  const asChRows = db.asgLog.slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 25).map(l => `<tr><td>${fmtD(l.date)}</td><td class="l">${esc(l.guardName)}</td><td>${esc(l.type)}</td><td class="l">${esc(l.from)}</td><td class="l">${esc(l.to)}</td><td class="l">${l.reason ? esc(l.reason) : '<span class="muted">Not recorded</span>'}</td><td>${esc(l.by || '')}</td></tr>`).join('');
  const good = emps.filter(g => g.conduct === 'Active').length, bad = emps.filter(g => g.conduct === 'Inactive').length, unset = emps.length - good - bad;
  return `<div class="dsh-sec">DATE OF ENLISTMENT AND TOTAL YEARS OF SERVICE</div>${tbl('tall wide', ['SECURITY OFFICER NO', 'NAME', 'DATE OF ENLISTMENT', 'TOTAL SERVICE'], svcRows)}` +
    `<div class="dsh-sec">EXPIRING CONTRACTS (WITHIN ONE MONTH)</div>${exp.length ? `<div class="dsh-alert">⚠ ${exp.length} contract${exp.length === 1 ? '' : 's'} expire within one month or already expired</div>` : '<p class="dsh-note">No contract expires within the next month.</p>'}${exp.length ? tbl('', ['SECURITY OFFICER NO', 'NAME', 'CONTRACT END', 'STATUS'], expRows) : ''}` +
    `<div class="dsh-sec">CONTRACTS: START AND END FOR EVERY EMPLOYEE</div>${tbl('tall wide', ['SECURITY OFFICER NO', 'NAME', 'START', 'END', 'STATUS'], ctrRows)}` +
    `<div class="dsh-sec">ATTENDANCE TODAY</div><div class="dsh-cards">${box('PRESENT', cnt('Present'))}${box('LATE', cnt('Late'))}${box('ABSENT', cnt('Absent'))}${box('OFF DUTY', cnt('Off duty'))}${box('NOT RECORDED', Math.max(0, emps.length - recorded))}</div>` + (allowed('attendance') ? `<div class="dsh-btns">${btn('OPEN ATTENDANCE', 'data-page="attendance"')}</div>` : '') +
    `<div class="dsh-sec">LEAVE (CURRENT AND UPCOMING)</div>${tbl('wide', ['NAME', 'TYPE', 'START', 'END', 'DAYS', 'STATUS'], lv)}` + (allowed('leave') ? `<div class="dsh-btns">${btn('OPEN LEAVE', 'data-page="leave"')}</div>` : '') +
    `<div class="dsh-sec">OFF DUTIES TODAY</div>${tbl('wide', ['SECURITY OFFICER', 'SITE', 'NOTE'], offRows)}` +
    `<div class="dsh-sec">CASES</div><div class="dsh-cards two">${box('ACTIVE CASES', caseN())}${box('CLOSED CASES', db.caseFiles.filter(c => c.status === 'Closed').length)}</div><div class="dsh-btns">${btn('OPEN CASES', 'data-page="cases"')}</div>` +
    `<div class="dsh-sec">ASSIGNMENT CHANGES AND REASONS</div>${tbl('tall wide', ['DATE', 'SECURITY OFFICER', 'CHANGE', 'FROM', 'TO', 'REASON', 'CHANGED BY'], asChRows)}` +
    `<div class="dsh-sec">GOOD CONDUCT STATUS</div><div class="dsh-cards two">${box('ACTIVE', good)}${box('INACTIVE', bad)}</div>${unset ? `<p class="dsh-note">${unset} employee${unset === 1 ? ' has' : 's have'} no good conduct status recorded yet. Set it with HR details on the All Security Officers page.</p>` : ''}` + discDashboard();
}
let hrJumpBtns = '';
function hrJump(h) {
  const names = []; let n = 0;
  h = h.replace(/<div class="dsh-sec">([^<]+)<\/div>/g, (m, t) => { const id = 'hrs' + (n++); names.push([id, t]); return `<div class="dsh-sec" id="${id}">${t}</div>`; });
  const short = t => t.replace(/ \(.*$/, '').replace(/^CONTRACTS: .*/, 'CONTRACTS').replace(/^DATE OF ENLISTMENT.*/, 'ENLISTMENT AND SERVICE').replace(/ AND REASONS$/, ' + REASONS').replace(/^DISCIPLINARY$/, 'DISCIPLINARY CASES').replace(/^SHIFTS$/, 'SHIFT LIST');
  hrJumpBtns = '<button class="dsh-btn" data-page="employees">EMPLOYEE SEARCH</button>' + names.map(([id, t]) => t === 'CASES' ? '<button class="dsh-btn" data-page="cases">CASES</button>' : `<button class="dsh-btn" data-hrgo="${id}">${esc(short(t))}</button>`).join('') + '<button class="dsh-btn" data-dact="upload">REPORT UPLOAD</button><button class="dsh-btn" data-dact="pdfall">GENERATE PDF</button>';
  return h;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-hrgo]'); const el = b && document.getElementById(b.dataset.hrgo); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="hrsearch"],[data-act="hrclear"]'); if (!b) return;
  const i = $('#hq'); if (!i) return;
  if (b.dataset.act === 'hrclear') i.value = '';
  state.hq = i.value.trim(); $('#hqOut').innerHTML = hrSearchHtml(); if (b.dataset.act === 'hrclear') i.focus();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'hq') { state.hq = e.target.value.trim(); $('#hqOut').innerHTML = hrSearchHtml(); } });
function guardHRForm(id) {
  const g = db.guards.find(x => x.id === id); if (!g || !can('edit')) return;
  $('#sModal').hidden = true;
  state.edit = { k: 'guardsHR', id };
  const fh = f => f.type === 'date' ? `<div>${calField(f.l, f.k, g[f.k] || '', { minFrom: f.minFrom })}</div>` : `<label>${f.l}${input(f, f.k === 'gtype' ? guardKind(g) : (g[f.k] || ''))}</label>`;
  $('#modalForm').innerHTML = `<h2>HR details: ${esc(g.name)}</h2>` + M.guards.fields.filter(f => f.hr).map(fh).join('') +
    `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Save HR details</button></div>`;
  $('#modal').hidden = false;
  const first = $('#modalForm input,#modalForm select'); if (first) first.focus();
}
function saveGuardHR(form) {
  const g = db.guards.find(x => x.id === state.edit.id); if (!g) return closeModal();
  const o = {}; new FormData(form).forEach((v, n) => { o[n] = String(v).trim(); });
  if (o.cStart && o.cEnd && o.cEnd < o.cStart) return toast('The contract end date must be on or after the start date');
  M.guards.fields.filter(f => f.hr).forEach(f => { g[f.k] = o[f.k] || ''; }); g.updated = new Date().toISOString();
  save(); closeModal(); render(); toast('HR details saved');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-cact="ghr"]'); if (b && user) guardHRForm(b.dataset.id); });


/* ---------- Store Officer: uniform ---------- */
const STD_UNI = ['Trousers', 'Boots', 'Belts'], NO_SESSION = 'Older Security Officers (no training session)';
const uKey = v => String(v || '').trim().toLowerCase(), uOK = () => user && (isStore() || user.role === 'admin');
function ensureUniformStock() { let ch = false; STD_UNI.forEach(n => { if (!db.uniformStock.some(x => uKey(x.name) === uKey(n))) { db.uniformStock.push({ id: uid(), name: n, received: 0, created: new Date().toISOString(), by: 'System' }); ch = true; } }); return ch; }
function uStats() {
  if (ensureUniformStock()) save();
  const rows = db.uniformStock.map(s => { let iss = 0, ret = 0; db.uniformIssues.forEach(r => r.items.forEach(it => { if (uKey(it.name) === uKey(s.name)) { iss += it.qty; ret += it.ret || 0; } })); return { s, iss, ret, on: (Number(s.received) || 0) - iss + ret }; });
  let held = 0, returned = 0; db.uniformIssues.forEach(r => r.items.forEach(it => { held += it.qty - (it.ret || 0); returned += it.ret || 0; }));
  return { rows, held, returned, inStock: rows.reduce((n, r) => n + Math.max(0, r.on), 0), out: rows.filter(r => r.on <= 0).length };
}
const uPill = on => on <= 0 ? '<span class="pill danger">Out of stock</span>' : on <= 5 ? '<span class="pill warning">Low stock</span>' : '<span class="pill success">In stock</span>';
function uPeople() {
  const t = db.storeTrainees.map(r => ({ key: 't:' + r.id, name: r.name, idno: r.idno || '', phone: r.phone || '', sessionId: r.sessionId || '', sessionLabel: (r.programme || 'Training') + ' (' + fmtD(r.sessionStart) + ' to ' + fmtD(r.sessionEnd) + ')' }));
  const ids = new Set(t.map(x => uKey(x.idno)).filter(Boolean));
  return t.concat(db.guards.filter(x => !ids.has(uKey(x.idno))).map(x => ({ key: 'g:' + x.id, name: x.name, idno: x.idno || '', phone: x.phone || '', sessionId: '', sessionLabel: '' })));
}
const uPk = p => uKey(p.idno) || p.key, uRecs = pk => db.uniformIssues.filter(r => r.pk === pk);
const uHeld = pk => uRecs(pk).reduce((n, r) => n + r.items.reduce((m, it) => m + it.qty - (it.ret || 0), 0), 0);
const uItemsText = r => r.items.map(it => esc(it.name) + ' ×' + it.qty + ((it.ret || 0) ? ' <small>(returned ' + it.ret + ')</small>' : '')).join(', ');
const uStatus = r => { const h = r.items.reduce((n, it) => n + it.qty - (it.ret || 0), 0), q = r.items.reduce((n, it) => n + it.qty, 0); return h === 0 ? '<span class="pill success">Returned</span>' : h < q ? '<span class="pill warning">Partly returned</span>' : '<span class="pill info">Issued</span>'; };
function uSessionTable(dsh) {
  const g = {};
  db.uniformIssues.forEach(r => {
    const k = r.sessionLabel || NO_SESSION, x = g[k] || (g[k] = { k, people: new Set(), std: {}, other: {}, last: '' });
    x.people.add(r.name); if ((r.date || '') > x.last) x.last = r.date || '';
    r.items.forEach(it => { const n = STD_UNI.find(y => uKey(y) === uKey(it.name)); if (n) x.std[n] = (x.std[n] || 0) + it.qty; else x.other[it.name] = (x.other[it.name] || 0) + it.qty; });
  });
  const rows = Object.values(g).sort((a, b) => b.last.localeCompare(a.last)).map(x => `<tr><td class="l">${esc(x.k)}</td><td>${x.people.size}</td><td class="l">${Array.from(x.people).map(esc).join(', ')}</td>${STD_UNI.map(n => `<td>${x.std[n] || 0}</td>`).join('')}<td class="l">${Object.entries(x.other).map(([n, q]) => esc(n) + ' ×' + q).join(', ') || '—'}</td></tr>`).join('');
  const t = `<table><thead><tr><th>TRAINING SESSION</th><th>SECURITY OFFICERS</th><th>NAMES</th>${STD_UNI.map(n => `<th>${n.toUpperCase()}</th>`).join('')}<th>OTHER ITEMS</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No uniform issued yet</td></tr>'}</tbody></table>`;
  return dsh ? `<div class="dsh-tbl tall wide">${t}</div>` : `<div class="table-wrap">${t}</div>`;
}
function uStockTable(st, dsh) {
  const t = `<table><thead><tr><th>ITEM</th><th>RECEIVED</th><th>ISSUED</th><th>RETURNED</th><th>IN STOCK</th><th>STATUS</th></tr></thead><tbody>${st.rows.map(r => `<tr><td class="l">${esc(r.s.name)}</td><td>${Number(r.s.received) || 0}</td><td>${r.iss}</td><td>${r.ret}</td><td><strong>${Math.max(0, r.on)}</strong></td><td>${uPill(r.on)}</td></tr>`).join('')}</tbody></table>`;
  return dsh ? `<div class="dsh-tbl wide">${t}</div>` : `<div class="table-wrap">${t}</div>`;
}
function storeExtra() {
  const st = uStats(), box = (l, n) => `<div class="dsh-card"><span class="dsh-lbl">${l}</span><div class="dsh-num">${n}</div></div>`;
  return `<div class="dsh-sec">UNIFORM</div><div class="dsh-cards">${box('CURRENTLY ISSUED', st.held)}${box('RETURNED', st.returned)}${box('IN STOCK', st.inStock)}${box('OUT OF STOCK (ITEMS)', st.out)}</div>` +
    `<div class="dsh-btns"><button class="dsh-btn" data-page="uniform">OPEN UNIFORM</button></div>` +
    `<div class="dsh-sec">STOCK BY ITEM</div>${uStockTable(st, 1)}<div class="dsh-sec">UNIFORM ISSUED PER TRAINING SESSION</div>${uSessionTable(1)}`;
}
function uniformPage() {
  const st = uStats(), stat = (l, n, a) => `<div class="stat${a ? ' alert' : ''}"><b>${n}</b><strong>${l}</strong></div>`;
  return head('uniform', '<button class="btn" data-page="overview">Back to dashboard</button><button class="btn" data-uact="csv">Export CSV</button>' + (db.storeTrainees.some(x => x.demo) || db.uniformIssues.some(x => x.demo) ? '<button class="btn danger" data-uact="undemo">Remove demo Security Officers</button>' : '<button class="btn primary" data-uact="demo">Load demo Security Officers</button>')) +
    `<div class="stats">${stat('Currently issued', st.held)}${stat('Returned', st.returned)}${stat('In stock', st.inStock)}${stat('Out of stock (items)', st.out, st.out > 0)}</div>` +
    `<section class="panel"><div class="panel-head"><h2>Issue uniform to a Security Officer</h2></div><div class="toolbar"><input class="search" id="uq" type="search" autocomplete="off" placeholder="Search any Security Officer by name, ID or phone" aria-label="Search Security Officer" value="${esc(state.uq || '')}"></div><div class="table-wrap"><table><thead><tr><th>Name</th><th>ID No</th><th>Phone</th><th>Training session</th><th>Uniform held</th><th></th></tr></thead><tbody id="uRes"></tbody></table></div></section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Stock</h2></div>${uStockTable(st)}<datalist id="uniNames">${db.uniformStock.map(x => `<option value="${esc(x.name)}"></option>`).join('')}</datalist>` +
    `<div class="toolbar" style="margin-top:12px;flex-wrap:wrap;gap:10px"><input class="search" id="usName" list="uniNames" autocomplete="off" placeholder="Item name (pick or type a new item)" style="max-width:280px"><input class="search" id="usQty" type="number" min="1" placeholder="Quantity received" style="max-width:170px"><button class="btn primary" data-uact="addstock">Add stock</button></div></section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Uniform issued per training session</h2></div>${uSessionTable(0)}</section>` +
    `<section class="panel" style="margin-top:14px"><div class="panel-head"><h2>Issue records</h2></div><div class="toolbar"><input class="search" id="urq" type="search" placeholder="Search issue records" aria-label="Search" value="${esc(state.urq || '')}"><span class="muted" id="urCount"></span></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Name</th><th>ID No</th><th>Training session</th><th>Items</th><th>Status</th><th></th></tr></thead><tbody id="uRows"></tbody></table></div></section>`;
}
function drawUResults() {
  const el = $('#uRes'); if (!el) return;
  const q = uKey(state.uq);
  const rows = uPeople().filter(p => !q || [p.name, p.idno, p.phone, p.sessionLabel].join(' ').toLowerCase().includes(q)).slice(0, 25);
  el.innerHTML = rows.map(p => { const pk = uPk(p), h = uHeld(pk), n = uRecs(pk).length;
    return `<tr><td>${esc(p.name)}</td><td>${esc(p.idno)}</td><td>${esc(p.phone || '—')}</td><td>${esc(p.sessionLabel || 'Existing Security Officer')}</td><td>${h ? '<span class="pill warning">' + h + ' item' + (h === 1 ? '' : 's') + '</span>' : n ? '<span class="pill success">All returned</span>' : 'None'}</td><td class="acts"><button class="btn sm primary" data-uact="issue" data-key="${esc(p.key)}">Issue uniform</button>${h ? ` <button class="btn sm" data-uact="return" data-pk="${esc(pk)}">Clearance</button>` : ''}</td></tr>`; }).join('') || '<tr><td class="empty" colspan="6">No Security Officer found.</td></tr>';
}
function drawURows() {
  const el = $('#uRows'); if (!el) return;
  const q = uKey(state.urq), all = db.uniformIssues.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.created).localeCompare(String(a.created)));
  const rows = all.filter(r => !q || [r.name, r.idno, r.sessionLabel, r.items.map(i => i.name).join(' ')].join(' ').toLowerCase().includes(q));
  $('#urCount').textContent = rows.length + ' of ' + all.length;
  el.innerHTML = rows.map(r => `<tr><td>${fmtD(r.date)}</td><td>${esc(r.name)}</td><td>${esc(r.idno)}</td><td>${esc(r.sessionLabel || NO_SESSION)}</td><td>${uItemsText(r)}</td><td>${uStatus(r)}</td><td class="acts">${r.items.some(i => i.qty > (i.ret || 0)) ? `<button class="btn sm" data-uact="return" data-pk="${esc(r.pk)}">Clearance</button> ` : ''}<button class="btn sm danger" data-uact="del" data-id="${r.id}">Delete</button></td></tr>`).join('') || `<tr><td class="empty" colspan="7">${all.length ? 'No matches for your search.' : 'No uniform issued yet.'}</td></tr>`;
}
function uniformBlock(idno) {
  const pk = uKey(idno), rs = pk ? uRecs(pk) : [], h = rs.reduce((n, r) => n + r.items.reduce((m, it) => m + it.qty - (it.ret || 0), 0), 0);
  const head3 = `<h3 style="font-size:14px;margin-top:6px">Uniform ${rs.length ? (h ? '<span class="pill warning">Holding ' + h + '</span>' : '<span class="pill success">All returned</span>') : ''}</h3>`;
  if (!rs.length) return head3 + '<p class="muted">No uniform issued.</p>';
  return head3 + `<div class="dlist">${rs.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map(r => `<div class="drow"><span>${uItemsText(r)}<br><small>${esc(r.sessionLabel || 'Existing Security Officer')}</small></span><strong>${fmtD(r.date)}<br>${uStatus(r)}</strong></div>`).join('')}</div>`;
}
function uDemo(on) {
  if (!uOK()) return;
  const STD = { Trousers: 30, Boots: 30, Belts: 30 };
  if (!on) {
    if (!confirm('Remove all demo Security Officers, their uniform records and the demo stock?')) return;
    db.storeTrainees = db.storeTrainees.filter(x => !x.demo); db.uniformIssues = db.uniformIssues.filter(x => !x.demo);
    Object.entries(db.uniformDemoStock || {}).forEach(([n, q]) => { const x = db.uniformStock.find(y => uKey(y.name) === uKey(n)); if (x) x.received = Math.max(0, (Number(x.received) || 0) - q); });
    db.uniformDemoStock = {}; save(); render(); return toast('Demo Security Officers removed');
  }
  if (db.storeTrainees.some(x => x.demo)) return toast('Demo Security Officers are already loaded');
  ensureUniformStock(); const d = today(), t = new Date().toISOString(), A = db.uniformStock;
  Object.entries(STD).forEach(([n, q]) => { const x = A.find(y => uKey(y.name) === uKey(n)); if (x) x.received = (Number(x.received) || 0) + q; });
  db.uniformDemoStock = STD;
  const ses = [['Induction', addDays(d, -45), addDays(d, -30)], ['Fire safety', addDays(d, -20), addDays(d, -8)]];
  const people = [['Kevin Maina', 'DEMO-01', '0722 000 001', 0], ['Beatrice Auma', 'DEMO-02', '0722 000 002', 0], ['Hassan Ali', 'DEMO-03', '0722 000 003', 0], ['Joyce Muthoni', 'DEMO-04', '0722 000 004', 1], ['Daniel Rono', 'DEMO-05', '0722 000 005', 1], ['Mercy Chebet', 'DEMO-06', '0722 000 006', 1]];
  const label = i => ses[i][0] + ' (' + fmtD(ses[i][1]) + ' to ' + fmtD(ses[i][2]) + ')';
  const made = people.map(x => { const r = { id: uid(), sourceId: 'demo', sessionId: 'demo-s' + x[3], name: x[0], idno: x[1], phone: x[2], recruited: addDays(d, -50), programme: ses[x[3]][0], sessionStart: ses[x[3]][1], sessionEnd: ses[x[3]][2], daysPresent: 12, status: 'Completed', transferredOn: addDays(ses[x[3]][2], 1), by: 'Demo', created: t, demo: true }; db.storeTrainees.push(r); return r; });
  const issue = (r, items, date) => db.uniformIssues.push({ id: uid(), pk: uKey(r.idno), name: r.name, idno: r.idno, phone: r.phone, sessionId: r.sessionId, sessionLabel: label(r.sessionId === 'demo-s0' ? 0 : 1), date, items, by: 'Demo', created: t, demo: true });
  issue(made[0], [{ name: 'Trousers', qty: 2, ret: 0 }, { name: 'Boots', qty: 1, ret: 0 }, { name: 'Belts', qty: 1, ret: 0 }], addDays(d, -28));
  issue(made[1], [{ name: 'Trousers', qty: 2, ret: 0 }, { name: 'Boots', qty: 1, ret: 0 }], addDays(d, -28));
  issue(made[2], [{ name: 'Trousers', qty: 2, ret: 2, retDate: addDays(d, -5) }, { name: 'Boots', qty: 1, ret: 1, retDate: addDays(d, -5) }, { name: 'Belts', qty: 1, ret: 1, retDate: addDays(d, -5) }], addDays(d, -28));
  issue(made[3], [{ name: 'Trousers', qty: 2, ret: 0 }, { name: 'Belts', qty: 1, ret: 0 }], addDays(d, -6));
  issue(made[4], [{ name: 'Trousers', qty: 1, ret: 0 }, { name: 'Boots', qty: 1, ret: 1, retDate: addDays(d, -2) }], addDays(d, -6));
  const g = db.guards[0]; if (g) db.uniformIssues.push({ id: uid(), pk: uKey(g.idno), name: g.name, idno: g.idno, phone: g.phone || '', sessionId: '', sessionLabel: '', date: addDays(d, -3), items: [{ name: 'Belts', qty: 1, ret: 0 }], by: 'Demo', created: t, demo: true });
  save(); render(); toast('Demo Security Officers loaded. Try Issue uniform and Clearance.');
}
function uIssueForm(key) {
  const p = uPeople().find(x => x.key === key); if (!p || !uOK()) return;
  const st = uStats(), on = n => { const r = st.rows.find(x => uKey(x.s.name) === uKey(n)); return r ? Math.max(0, r.on) : 0; };
  state.edit = { k: 'uniformIssue', key };
  $('#modalForm').innerHTML = `<h2>Issue uniform</h2><p class="muted"><strong>${esc(p.name)}</strong> (${esc(p.idno || 'no ID')})<br>${esc(p.sessionLabel || 'Existing Security Officer, no training session')}</p>` +
    STD_UNI.map(n => `<div class="uni-row"><label><input type="checkbox" name="chk_${n}"> ${n} <small class="muted">(in stock: ${on(n)})</small></label><input type="number" name="qty_${n}" min="1" value="1" disabled aria-label="${n} quantity"></div>`).join('') +
    `<p class="muted" style="margin-top:6px">Other items (write the name and how many):</p><datalist id="uniNames2">${db.uniformStock.map(x => `<option value="${esc(x.name)}"></option>`).join('')}</datalist>` +
    [0, 1, 2].map(i => `<div class="uni-row"><input name="oname_${i}" list="uniNames2" placeholder="Other item" autocomplete="off"><input type="number" name="oqty_${i}" min="1" value="1" aria-label="Quantity"></div>`).join('') +
    calField('Date issued', 'date', today()) +
    `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Issue uniform</button></div>`;
  $('#modal').hidden = false;
}
function saveUIssue(form) {
  const p = uPeople().find(x => x.key === state.edit.key); if (!p) return closeModal();
  const f = new FormData(form), items = [], add = (name, q) => { name = String(name || '').trim().replace(/\s+/g, ' '); q = parseInt(q, 10); if (!name || !(q > 0)) return; const x = items.find(i => uKey(i.name) === uKey(name)); if (x) x.qty += q; else items.push({ name, qty: q, ret: 0 }); };
  STD_UNI.forEach(n => { if (f.get('chk_' + n)) add(n, f.get('qty_' + n)); });
  [0, 1, 2].forEach(i => add(f.get('oname_' + i), f.get('oqty_' + i)));
  if (!items.length) return toast('Tick or write at least one uniform item');
  const st = uStats();
  for (const it of items) {
    const r = st.rows.find(x => uKey(x.s.name) === uKey(it.name));
    if (!r) return toast(it.name + ' is not in stock. Add stock for it first.');
    if (it.qty > r.on) return toast('Only ' + Math.max(0, r.on) + ' ' + r.s.name + ' in stock');
    it.name = r.s.name;
  }
  db.uniformIssues.push({ id: uid(), pk: uPk(p), name: p.name, idno: p.idno, phone: p.phone, sessionId: p.sessionId, sessionLabel: p.sessionLabel, date: String(f.get('date') || today()), items, by: user.name, created: new Date().toISOString() });
  save(); closeModal(); render(); toast('Uniform issued to ' + p.name);
}
function uReturnForm(pk) {
  if (!uOK()) return;
  const rs = uRecs(pk).filter(r => r.items.some(i => i.qty > (i.ret || 0))); if (!rs.length) return toast('Nothing is outstanding for this Security Officer');
  state.edit = { k: 'uniformReturn', pk };
  $('#modalForm').innerHTML = `<h2>Clearance: returned uniform</h2><p class="muted"><strong>${esc(rs[0].name)}</strong> (${esc(rs[0].idno || '')}). Enter how many of each item were handed back.</p>` +
    rs.map(r => r.items.map((it, i) => { const o = it.qty - (it.ret || 0); return o > 0 ? `<div class="uni-row"><label>${esc(it.name)} <small class="muted">issued ${fmtD(r.date)}, outstanding ${o}</small></label><input type="number" name="ret_${r.id}_${i}" min="0" max="${o}" value="0" data-max="${o}" aria-label="${esc(it.name)} returned"></div>` : ''; }).join('')).join('') +
    calField('Date returned', 'retDate', today()) +
    `<div class="form-acts"><button type="button" class="btn" data-uact="retall">Return everything</button><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Save returns</button></div>`;
  $('#modal').hidden = false;
}
function saveUReturn(form) {
  const f = new FormData(form), date = String(f.get('retDate') || today()); let n = 0;
  db.uniformIssues.filter(r => r.pk === state.edit.pk).forEach(r => r.items.forEach((it, i) => {
    const v = parseInt(f.get('ret_' + r.id + '_' + i), 10), o = it.qty - (it.ret || 0); if (!(v > 0) || o <= 0) return;
    const q = Math.min(v, o); it.ret = (it.ret || 0) + q; it.retDate = date; n += q; r.updated = new Date().toISOString();
    if (r.items.every(x => x.qty <= (x.ret || 0))) r.clearedOn = date;
  }));
  if (!n) return toast('Enter how many items were returned');
  save(); closeModal(); render(); toast(n + ' item' + (n === 1 ? '' : 's') + ' returned to stock');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-uact]'); if (!b || !uOK()) return; const a = b.dataset.uact;
  if (a === 'demo') uDemo(true); else if (a === 'undemo') uDemo(false);
  else if (a === 'issue') uIssueForm(b.dataset.key);
  else if (a === 'return') uReturnForm(b.dataset.pk);
  else if (a === 'retall') document.querySelectorAll('#modalForm input[data-max]').forEach(i => { i.value = i.dataset.max; });
  else if (a === 'addstock') {
    const name = String(($('#usName') || {}).value || '').trim().replace(/\s+/g, ' '), q = parseInt(($('#usQty') || {}).value, 10);
    if (!name) return toast('Enter the item name'); if (!(q > 0)) return toast('Enter the quantity received');
    const x = db.uniformStock.find(s => uKey(s.name) === uKey(name));
    if (x) x.received = (Number(x.received) || 0) + q; else db.uniformStock.push({ id: uid(), name, received: q, created: new Date().toISOString(), by: user.name });
    save(); render(); toast(q + ' ' + name + ' added to stock');
  } else if (a === 'del') {
    const r = db.uniformIssues.find(x => x.id === b.dataset.id); if (!r || !confirm('Delete this issue record for ' + r.name + '? The items go back into stock.')) return;
    db.uniformIssues = db.uniformIssues.filter(x => x.id !== r.id); save(); render(); toast('Issue record deleted');
  } else if (a === 'csv') {
    const rows = [['Date', 'Name', 'ID No', 'Training session', 'Item', 'Issued', 'Returned', 'Date returned']];
    db.uniformIssues.forEach(r => r.items.forEach(it => rows.push([r.date, r.name, r.idno, r.sessionLabel || NO_SESSION, it.name, it.qty, it.ret || 0, it.retDate || ''])));
    download('crest-uniform-' + today() + '.csv', rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n'), 'text/csv');
  }
});
document.addEventListener('input', e => { if (e.target.id === 'uq') { state.uq = e.target.value; drawUResults(); } else if (e.target.id === 'urq') { state.urq = e.target.value; drawURows(); } });
document.addEventListener('change', e => { const n = e.target.name || ''; if (n.indexOf('chk_') === 0 && e.target.closest('#modalForm')) { const q = e.target.closest('#modalForm').querySelector('[name="qty_' + n.slice(4) + '"]'); if (q) q.disabled = !e.target.checked; } });


/* ---------- Disciplinary: cases, scanned reports (photos) and PDF ---------- */
const D_TYPES = { statement: 'Statement scan report', supervisor: 'Supervisor scan report', field: 'Field officer scan report', other: 'Other report' };
const dRole = () => !user ? '' : (user.role === 'admin' || user.dept === 'HR Manager') ? 'hr' : user.dept === 'Area Supervisor' ? 'supervisor' : user.dept === 'Field officer' ? 'field' : '';
const dTypes = () => { const r = dRole(); return r === 'hr' ? Object.keys(D_TYPES) : r === 'supervisor' ? ['supervisor'] : r === 'field' ? ['field'] : []; };
const dFiles = (c, t) => (c.files || []).filter(f => f.type === t);
const dBadge = (c, t) => { const n = dFiles(c, t).length; return n ? `<span class="pill success">✓ ${n}</span>` : '<span class="muted">—</span>'; };
const dStatusPill = v => `<span class="pill ${v === 'Closed' ? 'success' : v === 'Under review' ? 'warning' : 'danger'}">${esc(v || 'Open')}</span>`;
function dNo() { const y = new Date().getFullYear(); let n = db.discCases.filter(c => String(c.caseNo).indexOf('DC-' + y) === 0).length + 1, no; do { no = 'DC-' + y + '-' + String(n++).padStart(3, '0'); } while (db.discCases.some(c => c.caseNo === no)); return no; }
function dCompress(file) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error('Choose a photo (an image file)'));
    const rd = new FileReader();
    rd.onerror = () => rej(new Error('Could not read the photo'));
    rd.onload = () => {
      const im = new Image(); im.onerror = () => rej(new Error('That image could not be opened'));
      im.onload = () => {
        for (const [mx, q] of [[1400, 0.65], [1100, 0.55], [900, 0.5]]) {
          const k = Math.min(1, mx / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
          const data = cv.toDataURL('image/jpeg', q); if (data.length < 380000 || mx === 900) return res({ data, w, h });
        }
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}
function disciplinaryPage() {
  const r = dRole();
  return head('disciplinary', '<button class="btn" data-page="overview">Back to dashboard</button>' + (r === 'hr' ? '<button class="btn" data-dact="pdfall">Generate PDF (all cases)</button>' : '') + '<button class="btn" data-dact="upload">Report upload</button><button class="btn primary" data-dact="newcase">+ New case</button>') +
    `<div class="panel"><div class="toolbar"><input class="search" id="dq" type="search" placeholder="Search case, Security Officer or offence" aria-label="Search" value="${esc(state.dq || '')}"><span class="muted" id="dcount"></span></div>` +
    `<div class="table-wrap"><table><thead><tr><th>Case no</th><th>Date</th><th>Security Officer</th><th>Offence</th><th>Statement</th><th>Supervisor</th><th>Field officer</th><th>Other</th><th>Status</th><th></th></tr></thead><tbody id="dRows"></tbody></table></div></div>`;
}
function drawDisc() {
  const el = $('#dRows'); if (!el) return;
  const q = uKey(state.dq), all = db.discCases.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.created).localeCompare(String(a.created))), hr = dRole() === 'hr';
  const rows = all.filter(c => !q || [c.caseNo, c.guardName, c.idno, c.offence, c.status].join(' ').toLowerCase().includes(q));
  $('#dcount').textContent = rows.length + ' of ' + all.length;
  el.innerHTML = rows.map(c => `<tr><td>${esc(c.caseNo)}</td><td>${fmtD(c.date)}</td><td>${esc(c.guardName)}<br><small class="muted">${esc(c.idno || '')}</small></td><td>${esc(c.offence)}</td><td>${dBadge(c, 'statement')}</td><td>${dBadge(c, 'supervisor')}</td><td>${dBadge(c, 'field')}</td><td>${dBadge(c, 'other')}</td><td>${dStatusPill(c.status)}</td><td class="acts"><button class="btn sm" data-dact="view" data-id="${c.id}">View</button>${hr ? ` <button class="btn sm" data-dact="pdf" data-id="${c.id}">PDF</button> <button class="btn sm danger" data-dact="delcase" data-id="${c.id}">Delete</button>` : ''}</td></tr>`).join('') || `<tr><td class="empty" colspan="10">${all.length ? 'No matches for your search.' : 'No disciplinary cases yet. Use “New case” to open the first one.'}</td></tr>`;
}
function discDashboard() {
  const cs = db.discCases.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))), n = s => cs.filter(c => (c.status || 'Open') === s).length;
  const box = (l, v) => `<div class="dsh-card"><span class="dsh-lbl">${l}</span><div class="dsh-num">${v}</div></div>`, btn = (t, a) => `<button class="dsh-btn" ${a}>${t}</button>`;
  const rows = cs.slice(0, 10).map(c => `<tr><td>${esc(c.caseNo)}</td><td class="l">${esc(c.guardName)}</td><td class="l">${esc(c.offence)}</td><td>${fmtD(c.date)}</td><td>${dBadge(c, 'statement')}</td><td>${dBadge(c, 'supervisor')}</td><td>${dBadge(c, 'field')}</td><td>${dStatusPill(c.status)}</td><td><button class="dsh-btn" style="padding:4px 10px;flex:none" data-dact="view" data-id="${c.id}">VIEW</button> <button class="dsh-btn" style="padding:4px 10px;flex:none" data-dact="pdf" data-id="${c.id}">PDF</button></td></tr>`).join('');
  const gal = t => { const fs = []; cs.forEach(c => dFiles(c, t).forEach(f => fs.push({ c, f }))); fs.sort((a, b) => String(b.f.at).localeCompare(String(a.f.at)));
    return `<div class="dsh-sec">${D_TYPES[t].toUpperCase()}</div>` + (fs.length ? `<div class="d-gal">${fs.slice(0, 8).map(({ c, f }) => `<div class="d-thumb"><img src="${f.data}" alt="${esc(D_TYPES[t])}" data-dact="img" data-c="${c.id}" data-f="${f.id}"><small>${esc(c.guardName)}<br>${fmtD(String(f.at).slice(0, 10))}</small></div>`).join('')}</div>` : '<p class="dsh-note">No scan uploaded yet.</p>'); };
  return `<div class="dsh-sec">DISCIPLINARY</div><div class="dsh-cards">${box('OPEN CASES', n('Open'))}${box('UNDER REVIEW', n('Under review'))}${box('CLOSED', n('Closed'))}</div>` +
    `<div class="dsh-btns">${btn('OPEN DISCIPLINARY', 'data-page="disciplinary"')}${btn('NEW CASE', 'data-dact="newcase"')}${btn('REPORT UPLOAD', 'data-dact="upload"')}${btn('GENERATE PDF', 'data-dact="pdfall"')}</div>` +
    `<div class="dsh-tbl tall wide" style="margin-top:12px"><table><thead><tr><th>CASE NO</th><th>SECURITY OFFICER</th><th>OFFENCE</th><th>DATE</th><th>STATEMENT</th><th>SUPERVISOR</th><th>FIELD OFFICER</th><th>STATUS</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="9">No disciplinary cases yet</td></tr>'}</tbody></table></div>` +
    gal('statement') + gal('supervisor') + gal('field');
}
function discForm(id) {
  const r = dRole(), c = id ? db.discCases.find(x => x.id === id) : null; if (!r || (id && (!c || r !== 'hr'))) return;
  state.edit = { k: 'discCase', id: id || '' };
  const gs = db.guards.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  $('#sModal').hidden = true;
  $('#modalForm').innerHTML = `<h2>${c ? 'Edit case ' + esc(c.caseNo) : 'New disciplinary case'}</h2>` +
    `<label>Security Officer *<select name="guardId" required><option value="">Select Security Officer…</option>${gs.map(g => `<option value="${g.id}"${c && c.guardId === g.id ? ' selected' : ''}>${esc(g.name)} (${esc(g.idno)})</option>`).join('')}</select></label>` +
    `<label>Offence / complaint *<input name="offence" required maxlength="120" autocomplete="off" value="${esc(c ? c.offence : '')}"></label>` +
    calField('Date of incident', 'date', c ? c.date : today()) +
    `<label>Details<textarea name="details" rows="4" maxlength="1500">${esc(c ? c.details || '' : '')}</textarea></label>` +
    (r === 'hr' ? `<label>Status<select name="status">${['Open', 'Under review', 'Closed'].map(s => `<option${c && c.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select></label>` : '') +
    `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Save case</button></div>`;
  $('#modal').hidden = false;
}
function saveDiscCase(form) {
  const { id } = state.edit, f = new FormData(form), g = n => String(f.get(n) || '').trim(), gd = db.guards.find(x => x.id === g('guardId'));
  if (!gd) return toast('Select the Security Officer'); if (!g('offence')) return toast('Enter the offence or complaint');
  const o = { guardId: gd.id, guardName: gd.name, idno: gd.idno, offence: g('offence'), date: g('date') || today(), details: g('details') };
  if (dRole() === 'hr') o.status = g('status') || 'Open';
  if (id) Object.assign(db.discCases.find(x => x.id === id), o, { updated: new Date().toISOString() });
  else db.discCases.push(Object.assign({ id: uid(), caseNo: dNo(), status: 'Open', files: [], created: new Date().toISOString(), by: user.name, byDept: user.dept || user.role }, o));
  save(); closeModal(); render(); toast(id ? 'Case updated' : 'Case opened');
}
function discUploadForm(caseId, type, from) {
  const types = dTypes(); if (!types.length) return;
  if (!db.discCases.length) return toast('Open a case first (New case), then upload the report');
  state.edit = { k: 'discUpload', from: from || '' };
  $('#sModal').hidden = true;
  $('#modalForm').innerHTML = `<h2>Report upload</h2><label>Case *<select name="caseId" required><option value="">Select case…</option>${db.discCases.slice().sort((a, b) => String(b.created).localeCompare(String(a.created))).map(c => `<option value="${c.id}"${c.id === caseId ? ' selected' : ''}>${esc(c.caseNo)}: ${esc(c.guardName)} (${esc(c.offence)})</option>`).join('')}</select></label>` +
    `<label>Type of report *<select name="type" required>${types.map(t => `<option value="${t}"${t === type ? ' selected' : ''}>${D_TYPES[t]}</option>`).join('')}</select></label>` +
    `<label>Photo of the report *<input type="file" name="photo" accept="image/*" required></label><small class="muted">Take a photo of the signed report or choose a scan from the gallery. It is shrunk automatically to save space.</small>` +
    `<label>Note<input name="note" maxlength="150" autocomplete="off" placeholder="Optional, e.g. page 1 of 2"></label>` +
    `<div class="form-acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" type="submit">Upload</button></div>`;
  $('#modal').hidden = false;
}
function saveDiscUpload(form) {
  const f = new FormData(form), c = db.discCases.find(x => x.id === f.get('caseId')), type = String(f.get('type')), file = f.get('photo'), back = state.edit.from;
  if (!c) return toast('Choose the case'); if (!dTypes().includes(type)) return toast('You cannot upload this type of report');
  if (!file || !file.size) return toast('Choose a photo to upload');
  toast('Uploading…');
  dCompress(file).then(img => {
    c.files = c.files || []; const rec = { id: uid(), type, name: file.name, data: img.data, w: img.w, h: img.h, note: String(f.get('note') || '').trim(), by: user.name, dept: user.dept || user.role, at: new Date().toISOString() };
    c.files.push(rec);
    if (!save()) { c.files.pop(); return toast('Not saved: browser storage is full. Remove old photos first.'); }
    closeModal(); render(); if (back) discView(c.id); toast(D_TYPES[type] + ' uploaded');
  }).catch(err => toast(err.message || 'Upload failed'));
}
function discView(id) {
  const c = db.discCases.find(x => x.id === id); if (!c || !dRole()) return;
  const hr = dRole() === 'hr', row = (l, v) => `<div class="drow"><span>${l}</span><strong>${v ? v : '—'}</strong></div>`, types = dTypes();
  $('#sCard').innerHTML = `<h2>${esc(c.caseNo)}: ${esc(c.offence)}</h2><div class="cv-grid"><div><div class="dlist">${row('Security Officer', esc(c.guardName) + ' (' + esc(c.idno || '') + ')')}${row('Date of incident', fmtD(c.date))}${row('Status', dStatusPill(c.status))}${row('Opened by', esc(c.by || ''))}</div>` +
    (c.details ? `<p style="margin:8px 0;white-space:pre-wrap">${esc(c.details)}</p>` : '') +
    '</div><div>' + Object.keys(D_TYPES).map(t => { const fs = dFiles(c, t);
      return `<h3 style="font-size:14px;margin-top:10px">${D_TYPES[t]} ${fs.length ? '<span class="pill success">' + fs.length + '</span>' : ''}</h3>` +
        (hr ? (fs.length ? `<div class="d-gal">${fs.map(f => `<div class="d-thumb"><img src="${f.data}" alt="${esc(D_TYPES[t])}" data-dact="img" data-c="${c.id}" data-f="${f.id}"><small>${esc(f.by || '')}, ${fmtD(String(f.at).slice(0, 10))}${f.note ? '<br>' + esc(f.note) : ''}</small><button class="btn sm danger" data-dact="delfile" data-c="${c.id}" data-f="${f.id}">Remove</button></div>`).join('')}</div>` : '<p class="muted">Nothing uploaded yet.</p>') : `<p class="muted">${fs.length ? fs.length + ' uploaded' : 'Nothing uploaded yet.'}</p>`) +
        (types.includes(t) ? `<button type="button" class="btn sm" data-dact="upload" data-id="${c.id}" data-type="${t}" data-from="view">Upload ${D_TYPES[t].toLowerCase()}</button>` : ''); }).join('') +
    `</div></div><div class="form-acts"><button type="button" class="btn" data-sact="close">Close</button>${hr ? `<button type="button" class="btn" data-dact="editcase" data-id="${c.id}">Edit case</button><button type="button" class="btn primary" data-dact="pdf" data-id="${c.id}">Generate PDF</button>` : ''}</div>`;
  $('#sModal').hidden = false;
}
function discImg(cid, fid) {
  const c = db.discCases.find(x => x.id === cid), f = c && (c.files || []).find(x => x.id === fid); if (!f || dRole() !== 'hr') return;
  $('#sCard').innerHTML = `<h2>${esc(D_TYPES[f.type])}</h2><p class="muted">${esc(c.caseNo)}, ${esc(c.guardName)}. Uploaded by ${esc(f.by || '')} on ${fmtD(String(f.at).slice(0, 10))}${f.note ? '. ' + esc(f.note) : ''}</p><img src="${f.data}" alt="${esc(D_TYPES[f.type])}" style="width:100%;height:auto;border:1px solid #ccc">` +
    `<div class="form-acts"><button type="button" class="btn" data-dact="view" data-id="${c.id}">Back to case</button><button type="button" class="btn primary" data-sact="close">Close</button></div>`;
  $('#sModal').hidden = false;
}
/* Minimal PDF writer: standard fonts and JPEG images, no external library, works offline */
function PdfDoc(land) {
  const W = land ? 841.89 : 595.28, H = land ? 595.28 : 841.89, M = 42, pages = [], imgs = []; let cur, y;
  const cx = document.createElement('canvas').getContext('2d');
  const wid = (t, size, bold) => { cx.font = (bold ? 'bold ' : '') + size + 'px Helvetica, Arial, sans-serif'; return cx.measureText(t).width; };
  const clean = s => String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[•·]/g, '*').replace(/×/g, 'x').replace(/→/g, '->').replace(/✓/g, 'v');
  const hex = s => { let h = ''; for (const ch of clean(s)) { const c = ch.charCodeAt(0); h += (c > 255 ? 63 : c).toString(16).padStart(2, '0'); } return h; };
  const np = () => { cur = { ops: [], imgs: [] }; pages.push(cur); y = H - M; }; np();
  const need = h => { if (y - h < M + 14) np(); };
  const wrap = (t, size, bold, maxW) => { const out = []; clean(t).split('\n').forEach(par => { let line = ''; par.split(' ').forEach(w => { const test = line ? line + ' ' + w : w; if (!line || wid(test, size, bold) <= maxW * 0.96) line = test; else { out.push(line); line = w; } }); out.push(line); }); return out; };
  const d = {
    text(t, o) { o = o || {}; const size = o.size || 10, lead = size * 1.4, bold = !!o.bold; wrap(t, size, bold, W - 2 * M).forEach(l => { need(lead); y -= lead; cur.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${M} ${y.toFixed(2)} Td <${hex(l)}> Tj ET`); }); y -= o.gap == null ? 3 : o.gap; },
    rule() { need(10); y -= 4; cur.ops.push(`0.6 w ${M} ${y.toFixed(2)} m ${(W - M).toFixed(2)} ${y.toFixed(2)} l S`); y -= 8; },
    image(url, iw, ih, caption, scale) {
      const maxW = W - 2 * M, maxH = 500; let w = Math.min(maxW, scale ? iw * scale : iw), h = w * ih / iw; if (h > maxH) { h = maxH; w = h * iw / ih; }
      need(h + (caption ? 24 : 8));
      if (caption) d.text(caption, { size: 8, gap: 2 }); const id = imgs.length; imgs.push({ url, iw, ih }); y -= h; cur.imgs.push(id);
      cur.ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${M} ${y.toFixed(2)} cm /Im${id} Do Q`); y -= 10;
    },
    table(head, rows, widths) {
      const size = 8, lead = 11;
      const draw = (cells, bold, isHead) => {
        const cols = cells.map((t, i) => wrap(t, size, bold, widths[i] - 8)), n = Math.max(...cols.map(c => c.length));
        let k = 0;
        while (k < n) {
          if (y - lead - 8 < M + 14) { np(); if (!isHead) draw(head, true, true); }
          const take = Math.min(n - k, Math.max(1, Math.floor((y - M - 22) / lead))), h = take * lead + 6; let x = M;
          cols.forEach((c, i) => {
            cur.ops.push(`0.4 w ${x.toFixed(2)} ${(y - h).toFixed(2)} ${widths[i]} ${h} re S`);
            c.slice(k, k + take).forEach((l, j) => cur.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${(x + 4).toFixed(2)} ${(y - (j + 1) * lead).toFixed(2)} Td <${hex(l)}> Tj ET`));
            x += widths[i];
          });
          y -= h; k += take;
        }
      };
      draw(head, true, true); rows.forEach(r => draw(r, false));
    },
    ensure(h) { need(h); },
    imgHeight(iw, ih) { const maxW = W - 2 * M; let w = Math.min(maxW, iw), h = w * ih / iw; return h > 500 ? 500 : h; },
    pageBreak() { np(); },
    build() {
      const enc = new TextEncoder(), parts = [], offs = []; let off = 0;
      const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); off += b.length; };
      const obj = (n, head, stream) => { offs[n] = off; put(n + ' 0 obj\n' + head + (stream ? '\nstream\n' : '\n')); if (stream) { put(stream); put('\nendstream\n'); } put('endobj\n'); };
      const base = 5 + imgs.length; put('%PDF-1.4\n');
      obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[' + pages.map((p, i) => (base + 2 * i + 1) + ' 0 R').join(' ') + ']/Count ' + pages.length + '>>');
      obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'); obj(4, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
      imgs.forEach((im, i) => { const bin = atob(im.url.split(',')[1]), b = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) b[k] = bin.charCodeAt(k); obj(5 + i, `<</Type/XObject/Subtype/Image/Width ${im.iw}/Height ${im.ih}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>`, b); });
      pages.forEach((p, i) => {
        const foot = `BT /F1 8 Tf ${M} 24 Td <${hex('Page ' + (i + 1) + ' of ' + pages.length)}> Tj ET`, content = p.ops.concat(foot).join('\n'), cb = enc.encode(content);
        obj(base + 2 * i, `<</Length ${cb.length}>>`, cb);
        obj(base + 2 * i + 1, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>/XObject<<${p.imgs.map(k => `/Im${k} ${5 + k} 0 R`).join('')}>>>>/Contents ${base + 2 * i} 0 R>>`);
      });
      const n = base + 2 * pages.length, xo = off; put('xref\n0 ' + n + '\n0000000000 65535 f \n'); for (let k = 1; k < n; k++) put(String(offs[k]).padStart(10, '0') + ' 00000 n \n');
      put('trailer\n<</Size ' + n + '/Root 1 0 R>>\nstartxref\n' + xo + '\n%%EOF');
      return new Blob(parts, { type: 'application/pdf' });
    }
  };
  return d;
}
function discPdfCase(doc, c) {
  doc.text(co().name, { size: 16, bold: true, gap: 1 }); doc.text('Disciplinary case report', { size: 12, bold: true }); doc.rule();
  [['Case no', c.caseNo], ['Security Officer', c.guardName + ' (' + (c.idno || '') + ')'], ['Date of incident', fmtD(c.date)], ['Offence', c.offence], ['Status', c.status || 'Open'], ['Opened by', c.by || '']].forEach(([l, v]) => doc.text(l + ': ' + v, { size: 10, gap: 1 }));
  if (c.details) { doc.text('Details:', { bold: true, gap: 1 }); doc.text(c.details); }
  Object.keys(D_TYPES).forEach(t => {
    const fs = dFiles(c, t); doc.ensure((fs.length ? doc.imgHeight(fs[0].w, fs[0].h) + 24 : 20) + 40); doc.rule(); doc.text(D_TYPES[t], { size: 12, bold: true });
    if (!fs.length) return doc.text('No scan uploaded.', { size: 9 });
    fs.forEach((f, i) => doc.image(f.data, f.w, f.h, (fs.length > 1 ? 'Page ' + (i + 1) + ' of ' + fs.length + '. ' : '') + 'Uploaded by ' + (f.by || '') + ' on ' + fmtD(String(f.at).slice(0, 10)) + (f.note ? '. ' + f.note : '')));
  });
}
function discPdf(id) {
  if (dRole() !== 'hr') return;
  const cs = id ? db.discCases.filter(c => c.id === id) : db.discCases.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (!cs.length) return toast('There are no cases to put in a PDF');
  try {
    const doc = PdfDoc(); cs.forEach((c, i) => { if (i) doc.pageBreak(); discPdfCase(doc, c); });
    download(id ? 'crest-disciplinary-' + cs[0].caseNo + '.pdf' : 'crest-disciplinary-all-' + today() + '.pdf', doc.build(), 'application/pdf'); toast('PDF generated');
  } catch (err) { toast('Could not generate the PDF: ' + err.message); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dact]'); if (!b || !user || !dRole()) return; const a = b.dataset.dact, id = b.dataset.id;
  if (a === 'newcase') discForm(); else if (a === 'editcase') discForm(id); else if (a === 'upload') discUploadForm(id || '', b.dataset.type || '', b.dataset.from || '');
  else if (a === 'view') discView(id); else if (a === 'img') discImg(b.dataset.c, b.dataset.f); else if (a === 'pdf') discPdf(id); else if (a === 'pdfall') discPdf('');
  else if (dRole() === 'hr' && a === 'delfile') { const c = db.discCases.find(x => x.id === b.dataset.c); if (c && confirm('Remove this uploaded report?')) { c.files = (c.files || []).filter(f => f.id !== b.dataset.f); save(); render(); discView(c.id); } }
  else if (dRole() === 'hr' && a === 'delcase') { const c = db.discCases.find(x => x.id === id); if (c && confirm('Delete case ' + c.caseNo + ' and all its uploaded reports? This cannot be undone.')) { db.discCases = db.discCases.filter(x => x.id !== id); save(); render(); toast('Case deleted'); } }
});
document.addEventListener('input', e => { if (e.target.id === 'dq') { state.dq = e.target.value; drawDisc(); } });


/* ---------- Employee Search page ---------- */
const empRows = () => hrEmps().map(g => ({ name: g.name, no: g.idno || '', phone: g.phone || '', nssf: g.nssf || '', shif: g.shif || '', kra: g.kra || '', des: g.designation || 'Security Officer', demo: false }))
  .concat(db.empDemo.map(x => Object.assign({ demo: true }, x))).sort((a, b) => String(a.name).localeCompare(String(b.name)));
function employeesPage() {
  const hasDemo = db.empDemo.length > 0;
  return head('employees', '<button class="btn" data-page="overview">Back to dashboard</button>' + (hasDemo ? '<button class="btn danger" data-eact="undemo">Remove demo names</button>' : '<button class="btn primary" data-eact="demo">Load demo names</button>')) +
    `<div class="panel"><div class="toolbar"><input class="search" id="eq" type="search" autocomplete="off" placeholder="Search by name, employee no, mobile, NSSF, SHIF, KRA PIN or designation" aria-label="Search employees" value="${esc(state.eq || '')}"><span class="muted" id="ecount"></span></div>` +
    `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Employee no</th><th>Mobile</th><th>NSSF no</th><th>SHIF no</th><th>KRA PIN</th><th>Designation</th></tr></thead><tbody id="eRows"></tbody></table></div></div>`;
}
function drawEmp() {
  const el = $('#eRows'); if (!el) return;
  const q = uKey(state.eq), all = empRows(), rows = all.filter(r => !q || [r.name, r.no, r.phone, r.nssf, r.shif, r.kra, r.des].join(' ').toLowerCase().includes(q));
  $('#ecount').textContent = rows.length + ' of ' + all.length;
  el.innerHTML = rows.map(r => `<tr><td>${esc(r.name)}${r.demo ? ' <span class="pill info">Demo</span>' : ''}</td><td>${hv(r.no)}</td><td>${hv(r.phone)}</td><td>${hv(r.nssf)}</td><td>${hv(r.shif)}</td><td>${hv(r.kra)}</td><td>${hv(r.des)}</td></tr>`).join('') || `<tr><td class="empty" colspan="7">${all.length ? 'No employee matches your search.' : 'No employees yet.'}</td></tr>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-eact]'); if (!b || !user || !(user.role === 'admin' || isHR())) return;
  if (b.dataset.eact === 'demo') {
    if (db.empDemo.length) return;
    db.empDemo = [['Moses Odhiambo', 'DEMO-001', '0712 345 601', '2011001', 'SHIF-7001', 'A112233441B', 'Senior Security Officer'], ['Lydia Wanjala', 'DEMO-002', '0723 456 702', '2011002', 'SHIF-7002', 'A112233442C', 'Security Officer'], ['Ibrahim Hassan', 'DEMO-003', '0734 567 803', '2011003', 'SHIF-7003', 'A112233443D', 'Security Officer supervisor'], ['Naomi Kiprop', 'DEMO-004', '0745 678 904', '2011004', 'SHIF-7004', 'A112233444E', 'Dog handler'], ['Stephen Oloo', 'DEMO-005', '0756 789 005', '2011005', 'SHIF-7005', 'A112233445F', 'Reliever Security Officer'], ['Faith Wambui', 'DEMO-006', '0767 890 106', '2011006', 'SHIF-7006', 'A112233446G', 'Control room operator'], ['Brian Kimani', 'DEMO-007', '0778 901 207', '2011007', 'SHIF-7007', 'A112233447H', 'Night patrol Security Officer'], ['Agnes Nyambura', 'DEMO-008', '0789 012 308', '2011008', 'SHIF-7008', 'A112233448J', 'Field officer']]
      .map(x => ({ id: uid(), name: x[0], no: x[1], phone: x[2], nssf: x[3], shif: x[4], kra: x[5], des: x[6] }));
    save(); render(); toast('Demo names loaded');
  } else if (b.dataset.eact === 'undemo') { db.empDemo = []; save(); render(); toast('Demo names removed'); }
});
document.addEventListener('input', e => { if (e.target.id === 'eq') { state.eq = e.target.value; drawEmp(); } });


/* ---------- Shift dashboard: TYPE OF SHIFTS and SHIFT LIST ---------- */
const shTypes = () => { if (!Array.isArray(db.shiftTypes) || db.shiftTypes.length !== 2) db.shiftTypes = [{ name: 'Day', from: '06:00', to: '18:00' }, { name: 'Night', from: '18:00', to: '06:00' }]; return db.shiftTypes; };
const dshIco = p => `<svg viewBox="0 0 48 48" width="62" height="62" fill="#e4e8e4" stroke="#5a5f5a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${p}</svg>`;
function dshTop(title) {
  const strip = ['<path d="M24 4 L40 10 V25 C40 34 33 40 24 44 C15 40 8 34 8 25 V10 Z"/><circle cx="24" cy="21" r="4"/><path d="M24 25 V32"/>', '<rect x="4" y="12" width="26" height="14" rx="3"/><circle cx="14" cy="19" r="4"/><path d="M30 16 L42 10 V28 L30 22M12 26 V38 H26"/>', '<rect x="10" y="22" width="28" height="20" rx="3"/><path d="M15 22 V15 a9 9 0 0 1 18 0 V22"/><circle cx="24" cy="31" r="3"/>', '<path d="M6 42 V19 L24 6 L42 19 V42 Z"/><rect x="16" y="24" width="16" height="10"/><path d="M3 42 H45"/>', '<rect x="12" y="14" width="22" height="28" rx="3"/><path d="M30 14 V4"/><circle cx="23" cy="26" r="5"/><path d="M17 36 H29"/>'].map(dshIco).join('');
  return `<div class="dsh-top"><img class="dsh-logo" src="${esc(coLogo())}" alt="${esc(co().name)}"><div class="dsh-mid"><div class="dsh-title">${esc(title)}</div><div class="dsh-user">Logged in: ${esc(fullName(user).toUpperCase())} (${esc((user.dept || user.role).toUpperCase())})</div></div><div class="dsh-strip">${strip}</div><button class="dsh-btn dsh-out" data-act="signout">LOG OUT</button></div>`;
}
function shiftDash() {
  const v = state.shv === 'types' ? 'types' : 'changes', bt = (t, a, on) => `<button class="dsh-btn${on ? ' on' : ''}" ${a}>${t}</button>`, ed = can('edit'), demo = db.shiftDemo.length > 0;
  const searchRow = `<div class="dsh-search"><label for="shq">SEARCH SECURITY OFFICER:</label><input id="shq" type="search" autocomplete="off" placeholder="Name, number, assignment or reason" value="${esc(state.q.shifts || '')}"><span class="muted" id="shcount"></span>` +
    (ed ? bt('CHANGE SHIFT', 'data-shact="open"') : '') + (demo ? bt('REMOVE DEMO LIST', 'data-shdemo="off"') : bt('LOAD DEMO LIST', 'data-shdemo="on"')) + `</div>`;
  let body;
  if (v === 'types') {
    const gs = shiftGuards();
    body = `<div class="dsh-sec">TYPE OF SHIFTS</div><div class="sh-cards">` + SHIFTS.map(s => {
      const t = shTypes().find(x => x.name === s), list = gs.filter(g => shiftOf(g.id) === s);
      return `<div class="sh-card ${s.toLowerCase()}"><div class="sh-title">${s.toUpperCase()} SHIFT</div><div class="sh-hours"><label>From<input type="time" data-sty="${s}" data-f="from" value="${t.from}"${ed ? '' : ' disabled'}></label><label>To<input type="time" data-sty="${s}" data-f="to" value="${t.to}"${ed ? '' : ' disabled'}></label></div><div class="sh-num">${list.length}<small>Security Officer${list.length === 1 ? '' : 's'} on this shift</small></div><div class="sh-names">${list.map(g => esc(g.name)).join(', ') || '—'}</div></div>`;
    }).join('') + `</div><p class="dsh-note">Set the hours of each shift to match your roster. To move a Security Officer between Day and Night, open Shift changes + reasons and press Change shift.</p>` + searchRow +
      SHIFTS.map(s => `<div class="dsh-sec">${s.toUpperCase()} SHIFT SECURITY OFFICERS <span class="muted" id="shn${s}"></span></div><div class="dsh-tbl tall wide"><table><thead><tr><th>SECURITY OFFICER</th><th>SECURITY OFFICER NO</th><th>CURRENT ASSIGNMENT</th><th>STATUS</th><th>ON THIS SHIFT SINCE</th></tr></thead><tbody id="shb${s}"></tbody></table></div>`).join('');
  } else {
    body = `<div class="dsh-sec">SHIFT CHANGES + REASONS</div>` + searchRow +
      `<div class="dsh-tbl tall wide"><table><thead><tr><th>DATE</th><th>SECURITY OFFICER</th><th>CHANGE</th><th>REASON (SUPERVISOR REPORT)</th><th>CHANGED BY</th></tr></thead><tbody id="shcb"></tbody></table></div>`;
  }
  return `<div class="dsh">${dshTop('SHIFT DASHBOARD')}<div class="dsh-backrow"><button class="dsh-btn" data-page="overview">← BACK TO DASHBOARD</button></div><div class="dsh-btns">${bt('TYPE OF SHIFTS', 'data-shv="types"', v === 'types')}${bt('SHIFT CHANGES + REASONS', 'data-shv="changes"', v === 'changes')}</div>${body}</div>`;
}
function drawShifts() {
  const q = (state.q.shifts || '').trim().toLowerCase(), all = shiftGuards();
  if ($('#shcb')) {
    const rows = []; db.guards.forEach(g => (g.shiftLog || []).forEach(x => rows.push({ g, x })));
    const sh = rows.sort((a, b) => String(b.x.at).localeCompare(String(a.x.at))).filter(({ g, x }) => !q || [g.name, g.idno, x.from, x.to, x.reason, x.by].join(' ').toLowerCase().includes(q));
    $('#shcb').innerHTML = sh.length ? sh.map(({ g, x }) => `<tr><td>${fmtD(x.date)}</td><td class="l">${esc(g.name)}</td><td>${esc(x.from)} → ${esc(x.to)}</td><td class="l">${x.reason ? esc(x.reason) : '<span class="muted">Not recorded</span>'}</td><td>${esc(x.by || '')}</td></tr>`).join('') : `<tr><td class="empty" colspan="5">${q ? 'No shift changes match your search.' : 'No shift changes recorded yet.'}</td></tr>`;
    $('#shcount').textContent = sh.length + ' change' + (sh.length === 1 ? '' : 's');
  }
  if (!$('#shnDay')) return;
  let shown = 0, total = all.length + db.shiftDemo.length;
  SHIFTS.forEach(s => {
    const gs = all.filter(g => shiftOf(g.id) === s && gMatch(g, q)), dm = db.shiftDemo.filter(x => x.shift === s && (!q || [x.name, x.no, x.assign].join(' ').toLowerCase().includes(q))); shown += gs.length + dm.length;
    $('#shn' + s).textContent = '(' + (gs.length + dm.length) + ' Security Officer' + (gs.length + dm.length === 1 ? '' : 's') + ')';
    $('#shb' + s).innerHTML = (gs.length + dm.length) ? gs.map(g => `<tr><td class="l"><button type="button" class="lnk" data-cact="gdet" data-id="${g.id}">${esc(g.name)}</button></td><td>${esc(g.idno)}</td><td class="l">${esc(curText(g.id) || (g.siteId ? nameOf('sites', g.siteId) : '—'))}</td><td>${pill(g.status)}</td><td>${fmtD(shiftSince(g.id))}</td></tr>`).join('') +
      dm.map(x => `<tr><td class="l">${esc(x.name)} <span class="pill info">Demo</span></td><td>${esc(x.no)}</td><td class="l">${esc(x.assign)}</td><td>${pill('Active')}</td><td>${fmtD(x.since)}</td></tr>`).join('')
      : `<tr><td class="empty" colspan="5">${q ? 'No ' + s.toLowerCase() + ' shift Security Officers match your search.' : 'No Security Officers on the ' + s.toLowerCase() + ' shift.'}</td></tr>`;
  });
  $('#shcount').textContent = q ? shown + ' of ' + total + ' Security Officers' : total + ' Security Officers';
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-shv],[data-shdemo]'); if (!b || !user) return;
  if (b.dataset.shv) { state.shv = b.dataset.shv; render(); return; }
  if (b.dataset.shdemo === 'on') {
    if (db.shiftDemo.length) return; const d = today();
    db.shiftDemo = [['Collins Otieno', 'DEMO-D21', 'Office Complex guarding', 'Day', -40], ['Susan Akinyi', 'DEMO-D22', 'Warehouse guarding', 'Day', -33], ['Paul Njoroge', 'DEMO-D23', 'Residential Estate guarding', 'Day', -21], ['Mercy Wairimu', 'DEMO-D24', 'Retail Centre guarding', 'Day', -14], ['Samson Kiplagat', 'DEMO-N31', 'Office Complex guarding', 'Night', -28], ['Dorcas Achieng', 'DEMO-N32', 'Warehouse guarding', 'Night', -17], ['Victor Mutua', 'DEMO-N33', 'Residential Estate guarding', 'Night', -9]]
      .map(x => ({ id: uid(), name: x[0], no: x[1], assign: x[2], shift: x[3], since: addDays(d, x[4]) }));
    save(); render(); toast('Demo shift list loaded');
  } else { db.shiftDemo = []; save(); render(); toast('Demo shift list removed'); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.sty || !can('edit')) return;
  const x = shTypes().find(y => y.name === t.dataset.sty); if (!x || !t.value) return;
  x[t.dataset.f] = t.value; save(); toast(x.name + ' shift hours saved');
});

/* ---------- Operations manager ---------- */
const OPS_PRI = ['Low', 'Medium', 'High', 'Critical'], OPS_ST = ['Open', 'In progress', 'Closed'];
const OPS = {
  visit: { btn: 'VISIT &amp; SITE DETAILS', title: 'VISIT & SITE DETAILS', noun: 'visit', add: '+ ADD', done: 'Done', h: 1, f: [
    { k: 'client', l: 'Client name', t: 'text', dl: 'opClients', req: 1 }, { k: 'site', l: 'Site', t: 'text', dl: 'opSites', req: 1 },
    { k: 'timein', l: 'Time in', t: 'time', req: 1 }, { k: 'timeout', l: 'Time out', t: 'time' },
    { k: 'mgrName', l: 'Visiting manager (name)', t: 'text', def: 'user', req: 1 }, { k: 'mgrTitle', l: 'Visiting manager (title)', t: 'text' },
    { k: 'date', l: 'Date of visit', t: 'date', req: 1 }, { k: 'location', l: 'Site location', t: 'text' },
    { k: 'supervisor', l: 'Security supervisor on duty', t: 'text' },
    { k: 'repName', l: 'Client rep. contacted (name)', t: 'text' }, { k: 'repTitle', l: 'Client rep. contacted (title)', t: 'text' },
    { k: 'guards', l: 'Security Officer force count', t: 'number' }],
    cols: [['CLIENT NAME', r => r.client], ['SITE', r => r.site], ['TIME IN', r => r.timein], ['TIME OUT', r => r.timeout], ['VISITING MANAGER (NAME & TITLE)', r => [r.mgrName, r.mgrTitle].filter(Boolean).join(' — ')],
      ['DATE OF VISIT', r => fmtD(r.date)], ['SITE LOCATION', r => r.location], ['SECURITY SUPERVISOR ON DUTY', r => r.supervisor], ['CLIENT REP. CONTACTED (NAME & TITLE)', r => [r.repName, r.repTitle].filter(Boolean).join(' — ')], ['SECURITY OFFICER FORCE COUNT', r => r.guards]] },
  risk: { btn: 'ON SITE SECURITY RISK', title: 'ON SITE SECURITY RISK', noun: 'risk', st: 1, f: [
    { k: 'date', l: 'Date noted', t: 'date', req: 1 }, { k: 'site', l: 'Site', t: 'text', dl: 'opSites', req: 1 }, { k: 'level', l: 'Risk level', t: 'sel', o: OPS_PRI, req: 1 },
    { k: 'risk', l: 'Security risk', t: 'area', req: 1 }, { k: 'action', l: 'Recommended action', t: 'area' }] },
  client: { btn: 'CLIENT FEEDBACK &amp; CONCERN', title: 'CLIENT FEEDBACK & CONCERN', noun: 'client feedback', st: 1, f: [
    { k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'client', l: 'Client', t: 'text', dl: 'opClients', req: 1 }, { k: 'contact', l: 'Contact person', t: 'text' },
    { k: 'kind', l: 'Type', t: 'sel', o: ['Feedback', 'Concern', 'Complaint', 'Compliment'], req: 1 }, { k: 'details', l: 'Details', t: 'area', req: 1 }, { k: 'action', l: 'Action taken', t: 'area' }] },
  action: { btn: 'ACTION ITEMS', title: 'ACTION ITEMS', noun: 'action item', st: 1, f: [
    { k: 'date', l: 'Date raised', t: 'date', req: 1 }, { k: 'item', l: 'Action item', t: 'area', req: 1 }, { k: 'owner', l: 'Owner', t: 'text', req: 1 },
    { k: 'due', l: 'Due date', t: 'date', req: 1 }, { k: 'priority', l: 'Priority', t: 'sel', o: OPS_PRI.slice(0, 3) }] },
  guard: { btn: 'SECURITY OFFICER/AGENT CONCERNS &amp; FIELD FEEDBACK', title: 'SECURITY OFFICER/AGENT CONCERNS & FIELD FEEDBACK', noun: 'Security Officer concern', st: 1, f: [
    { k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'person', l: 'Security Officer / agent', t: 'text', dl: 'opGuards', req: 1 }, { k: 'site', l: 'Site', t: 'text', dl: 'opSites' },
    { k: 'kind', l: 'Type', t: 'sel', o: ['Concern', 'Field feedback', 'Suggestion'], req: 1 }, { k: 'details', l: 'Details', t: 'area', req: 1 }, { k: 'action', l: 'Action taken', t: 'area' }] }
};
const OPS_KEYS = Object.keys(OPS);
const opsRows = t => db.opsRec.filter(r => r.type === t).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.created).localeCompare(String(a.created)));
function opsPage() {
  const v = OPS[state.opv] ? state.opv : 'visit', c = OPS[v], bt = (t, a, on) => `<button class="dsh-btn${on ? ' on' : ''}" ${a}>${t}</button>`;
  const fld = f => {
    const val = f.t === 'date' ? today() : f.def === 'user' ? esc(fullName(user)) : '', req = f.req ? ' required' : '', ls = f.dl ? ` list="${f.dl}" autocomplete="off"` : '';
    const inp = f.t === 'area' ? `<textarea name="${f.k}" rows="3"${req}></textarea>` : f.t === 'sel' ? `<span class="selbox"><select name="${f.k}"${req}><option value="">Select…</option>${f.o.map(o => `<option>${esc(o)}</option>`).join('')}</select></span>` : `<input type="${f.t}" name="${f.k}" value="${val}"${req}${ls}${f.t === 'number' ? ' min="0"' : ''}>`;
    return `<label class="${f.t === 'area' ? 'op-wide' : ''}">${f.l}${inp}</label>`;
  };
  const dls = `<datalist id="opClients">${db.clients.map(x => `<option value="${esc(x.name)}"></option>`).join('')}</datalist><datalist id="opSites">${db.sites.map(x => `<option value="${esc(x.name)}"></option>`).join('')}</datalist><datalist id="opGuards">${db.guards.map(g => `<option value="${esc(g.name)}"></option>`).join('')}</datalist>`;
  const form = state.opAdd ? `<div class="panel"><form id="opForm" autocomplete="off">${dls}<div class="op-form${c.h ? ' op-h' : ''}">${c.f.map(fld).join('')}</div><div class="op-acts"><button type="button" class="btn" data-opact="cancel">Cancel</button><button class="btn primary" type="submit">${c.done || 'Save ' + c.noun}</button></div></form></div>` : '';
  const heads = (c.cols ? c.cols.map(x => x[0]) : c.f.map(f => f.l.toUpperCase())).concat(c.st ? ['STATUS'] : [], can('delete') ? [''] : []);
  return `<div class="dsh">${dshTop('OPERATIONS DASHBOARD')}<div class="dsh-backrow"><button class="dsh-btn" data-page="overview">← BACK TO DASHBOARD</button></div>` +
    `<div class="dsh-btns op-tabs">${OPS_KEYS.map(k => bt(OPS[k].btn, `data-opsv="${k}"`, k === v)).join('')}</div>` +
    `<div class="dsh-sec">${esc(c.title)}</div><div class="dsh-search"><label for="opq">SEARCH:</label><input id="opq" type="search" autocomplete="off" placeholder="Search ${c.noun} records" value="${esc(state.q.ops || '')}"><button type="button" class="dsh-btn" data-opact="search">SEARCH</button><span class="muted" id="opcount"></span>${bt(state.opAdd ? 'CLOSE FORM' : c.add || '+ ADD ' + c.noun.toUpperCase(), 'data-opact="' + (state.opAdd ? 'cancel' : 'add') + '"')}</div>${form}` +
    `<div class="dsh-tbl tall wide"><table><thead><tr><th>${heads.join('</th><th>')}</th></tr></thead><tbody id="opb"></tbody></table></div></div>`;
}
function drawOps() {
  if (!$('#opb')) return;
  const v = OPS[state.opv] ? state.opv : 'visit', c = OPS[v], q = (state.q.ops || '').trim().toLowerCase(), all = opsRows(v), t = today();
  const rows = all.filter(r => !q || c.f.map(f => r[f.k]).concat(r.status).join(' ').toLowerCase().includes(q)), cols = (c.cols ? c.cols.length : c.f.length) + (c.st ? 1 : 0) + (can('delete') ? 1 : 0);
  $('#opcount').textContent = q ? rows.length + ' of ' + all.length : all.length + ' record' + (all.length === 1 ? '' : 's');
  $('#opb').innerHTML = rows.length ? rows.map(r => '<tr>' + (c.cols ? c.cols.map(x => `<td>${esc(x[1](r) || '') || '—'}</td>`) : c.f.map(f => {
    const x = r[f.k] || ''; let cell = f.t === 'date' ? fmtD(x) : esc(x);
    if (v === 'action' && f.k === 'due' && r.status !== 'Closed' && x && x < t) return `<td class="lv-red">${cell}</td>`;
    if (f.k === 'level' || f.k === 'priority') return `<td>${pill(x)}</td>`;
    return `<td class="${f.t === 'area' ? 'l' : ''}">${cell || '—'}</td>`;
  })).join('') + (c.st ? `<td><span class="selbox"><select data-opst="${r.id}" ${can('edit') ? '' : 'disabled'}>${OPS_ST.map(o => `<option${(r.status || 'Open') === o ? ' selected' : ''}>${o}</option>`).join('')}</select></span></td>` : '') + (can('delete') ? `<td><button type="button" class="btn" data-opdel="${r.id}">Delete</button></td>` : '') + '</tr>').join('') : `<tr><td class="empty" colspan="${cols}">${q ? 'No records match your search.' : 'No records yet. Press + ADD ' + c.noun.toUpperCase() + ' to start.'}</td></tr>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-opsv],[data-opact],[data-opdel]'); if (!b || !user) return;
  if (b.dataset.opsv) { state.opv = b.dataset.opsv; state.opAdd = false; state.q.ops = ''; if (state.page === 'ops') render(); else if (location.hash.slice(1) === 'ops') route(); else location.hash = 'ops'; return; }
  if (b.dataset.opact === 'search') drawOps(); else if (b.dataset.opact === 'add') { state.opAdd = true; render(); } else if (b.dataset.opact === 'cancel') { state.opAdd = false; render(); }
  else if (b.dataset.opdel && can('delete') && confirm('Delete this record?')) { db.opsRec = db.opsRec.filter(r => r.id !== b.dataset.opdel); save(); drawOps(); toast('Record deleted'); }
});
document.addEventListener('input', e => { if (e.target.id === 'opq') { state.q.ops = e.target.value; drawOps(); } });
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.opst || !can('edit')) return;
  const r = db.opsRec.find(x => x.id === t.dataset.opst); if (r) { r.status = t.value; save(); drawOps(); toast('Status updated'); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'opForm') return; e.preventDefault();
  const c = OPS[state.opv], f = new FormData(e.target), rec = { id: uid(), type: state.opv, created: new Date().toISOString(), by: user.name };
  c.f.forEach(x => { rec[x.k] = String(f.get(x.k) || '').trim(); });
  if (c.st) rec.status = 'Open';
  db.opsRec.push(rec); save(); state.opAdd = false; render(); toast(c.done ? 'Done, saved to the list' : 'Saved');
});

function assignmentsPage() {
  const rows = db.clients.map(c => {
    const ids = Array.from(new Set([].concat(c.dayGuardIds || [], c.nightGuardIds || []))), gs = ids.map(id => db.guards.find(g => g.id === id)).filter(g => g && g.status !== 'Terminated');
    const sh = id => (c.nightGuardIds || []).includes(id) ? 'Night' : 'Day';
    return { c, gs, html: `<tr><td class="l">${esc(c.name)}</td><td class="l">${esc(c.assignment || '—')}</td><td class="l">${esc(nameOf('areas', c.areaId))}</td><td>${gs.length}</td><td class="l">${gs.map(g => esc(g.name) + ' <small>(' + sh(g.id) + ' shift)</small>').join(', ') || '—'}</td></tr>` };
  });
  const card = (l, n) => `<div class="dsh-card"><span class="dsh-lbl">${l}</span><div class="dsh-num">${n}</div></div>`;
  return `<div class="dsh">${dshTop('ASSIGNMENTS DASHBOARD')}<div class="dsh-backrow"><button class="dsh-btn" data-page="overview">← BACK TO DASHBOARD</button></div>` +
    `<div class="dsh-cards two">${card('ASSIGNMENTS', rows.length)}${card('SECURITY OFFICERS ASSIGNED', rows.reduce((n, r) => n + r.gs.length, 0))}</div>` +
    `<div class="dsh-sec">ASSIGNMENTS</div><div class="dsh-tbl tall wide"><table><thead><tr><th>CLIENT</th><th>ASSIGNMENT</th><th>AREA</th><th>TOTAL SECURITY OFFICERS</th><th>SECURITY OFFICERS AND SHIFT</th></tr></thead><tbody>${rows.map(r => r.html).join('') || '<tr><td class="empty" colspan="5">No assignments yet.</td></tr>'}</tbody></table></div></div>`;
}
/* ---------- Cases (HR) ---------- */
const CASE_FORUMS = ['KPSWU', 'County Labour Office', 'High Court', 'Employment & Labour Relations Court'], CASE_SIDES = ['Plaintiff', 'Defendant'], CASE_ST = ['Open', 'In progress', 'Closed'];
const SIDE_LBL = { Plaintiff: 'Plaintiff (complainant)', Defendant: 'Defendant (accused)' };
const CASE_DEMO = [['Moses Odhiambo', 'DEMO-001', '0712 345 601', '2011001', 'SHIF-7001', 'A112233441B', 'Senior Security Officer', 'Current employee'], ['Lydia Wanjala', 'DEMO-002', '0723 456 702', '2011002', 'SHIF-7002', 'A112233442C', 'Security Officer', 'Current employee'],
  ['Ibrahim Hassan', 'DEMO-003', '0734 567 803', '2011003', 'SHIF-7003', 'A112233443D', 'Security Officer supervisor', 'Current employee'], ['Naomi Kiprop', 'DEMO-004', '0745 678 904', '2011004', 'SHIF-7004', 'A112233445F', 'Reliever Security Officer', 'Former employee'],
  ['Faith Wambui', 'DEMO-005', '0756 789 005', '2011005', 'SHIF-7005', 'A112233446G', 'Night patrol Security Officer', 'Former employee'], ['Agnes Nyambura', 'DEMO-006', '0767 890 106', '2011006', 'SHIF-7006', 'A112233447H', 'Control room operator', 'Former employee'],
  ['Peter Kamau', 'DEMO-007', '0778 901 207', '2011007', 'SHIF-7007', 'A112233448J', 'Accounts clerk', 'Former employee']];
const caseN = (f, s) => db.caseFiles.filter(c => (!f || c.forum === f) && (!s || c.side === s) && c.status !== 'Closed').length;
const caseEmps = () => {
  const r = [], ci = { 'Current employee': 'success', 'Former employee': 'warning' };
  db.guards.forEach(g => r.push({ name: g.name, no: g.idno, phone: g.phone, nssf: g.nssf, shif: g.shif, kra: g.kra, des: g.designation || 'Security Officer', idt: g.status === 'Terminated' ? 'Former employee' : 'Current employee' }));
  db.staff.forEach(s => r.push({ name: fullName(s), no: s.mno || s.idno, phone: s.phone, nssf: s.nssf, shif: s.shif, kra: s.kra, des: s.designation, idt: s.status === 'Resigned' ? 'Former employee' : 'Current employee', on: s.status === 'Resigned' ? s.resignDate : '' }));
  if (!db.caseDemoOff.length) CASE_DEMO.forEach(x => r.push({ name: x[0], no: x[1], phone: x[2], nssf: x[3], shif: x[4], kra: x[5], des: x[6], idt: x[7], demo: true }));
  return r.map(x => Object.assign(x, { tone: ci[x.idt] })).sort((a, b) => String(a.name).localeCompare(String(b.name)));
};
const idName = v => v === 'Resigned ' + 'employee' ? 'Former employee' : v;
const idPill = x => `<span class="pill ${({ 'Current employee': 'success', 'Former employee': 'warning' })[idName(x.idt)] || 'info'}">${esc(idName(x.idt))}</span>`;
function casesPage() {
  const v = state.cv || 'home', f = state.cf, sd = state.cs, fi = CASE_FORUMS.indexOf(f), bt = (t, a, cls) => `<button type="button" class="dsh-btn ${cls || ''}" ${a}>${t}</button>`;
  const crumb = ['CASES'].concat(v !== 'home' ? ['ACTIVE CASES'] : [], v === 'forum' || v === 'list' ? [f.toUpperCase()] : [], v === 'list' ? [SIDE_LBL[sd].toUpperCase()] : []).map(esc).join(' › ');
  let nav, body = '';
  if (v === 'home') nav = bt('← BACK TO DASHBOARD', 'data-page="overview"');
  else if (v === 'active') nav = bt('‹ BACK TO CASES', 'data-csv="home"');
  else if (v === 'forum') nav = bt('‹ BACK TO ACTIVE CASES', 'data-csv="active"');
  else if (state.cfo) nav = bt('‹ BACK TO ' + SIDE_LBL[sd].toUpperCase(), 'data-cfcancel="1"');
  else nav = bt('‹ BACK TO ' + f.toUpperCase(), `data-csv="forum" data-csf="${fi}"`);
  if (v === 'home') body = `<div class="dsh-btns">${bt('ACTIVE CASES (' + caseN() + ')', 'data-csv="active"')}</div>`;
  else if (v === 'active') body = `<div class="dsh-btns cs-forums">${CASE_FORUMS.map((x, i) => bt(esc(x.toUpperCase()) + ' (' + caseN(x) + ')', `data-csv="forum" data-csf="${i}"`, 'cs-small')).join('')}</div>`;
  else if (v === 'forum') body = `<div class="dsh-btns">${CASE_SIDES.map(x => bt(SIDE_LBL[x].toUpperCase() + ' (' + caseN(f, x) + ')', `data-csv="list" data-csf="${fi}" data-css="${x}"`)).join('')}</div>`;
  else if (state.cfo) body = caseForm();
  else {
    const lbl = SIDE_LBL[sd].toUpperCase(), demoOn = !db.caseDemoOff.length;
    const tfld = (k, l, req) => `<label>${l}<input name="${k}"${req ? ' required' : ''}></label>`;
    const tform = state.tpAdd ? `<div class="panel"><form id="tpForm" autocomplete="off"><div class="op-form op-h">${tfld('name', 'Name', 1)}${tfld('idno', 'ID no.', 1)}${tfld('phone', 'Mobile')}${tfld('company', 'Company name (if any)')}</div><div class="op-acts"><button type="button" class="btn" data-csact="tpcancel">Cancel</button><button class="btn primary" type="submit">Done</button></div></form></div>` : '';
    body = repPanel(lbl) + `<p class="dsh-note">Search a name below and click it to open the case file.</p><div class="dsh-sec">${lbl}: EMPLOYEES</div><div class="dsh-search"><label for="cseq">SEARCH:</label><input id="cseq" type="search" autocomplete="off" placeholder="Name, employee no, mobile, NSSF, SHIF, KRA PIN, designation or identity" value="${esc(state.q.cse || '')}"><span class="muted" id="csecount"></span>${bt(demoOn ? 'REMOVE DEMO NAMES' : 'LOAD DEMO NAMES', 'data-csact="demo"')}</div>` +
      `<div class="dsh-tbl tall wide"><table><thead><tr><th>NAME</th><th>EMPLOYEE NO</th><th>MOBILE</th><th>NSSF NO</th><th>SHIF NO</th><th>KRA PIN</th><th>DESIGNATION</th><th>IDENTITY</th></tr></thead><tbody id="cseb"></tbody></table></div>` +
      `<div class="dsh-sec">${lbl}: THIRD PARTIES</div><div class="dsh-search"><label for="cstq">SEARCH:</label><input id="cstq" type="search" autocomplete="off" placeholder="Name, ID no, mobile or company" value="${esc(state.q.cst || '')}"><span class="muted" id="cstcount"></span>${bt(state.tpAdd ? 'CLOSE FORM' : '+ ADD', 'data-csact="' + (state.tpAdd ? 'tpcancel' : 'tpadd') + '"')}</div>${tform}` +
      `<div class="dsh-tbl tall wide"><table><thead><tr><th>NAME</th><th>ID NO.</th><th>MOBILE</th><th>COMPANY NAME</th>${can('delete') ? '<th></th>' : ''}</tr></thead><tbody id="cstb"></tbody></table></div>` +
      `<div class="dsh-sec">${lbl}: CASE FILES</div><div class="dsh-search"><label for="csq">SEARCH:</label><input id="csq" type="search" autocomplete="off" placeholder="Search case files" value="${esc(state.q.cases || '')}"><span class="muted" id="cscount"></span></div>` +
      `<div class="dsh-tbl tall wide"><table><thead><tr><th>NAME</th><th>IDENTITY</th><th>NATURE OF CASE / DEMAND</th><th>NEXT HEARING / JUDGEMENT</th><th>HR HANDLING</th><th>DATE</th><th>STATUS</th><th></th></tr></thead><tbody id="csb"></tbody></table></div>`;
  }
  return `<div class="dsh">${dshTop('CASES DASHBOARD')}<div class="dsh-backrow">${nav}</div><div class="dsh-sec">${crumb}</div>${body}</div>`;
}
function caseForm() {
  const o = state.cfo, ex = o.id ? db.caseFiles.find(c => c.id === o.id) : null, p = ex ? ex.party : o.party, g = (k, d) => esc(ex && ex[k] != null ? ex[k] : d || '');
  const col = (k, t, dn, dorg, ol) => `<div class="cf-col"><h4>${t}</h4><label>Name<input name="${k}_name" value="${g(k + '_name', dn)}"></label><label>${ol || 'Organization'}<input name="${k}_org" value="${g(k + '_org', dorg)}"></label><label>Signature<input name="${k}_sig" value="${g(k + '_sig')}" placeholder="Type the full name to sign"></label></div>`;
  return `<div class="dsh-sec">CASE FILE</div><div class="dsh-sec">1. ${esc(SIDE_LBL[state.cs]).toUpperCase()}</div><div class="cf-party"><div><span>NAME</span><b>${esc(p.name)}</b></div><div><span>${p.kind === 'Third party' ? 'ID NO.' : 'EMPLOYEE NO'}</span><b>${esc(p.no || '—')}</b></div><div><span>MOBILE</span><b>${esc(p.phone || '—')}</b></div><div><span>${p.kind === 'Third party' ? 'COMPANY' : 'DESIGNATION'}</span><b>${esc(p.des || '—')}</b></div><div><span>IDENTITY</span><b>${idPill(p)}</b></div></div>` +
    `<div class="panel"><form id="cfForm" autocomplete="off"><label class="cf-row">2. NATURE OF CASE / DEMAND<textarea name="nature" rows="6" placeholder="Write the statement here">${g('nature')}</textarea></label>` +
    `<label class="cf-row">3. REMEDIES SOUGHT<textarea name="remedies" rows="5" placeholder="Write the remedies sought here">${g('remedies')}</textarea></label>` +
    `<div class="dsh-sec">4. CASE HANDLING</div><div class="cf-hand">${col('hr', '(a) HR', ex ? '' : fullName(user), ex ? '' : co().name)}${col('lawyer', '(b) LAWYER', '', '', 'Law firm')}${col('others', '(c) OTHERS')}</div>` +
    `<label class="cf-row">5. NEXT HEARING / JUDGEMENT<textarea name="next" rows="5" placeholder="Write the next hearing date, or the judgement, here">${g('next')}</textarea></label>` +
    `<div class="op-acts"><button type="button" class="btn" data-cfcancel="1">Cancel</button>${ex ? '<button type="button" class="btn" data-cfnew="1">+ New case for this person</button><button type="button" class="btn" data-cfpdf="make">PDF</button>' : ''}<button class="btn primary" type="submit">Save</button></div><div class="op-acts" id="cfPdfActs" hidden><button type="button" class="btn" data-cfpdf="print">Open / Print</button><button type="button" class="btn" data-cfpdf="share">Share to WhatsApp</button><button type="button" class="btn" data-cfpdf="save">Download</button></div></form></div>`;
}
const localDay = v => new Date(v).toLocaleDateString('en-CA');
const rp = () => state.rp || (state.rp = { q: '', from: '', to: '', all: false });
function repRows() {
  const r = rp(), q = r.q.trim().toLowerCase();
  return db.caseFiles.filter(c => { const d = localDay(c.created); return c.side === state.cs && (r.all || c.forum === state.cf) && (!r.from || d >= r.from) && (!r.to || d <= r.to) && (!q || [c.party.name, c.party.no, c.forum, c.status || 'Open', c.nature, c.remedies, c.next, c.hr_name, c.lawyer_name, c.lawyer_org, c.others_name, c.others_org].join(' ').toLowerCase().includes(q)); }).sort((a, b) => String(b.created).localeCompare(String(a.created)));
}
const repCells = c => [c.party.name + (c.party.no ? '\n' + c.party.no : ''), c.forum + '\n' + (c.status || 'Open') + '\n' + fmtD(localDay(c.created)), c.nature || '-', c.remedies || '-',
  [['HR', 'hr'], ['Lawyer', 'lawyer'], ['Others', 'others']].filter(([, k]) => c[k + '_name'] || c[k + '_org']).map(([t, k]) => t + ': ' + [c[k + '_name'], c[k + '_org']].filter(Boolean).join(', ')).join('\n') || '-', c.next || '-'];
const REP_HEAD = ['NAME', 'CASE FILE', 'NATURE OF CASE', 'REMEDIES', 'CASE HANDLING', 'NEXT HEARING'];
function repPanel(lbl) {
  const r = rp(), btn = (a, t) => `<button type="button" class="dsh-btn cs-small" data-rp="${a}" style="width:auto">${t}</button>`;
  return `<div class="dsh-sec">${lbl}: REPORT</div><div class="dsh-search"><label for="rpq">SEARCH:</label><input id="rpq" data-rpf="q" type="search" autocomplete="off" placeholder="Search reported cases" value="${esc(r.q)}"></div>` +
    `<div class="op-acts" style="justify-content:flex-start;flex-wrap:wrap;align-items:center"><label>From <input type="date" data-rpf="from" value="${r.from}"></label><label>To <input type="date" data-rpf="to" value="${r.to}"></label><button type="button" class="btn" data-rp="today">Today</button><button type="button" class="btn" data-rp="clear">All dates</button><label><input type="checkbox" data-rpf="all"${r.all ? ' checked' : ''}> All forums</label><span class="muted" id="rpcount"></span></div>` +
    `<div class="dsh-tbl tall wide"><table><thead><tr>${REP_HEAD.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody id="rpb"></tbody></table></div>` +
    `<div class="op-acts"><button type="button" class="btn primary" data-rp="make">PDF</button></div><div class="op-acts" id="rpActs" hidden><button type="button" class="btn" data-rp="print">Open / Print</button><button type="button" class="btn" data-rp="share">Share to WhatsApp</button><button type="button" class="btn" data-rp="save">Download</button></div>`;
}
let repOut = null;
function drawRep() {
  if (!$('#rpb')) return; repOut = null; $('#rpActs').hidden = true;
  const rows = repRows(); $('#rpcount').textContent = rows.length + ' case' + (rows.length === 1 ? '' : 's');
  $('#rpb').innerHTML = rows.length ? rows.map(c => `<tr>${repCells(c).map(t => `<td class="l" style="white-space:pre-line;vertical-align:top">${esc(t)}</td>`).join('')}</tr>`).join('') : '<tr><td class="empty" colspan="6">No cases for this search and dates</td></tr>';
}
async function repPdf() {
  const r = rp(), rows = repRows(), doc = PdfDoc(true);
  await pdfHead(doc);
  doc.rule(); doc.text(SIDE_LBL[state.cs].toUpperCase() + ' REPORT - ' + (r.all ? 'All forums' : state.cf), { size: 13, bold: true });
  doc.text('Period: ' + (r.from || r.to ? (r.from ? fmtD(r.from) : 'start') + ' to ' + (r.to ? fmtD(r.to) : 'date') : 'All dates') + (r.q.trim() ? '   Search: ' + r.q.trim() : '') + '   Total: ' + rows.length, { gap: 8 });
  doc.table(REP_HEAD, rows.map(repCells), [100, 85, 160, 140, 140, 132]);
  return { name: state.cs + '-report-' + today() + '.pdf', blob: doc.build() };
}
async function pdfAct(a, out) {
  const { name, blob } = out, keep = () => download(name, blob, 'application/pdf');
  if (a === 'save') return keep();
  if (a === 'print') { const u = URL.createObjectURL(blob), w = window.open(u, '_blank'); if (!w) keep(); setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
  const file = new File([blob], name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: name });
  else { keep(); toast('PDF downloaded. Attach it in WhatsApp.'); }
}
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.rpf; if (!k) return; rp()[k] = k === 'all' ? e.target.checked : e.target.value; drawRep(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-rp]'); if (!b || !user || !allowed('cases')) return; const a = b.dataset.rp, r = rp();
  try {
    if (a === 'today' || a === 'clear') { r.from = r.to = a === 'today' ? localDay(Date.now()) : ''; render(); return; }
    if (a === 'make') { if (!repRows().length) return toast('There are no cases to put in a PDF'); repOut = await repPdf(); $('#rpActs').hidden = false; return toast('PDF ready'); }
    if (repOut) await pdfAct(a, repOut);
  } catch (err) { if (err.name !== 'AbortError') toast('PDF problem: ' + err.message); }
});
function drawCases() {
  drawRep();
  if (!$('#csb')) return;
  if ($('#cseb')) {
    const q = (state.q.cse || '').trim().toLowerCase(), all = caseEmps(), rows = all.filter(x => !q || [x.name, x.no, x.phone, x.nssf, x.shif, x.kra, x.des, x.idt].join(' ').toLowerCase().includes(q));
    $('#csecount').textContent = q ? rows.length + ' of ' + all.length : all.length + ' name' + (all.length === 1 ? '' : 's');
    $('#cseb').innerHTML = rows.length ? rows.map(x => `<tr><td class="l"><button type="button" class="lnk" data-cfp="e|${encodeURIComponent(x.name)}|${encodeURIComponent(x.no || '')}">${esc(x.name)}</button>${x.demo ? ' <span class="pill info">Demo</span>' : ''}</td><td>${esc(x.no || '—')}</td><td>${esc(x.phone || '—')}</td><td>${esc(x.nssf || '—')}</td><td>${esc(x.shif || '—')}</td><td>${esc(x.kra || '—')}</td><td class="l">${esc(x.des || '—')}</td><td>${idPill(x)}${x.on ? ' <small class="muted">' + fmtD(x.on) + '</small>' : ''}</td></tr>`).join('') : `<tr><td class="empty" colspan="8">${q ? 'No employee matches your search.' : 'No names yet.'}</td></tr>`;
  }
  if ($('#cstb')) {
    const q = (state.q.cst || '').trim().toLowerCase(), all = db.thirdParty.filter(t => t.forum === state.cf && t.side === state.cs), rows = all.filter(t => !q || [t.name, t.idno, t.phone, t.company].join(' ').toLowerCase().includes(q));
    $('#cstcount').textContent = q ? rows.length + ' of ' + all.length : all.length + ' ' + (all.length === 1 ? 'person' : 'people');
    $('#cstb').innerHTML = rows.length ? rows.map(t => `<tr><td class="l"><button type="button" class="lnk" data-cfp="t|${t.id}">${esc(t.name)}</button></td><td>${esc(t.idno)}</td><td>${esc(t.phone || '—')}</td><td class="l">${esc(t.company || '—')}</td>${can('delete') ? `<td><button type="button" class="btn" data-tpdel="${t.id}">Delete</button></td>` : ''}</tr>`).join('') : `<tr><td class="empty" colspan="${can('delete') ? 5 : 4}">${q ? 'No third party matches your search.' : 'No third parties yet. Press + ADD to record one.'}</td></tr>`;
  }
  const q = (state.q.cases || '').trim().toLowerCase(), all = db.caseFiles.filter(c => c.forum === state.cf && c.side === state.cs).sort((a, b) => String(b.updated || b.created).localeCompare(String(a.updated || a.created)));
  const rows = all.filter(c => !q || [c.party.name, c.party.no, c.party.idt, c.nature, c.remedies, c.next, c.hr_name, c.lawyer_name, c.others_name, c.status].join(' ').toLowerCase().includes(q)), cut = t => { t = String(t || ''); return t.length > 90 ? t.slice(0, 90) + '…' : t || '—'; };
  $('#cscount').textContent = q ? rows.length + ' of ' + all.length : all.length + ' case file' + (all.length === 1 ? '' : 's');
  $('#csb').innerHTML = rows.length ? rows.map(c => `<tr><td class="l">${esc(c.party.name)}</td><td>${idPill(c.party)}</td><td class="l">${esc(cut(c.nature))}</td><td class="l">${esc(cut(c.next))}</td><td class="l">${esc(c.hr_name || '—')}</td><td>${fmtD(String(c.created).slice(0, 10))}</td><td><span class="selbox"><select data-csst="${c.id}" ${can('edit') ? '' : 'disabled'}>${CASE_ST.map(o => `<option${(c.status || 'Open') === o ? ' selected' : ''}>${o}</option>`).join('')}</select></span></td><td><button type="button" class="btn" data-cfopen="${c.id}">Open</button>${can('delete') ? ` <button type="button" class="btn" data-csdel="${c.id}">Delete</button>` : ''}</td></tr>`).join('') : `<tr><td class="empty" colspan="8">${q ? 'No case files match your search.' : 'No case files yet. Click a name above to open one.'}</td></tr>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-csv],[data-csact],[data-csdel],[data-tpdel],[data-cfp],[data-cfopen],[data-cfcancel]'); if (!b || !user) return; const d = b.dataset;
  if (d.csv) { state.cv = d.csv; if (d.csf !== undefined) state.cf = CASE_FORUMS[+d.csf]; if (d.css) state.cs = d.css; state.cfo = null; state.tpAdd = false; state.q.cases = ''; state.q.cse = ''; state.q.cst = ''; render(); window.scrollTo(0, 0); return; }
  if (d.cfcancel) { state.cfo = null; render(); window.scrollTo(0, 0); return; }
  if (d.cfopen) { state.cfo = { id: d.cfopen }; render(); window.scrollTo(0, 0); return; }
  if (d.cfp) {
    const [k, a, n] = d.cfp.split('|'); let p = null;
    if (k === 'e') { const x = caseEmps().find(r => r.name === decodeURIComponent(a) && String(r.no || '') === decodeURIComponent(n)); if (x) p = { kind: 'Employee', name: x.name, no: x.no || '', phone: x.phone || '', des: x.des || '', idt: x.idt }; }
    else { const t = db.thirdParty.find(r => r.id === a); if (t) p = { kind: 'Third party', name: t.name, no: t.idno, phone: t.phone || '', des: t.company || '', idt: 'Third party' }; }
    if (p) { const old = db.caseFiles.filter(c => c.forum === state.cf && c.side === state.cs && c.party.kind === p.kind && c.party.name === p.name && String(c.party.no || '') === String(p.no || '')).sort((a, b) => String(b.updated).localeCompare(String(a.updated)))[0]; state.cfo = old ? { id: old.id } : { party: p }; render(); window.scrollTo(0, 0); } return;
  }
  if (d.csact === 'demo') { db.caseDemoOff = db.caseDemoOff.length ? [] : [1]; save(); render(); }
  else if (d.csact === 'tpadd') { state.tpAdd = true; render(); } else if (d.csact === 'tpcancel') { state.tpAdd = false; render(); }
  else if (d.tpdel && can('delete') && confirm('Delete this third party?')) { db.thirdParty = db.thirdParty.filter(t => t.id !== d.tpdel); save(); drawCases(); toast('Third party deleted'); }
  else if (d.csdel && can('delete') && confirm('Delete this case file?')) { db.caseFiles = db.caseFiles.filter(c => c.id !== d.csdel); save(); drawCases(); toast('Case file deleted'); }
});
document.addEventListener('input', e => { const i = e.target.id; if (i === 'csq' || i === 'cseq' || i === 'cstq') { state.q[i === 'csq' ? 'cases' : i === 'cseq' ? 'cse' : 'cst'] = e.target.value; drawCases(); } });
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.csst || !can('edit')) return; const c = db.caseFiles.find(x => x.id === t.dataset.csst); if (c) { c.status = t.value; save(); drawCases(); toast('Status updated'); } });
document.addEventListener('submit', e => {
  const id = e.target.id;
  if (id === 'tpForm') { e.preventDefault(); const f = new FormData(e.target), t = { id: uid(), forum: state.cf, side: state.cs, created: new Date().toISOString(), by: user.name }; ['name', 'idno', 'phone', 'company'].forEach(k => { t[k] = String(f.get(k) || '').trim(); }); db.thirdParty.push(t); save(); state.tpAdd = false; render(); toast('Done, third party saved'); return; }
  if (id !== 'cfForm') return; e.preventDefault();
  const f = new FormData(e.target), o = state.cfo, now = new Date().toISOString(), ex = o.id ? db.caseFiles.find(c => c.id === o.id) : null, c = ex || { id: uid(), forum: state.cf, side: state.cs, party: o.party, status: 'Open', created: now, by: user.name };
  ['nature', 'remedies', 'next', 'hr_name', 'hr_org', 'hr_sig', 'lawyer_name', 'lawyer_org', 'lawyer_sig', 'others_name', 'others_org', 'others_sig'].forEach(k => { c[k] = String(f.get(k) || '').trim(); });
  c.updated = now; if (!ex) db.caseFiles.push(c); save(); state.cfo = { id: c.id }; render(); toast('Case file saved. Press PDF to print or share.');
});

/* ---------- Case file PDF ---------- */
const CREST_LOGO_JPG = 'data:image/jpeg;base64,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';
let casePdfOut = null;
const jpgLogo = src => new Promise(done => {
  const fall = () => done({ url: CREST_LOGO_JPG, w: 310, h: 400 });
  if (!/^data:/.test(src)) return fall();
  const im = new Image(); im.onerror = fall;
  im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0); done({ url: cv.toDataURL('image/jpeg', .92), w: im.width, h: im.height }); };
  im.src = src;
});
async function pdfHead(doc) {
  const k = db.company || {}, lg = await jpgLogo(coLogo()), scale = Math.min(1, 110 / lg.w, 90 / lg.h);
  doc.image(lg.url, lg.w, lg.h, '', scale);
  doc.text(co().name, { size: 17, bold: true, gap: 2 });
  [[k.box && (/^p\.?\s?o/i.test(k.box) ? k.box : 'P.O. Box ' + k.box), k.location, k.county].filter(Boolean).join(', '), [k.tel && 'Tel: ' + k.tel, k.mobile && 'Mobile: ' + k.mobile].filter(Boolean).join('  |  '), [k.website, k.email].filter(Boolean).join('  |  ')].forEach(l => { if (l) doc.text(l, { size: 9, gap: 0 }); });
}
async function casePdf(c) {
  const doc = PdfDoc(), p = c.party;
  await pdfHead(doc);
  doc.rule(); doc.text('CASE FILE', { size: 13, bold: true }); doc.text('1. ' + SIDE_LBL[c.side].toUpperCase(), { size: 11, bold: true });
  [['Forum', c.forum], ['Name', p.name], [p.kind === 'Third party' ? 'ID no' : 'Employee no', p.no], ['Mobile', p.phone], [p.kind === 'Third party' ? 'Company' : 'Designation', p.des], ['Identity', idName(p.idt)], ['Status', c.status || 'Open'], ['Date opened', fmtD(String(c.created).slice(0, 10))], ['Recorded by', c.by]].forEach(([l, v]) => doc.text(l + ': ' + (v || '-'), { gap: 0 }));
  const sec = (t, v) => { doc.ensure(60); doc.rule(); doc.text(t, { size: 11, bold: true }); if (v !== null) doc.text(v || '-'); };
  sec('2. NATURE OF CASE / DEMAND', c.nature); sec('3. REMEDIES SOUGHT', c.remedies); doc.ensure(130); sec('4. CASE HANDLING', null);
  [['hr', '(a) HR', 'Organization'], ['lawyer', '(b) Lawyer', 'Law firm'], ['others', '(c) Others', 'Organization']].forEach(([f, t, ol]) => {
    doc.ensure(100); doc.text(t, { bold: true, gap: 1 }); doc.text('Name: ' + (c[f + '_name'] || ''), { gap: 1 }); doc.text(ol + ': ' + (c[f + '_org'] || ''), { gap: 14 });
    doc.text('Signature: ' + (c[f + '_sig'] || '') + '  ______________________      Date: ______________', { gap: 8 });
  });
  sec('5. NEXT HEARING / JUDGEMENT', c.next);
  const name = 'case-' + String(p.name).replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + today() + '.pdf';
  return { name, blob: doc.build() };
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-cfpdf],[data-cfnew]'); if (!b || !user || !allowed('cases') || !state.cfo) return;
  const c = db.caseFiles.find(x => x.id === state.cfo.id); if (!c) return;
  if (b.dataset.cfnew) { state.cfo = { party: c.party }; render(); window.scrollTo(0, 0); return; }
  const a = b.dataset.cfpdf;
  try {
    if (a === 'make') { casePdfOut = await casePdf(c); $('#cfPdfActs').hidden = false; return toast('PDF ready (uses the last saved details)'); }
    if (!casePdfOut) return;
    await pdfAct(a, casePdfOut);
  } catch (err) { if (err.name !== 'AbortError') toast('PDF problem: ' + err.message); }
});
document.addEventListener('input', e => { if (e.target.closest('#cfForm')) { const r = $('#cfPdfActs'); if (r) r.hidden = true; casePdfOut = null; } });

/* ---------- Salary withhold ---------- */
const SW_REASONS = ['Deserter/Unauthorized absence, Alleged/confirmed sickness', 'Involved in an Incident e.g. theft, loss/damage of Company/client property etc.', 'Change of bank account', 'Final Dues including uniform Refund', 'Other reasons not mentioned Above'];
const swList = () => db.salaryHolds || (db.salaryHolds = []);
const swCanAdd = () => isField() || user.role === 'admin', swCanOk = () => isOps() || user.role === 'admin';
const swCanHr = () => isHR() || user.role === 'admin', swIsAcc = () => user && ['Accountant', 'Finance Manager'].includes(user.dept), swCanAct = () => swIsAcc() || user.role === 'admin';
const swSt = r => r.status || 'draft', SW_LBL = { draft: 'Not sent', pending: 'Waiting for Operation Manager', approved: 'Waiting for HR approval', hrApproved: 'Approved, waiting for Accounts', rejected: 'Not approved', actioned: 'Actioned' };
const swMine = r => (swSt(r) === 'pending' && isOps()) ? 'Waiting for approval' : (swSt(r) === 'approved' && isHR()) ? 'Waiting for your approval' : (swSt(r) === 'hrApproved' && swIsAcc()) ? 'Waiting for your action' : SW_LBL[swSt(r)];
const swSee = () => swList().filter(r => { const t = swSt(r); return swCanAdd() || (isOps() ? t !== 'draft' : isHR() ? !['draft', 'pending'].includes(t) : swIsAcc() && ['hrApproved', 'actioned'].includes(t)); });
const swNews = r => swSt(r) === 'rejected' && ((isField() && !r.seenField) || (isOps() && !r.seenOps));
const swTodo = r => swNews(r) || (swSt(r) === 'pending' && swCanOk()) || (swSt(r) === 'approved' && swCanHr()) || (swSt(r) === 'hrApproved' && swCanAct());
function swBtn() {
  const n = swList().filter(swTodo).length;
  return `<button class="dsh-btn" data-page="salary">SALARY WITHHOLD${n ? ` <span aria-label="${n} waiting" style="display:inline-block;min-width:20px;padding:1px 6px;border-radius:10px;background:#c62828;color:#fff">${n}</span>` : ''}</button>`;
}
const swNotice = () => swList().filter(swNews).map(r => `<p role="alert" style="border-left:4px solid #c62828;background:#fdecec;color:#7a1414;padding:10px"><b>Not approved by HR:</b> ${esc(r.name)}. Reason: ${esc(r.hr.reason)} <button type="button" class="btn" data-sw="${r.id}">Open</button></p>`).join('');
function swSteps(r) {
  const out = [['Field Officer (requested)', r.by, r.reqDes, r.date, 'Requested', '']];
  if (r.checkedBy) out.push(['Operation Manager (checked)', r.checkedBy, r.checkedDes || 'Operation manager', r.checkedDate, 'Approved', r.comments]);
  if (r.hr) out.push(['HR Manager', r.hr.name, r.hr.des, r.hr.date, r.hr.ok ? 'APPROVED' : 'NOT APPROVED', r.hr.reason]);
  if (r.acc) out.push(['Accounts / Finance (actioned)', r.acc.name, r.acc.des, r.acc.date, 'Actioned', '']);
  return out.map(x => [x[0], x[1] || '-', x[2] || '-', x[3] ? fmtD(x[3]) : '-', x[4], x[5] || '-']);
}
const SW_STEP_HEAD = ['STAGE', 'NAME', 'DESIGNATION', 'DATE', 'DECISION', 'COMMENTS / REASON'];
function swForms(r) {
  const t = swSt(r), back = '<button type="button" class="btn" data-sw="back">Back</button>';
  const f = (n, l, v, type) => `<label class="cf-row">${l}<input name="${n}" type="${type || 'text'}" value="${esc(v || '')}" required></label>`;
  const wrap = (id, inner, label) => `<form id="${id}" autocomplete="off" data-id="${r.id}">${inner}<div class="op-acts">${back}<button type="submit" class="btn primary">${label}</button></div></form>`;
  const who = n => f(n, n === 'name' ? 'Name' : 'Actioned by', fullName(user)) + f('des', 'Designation', user.dept || user.role) + f('date', 'Date', today(), 'date');
  if (t === 'pending' && swCanOk()) return wrap('swOk', f('by', 'Checked by', fullName(user)) + f('date', 'Date', today(), 'date') + '<label class="cf-row">General comments<textarea name="comments" rows="4"></textarea></label>', 'Approve');
  if (t === 'approved' && swCanHr()) return wrap('swHr', '<div class="dsh-sec">HR APPROVAL</div><p><label><input type="radio" name="dec" value="yes" required> APPROVED</label> &nbsp; <label><input type="radio" name="dec" value="no"> NOT APPROVED</label></p><label class="cf-row">If not approved, give reason<textarea name="reason" rows="3"></textarea></label>' + who('name'), 'Submit decision');
  if (t === 'hrApproved' && swCanAct()) return wrap('swAcc', '<div class="dsh-sec">ACCOUNTS / FINANCE</div>' + who('actor'), 'Save');
  const pdf = t === 'actioned' ? `<div class="op-acts"><button type="button" class="btn primary" data-swpdf="make">PDF</button></div><div class="op-acts" id="swActs" hidden><button type="button" class="btn" data-swpdf="print">Open / Print</button><button type="button" class="btn" data-swpdf="share">Share to WhatsApp</button><button type="button" class="btn" data-swpdf="save">Download</button></div>` : '';
  return pdf + `<div class="op-acts">${back}</div>`;
}
const swDetails = r => [['Name of Security Officer/Staff', r.name], ['Area', r.area], ['Officer designation', r.des], ['Request date', fmtD(r.date)], ['Status', SW_LBL[swSt(r)]]];
const swReasonRows = r => SW_REASONS.map((t, i) => { const v = r.rows[i] || {}; return [v.tick ? 'Yes' : '', `${i + 1}. ${t}`, v.reason || '', v.from ? fmtD(v.from) : '', v.to ? fmtD(v.to) : '', String(v.days || '')]; });
const SW_R_HEAD = ['TICK', 'REASON', 'SPECIFIC REASON', 'ON DUTY FROM', 'ON DUTY TO', 'DAYS WORKED'];
const swTable = (head, rows) => `<div class="dsh-tbl tall wide"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td class="l" style="white-space:pre-line">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function swReview(r, head) {
  if (swNews(r)) { r[isField() ? 'seenField' : 'seenOps'] = true; save(); }
  return `<div class="dsh">${head}<div class="panel"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">${swDetails(r).map(([l, v]) => `<p><b>${l}</b><br>${esc(v || '-')}</p>`).join('')}</div><div class="dsh-sec">REASON FOR SALARY WITHHOLD / SALARY CASH PAYMENT</div>${swTable(SW_R_HEAD, swReasonRows(r))}<div class="dsh-sec">APPROVALS AND COMMENTS</div>${swTable(SW_STEP_HEAD, swSteps(r))}${swForms(r)}</div></div>`;
}
let swOut = null;
async function swPdf(r) {
  const doc = PdfDoc(true); await pdfHead(doc); doc.rule();
  doc.text('SALARY WITHHOLD / SALARY CASH PAYMENT', { size: 13, bold: true });
  swDetails(r).forEach(([l, v]) => doc.text(l + ': ' + (v || '-'), { gap: 0 }));
  doc.rule(); doc.table(SW_R_HEAD, swReasonRows(r), [40, 240, 227, 90, 90, 70]);
  doc.ensure(60); doc.rule(); doc.text('APPROVALS AND COMMENTS', { size: 11, bold: true });
  doc.table(SW_STEP_HEAD, swSteps(r), [160, 120, 110, 80, 90, 197]);
  return { name: 'salary-withhold-' + r.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + r.date + '.pdf', blob: doc.build() };
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-swpdf]'); if (!b || !user || !allowed('salary')) return;
  const r = swSee().find(x => x.id === state.sw); if (!r) return;
  try {
    if (b.dataset.swpdf === 'make') { swOut = await swPdf(r); $('#swActs').hidden = false; return toast('PDF ready'); }
    if (swOut) await pdfAct(b.dataset.swpdf, swOut);
  } catch (err) { if (err.name !== 'AbortError') toast('PDF problem: ' + err.message); }
});
document.addEventListener('submit', e => {
  const id = e.target.id; if (id !== 'swHr' && id !== 'swAcc') return; e.preventDefault(); if (!user) return;
  const r = swList().find(x => x.id === e.target.dataset.id), q = e.target.elements; if (!r) return;
  const val = n => q.namedItem(n).value.trim();
  if (id === 'swHr') {
    if (!swCanHr() || swSt(r) !== 'approved') return;
    const ok = val('dec') === 'yes'; if (!ok && !val('reason')) return toast('Give the reason for not approving');
    r.hr = { ok, reason: val('reason'), name: val('name'), des: val('des'), date: val('date') }; r.status = ok ? 'hrApproved' : 'rejected';
    save(); state.sw = null; render(); return toast(ok ? 'Approved and sent to Accounts / Finance' : 'Not approved. Field Officer and Operation Manager are notified.');
  }
  if (!swCanAct() || swSt(r) !== 'hrApproved') return;
  r.acc = { name: val('actor'), des: val('des'), date: val('date') }; r.status = 'actioned';
  save(); render(); toast('Saved. Press PDF to print or share.');
});
function salaryPage() {
  const head = `<div class="dsh-sec">SALARY WITHHOLD</div>`;
  if (!state.sw) return `<div class="dsh">${head}${swNotice()}` + (swCanAdd() ? '<div class="op-acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-sw="add">+ Add Salary Withhold Request</button></div>' : '') +
    `<div class="dsh-search"><label for="swq">SEARCH:</label><input id="swq" type="search" autocomplete="off" placeholder="Name, area, requested by, designation or date" value="${esc(state.swq || '')}"></div>` +
    `<div class="dsh-tbl tall wide"><table><thead><tr><th>NAME OF SECURITY OFFICER/STAFF</th><th>AREA</th><th>REQUESTED BY</th><th>DESIGNATION</th><th>DATE</th><th>OFFICER DESIGNATION</th><th>REASON</th><th>STATUS</th></tr></thead><tbody id="swb"></tbody></table></div></div>`;
  const found = swSee().find(x => x.id === state.sw);
  if (found && (swSt(found) !== 'draft' || !swCanAdd())) return swReview(found, head);
  if (!found && !swCanAdd()) { state.sw = null; return salaryPage(); }
  const r = found || { by: fullName(user), reqDes: user.dept || user.role, date: today(), rows: [] };
  const inp = (n, l, v, extra) => `<label>${l}<input name="${n}" value="${esc(v || '')}" ${extra || ''}></label>`;
  return `<div class="dsh">${head}<div class="panel"><form id="swForm" autocomplete="off"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">` +
    inp('name', 'Name of Security Officer/Staff', r.name, 'list="swNames" required') + inp('area', 'Area', r.area, 'list="swAreas" required') + inp('des', 'Officer designation', r.des, 'required') +
    `</div><datalist id="swNames">${caseEmps().map(p => `<option value="${esc(p.name)}">`).join('')}</datalist><datalist id="swAreas">${db.areas.map(a => `<option value="${esc(a.name)}">`).join('')}</datalist>` +
    `<div class="dsh-sec">REASON FOR SALARY WITHHOLD / SALARY CASH PAYMENT (Indicate by tick)</div><div style="overflow-x:auto"><table style="width:100%;min-width:760px;border-collapse:collapse"><thead><tr><th>Tick</th><th style="text-align:left">Reason</th><th>Specific Reason</th><th>On duty From</th><th>On duty To</th><th>DAYS Worked</th></tr></thead><tbody>` +
    SW_REASONS.map((t, i) => { const v = r.rows[i] || {}, td = h => `<td style="border:1px solid #cfd7e4;padding:6px">${h}</td>`; return `<tr data-swrow="${i}">${td(`<input type="checkbox" name="t${i}" style="width:20px;height:20px"${v.tick ? ' checked' : ''}>`)}${td(`${i + 1}. ${t}`)}${td(`<textarea name="s${i}" rows="2" style="min-width:180px">${esc(v.reason || '')}</textarea>`)}${td(`<input type="date" name="f${i}" value="${esc(v.from || '')}">`)}${td(`<input type="date" name="o${i}" value="${esc(v.to || '')}">`)}${td(`<input type="number" min="0" name="d${i}" value="${esc(v.days || '')}" style="width:80px">`)}</tr>`; }).join('') +
    `</tbody></table></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:14px">` + inp('by', 'Requested by', r.by, 'required') + inp('reqDes', 'Designation', r.reqDes, 'required') + inp('date', 'Date', r.date, 'type="date" required') +
    `</div><div class="op-acts"><button type="button" class="btn" data-sw="back">Cancel</button><button type="submit" class="btn">Save</button><button type="submit" class="btn primary" value="send">Send for approval</button></div></form></div></div>`;
}
function drawSalary() {
  if (!$('#swb')) return;
  const q = (state.swq || '').trim().toLowerCase();
  const rows = swSee().filter(r => !q || [r.name, r.area, r.by, r.reqDes, r.des, r.date, fmtD(r.date), SW_LBL[swSt(r)]].join(' ').toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date));
  $('#swb').innerHTML = rows.length ? rows.map(r => `<tr><td class="l"><button type="button" class="lnk" data-sw="${r.id}">${esc(r.name)}</button></td><td>${esc(r.area)}</td><td>${esc(r.by)}</td><td>${esc(r.reqDes || '-')}</td><td>${fmtD(r.date)}</td><td>${esc(r.des)}</td><td class="l" style="white-space:pre-line">${esc(r.rows.map((v, i) => v.tick ? (i + 1) + '. ' + (v.reason || SW_REASONS[i]) : '').filter(Boolean).join('\n'))}</td><td><button type="button" class="btn" data-sw="${r.id}">${swMine(r)}</button></td></tr>`).join('') : '<tr><td class="empty" colspan="8">No salary withhold requests found</td></tr>';
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sw]'); if (!b || !user || !allowed('salary')) return;
  const a = b.dataset.sw; if (a === 'add' && !swCanAdd()) return; state.sw = a === 'back' ? null : a === 'add' ? 'new' : a; render(); window.scrollTo(0, 0);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'swq') { state.swq = t.value; return drawSalary(); }
  const f = t.form; if (!f || f.id !== 'swForm') return;
  if (t.name === 'name') { const p = caseEmps().find(x => x.name === t.value); if (p) f.elements.des.value = p.des || ''; }
  if (/^[fo]\d$/.test(t.name)) { const i = t.name[1], a = f.elements['f' + i].value, z = f.elements['o' + i].value; f.elements['d' + i].value = a && z && z >= a ? Math.round((new Date(z) - new Date(a)) / 864e5) + 1 : ''; }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'swOk') {
    e.preventDefault(); if (!user || !swCanOk()) return;
    const x = swList().find(r => r.id === e.target.dataset.id), q = e.target.elements; if (!x || swSt(x) !== 'pending') return;
    Object.assign(x, { status: 'approved', checkedDes: user.dept || user.role, checkedBy: q.by.value.trim(), checkedDate: q.date.value, comments: q.comments.value.trim() });
    save(); state.sw = null; render(); return toast('Approved and sent to HR Manager');
  }
  if (e.target.id !== 'swForm') return; e.preventDefault(); if (!user || !swCanAdd()) return;
  const send = e.submitter && e.submitter.value === 'send';
  const f = e.target.elements, rows = SW_REASONS.map((t, i) => ({ tick: f['t' + i].checked, reason: f['s' + i].value.trim(), from: f['f' + i].value, to: f['o' + i].value, days: f['d' + i].value }));
  if (!rows.some(r => r.tick)) return toast('Tick at least one reason');
  if (rows.some(r => r.from && r.to && r.to < r.from)) return toast('"On duty To" cannot be before "From"');
  let r = swList().find(x => x.id === state.sw); if (!r) swList().push(r = { id: 'sw' + Date.now() });
  Object.assign(r, { name: e.target.querySelector('[name=name]').value.trim(), area: f.area.value.trim(), by: f.by.value.trim(), des: f.des.value.trim(), reqDes: f.reqDes.value.trim(), date: f.date.value, rows, status: send ? 'pending' : 'draft' });
  save(); state.sw = null; render(); toast(send ? 'Sent to Operation Manager for approval' : 'Saved, not yet sent');
});

/* ---------- Sign in / out ---------- */
let dept = 'Administration', pending = null;
function drawDepts() { $('#deptPick').innerHTML = LOGIN_DEPTS.map(d => `<button type="button" class="chip${d === dept ? ' on' : ''}" data-dept="${esc(d)}" aria-pressed="${d === dept}">${esc(d)}</button>`).join(''); }
document.addEventListener('click', e => { const c = e.target.closest('[data-dept]'); if (!c) return; dept = c.dataset.dept; $('#loginErr').textContent = ''; drawDepts(); });
function loginView(pw) { ['#loginForm', '#deptPick', '#demoBox'].forEach(s => $(s).hidden = pw); $('#pwForm').hidden = !pw; $('#loginSub').textContent = pw ? 'First sign-in' : 'Select your department, then sign in'; }
function signIn(u) {
  user = u; try { sessionStorage.setItem('csms_user', u.email); } catch (e) { }
  $('#login').hidden = true; $('#app').hidden = false;
  $('#uName').textContent = fullName(u); $('#uRole').textContent = u.dept || u.role; $('#avatar').textContent = u.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  $('#nav').innerHTML = (isTrain() ? ['overview'].concat(TRK) : ORDER.filter(k => allowed(k) && k !== 'management')).map(k => `<button class="nav-item" data-page="${k}"><span class="nav-icon">${P[k].icon}</span><span>${k === 'deployment' ? 'Deploy Security Officer' : k === 'overview' && isTrain() ? 'Training Dashboard' : P[k].title}</span></button>`).join('');
  route();
}
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), em = String(f.get('email')).trim().toLowerCase(), pw = f.get('password'), err = m => { $('#loginErr').textContent = m; };
  let u = USERS.find(x => x.email === em && x.pass === pw), st = null;
  if (!u) { st = db.staff.find(s => s.email === em && s.pass === pw); if (st) u = toUser(st); }
  if (!u) return err('Email or password is incorrect.');
  if (st && st.status === 'Resigned') return err('This account is closed. Please contact the administrator.');
  if (u.dept !== dept) return err('This account is in ' + u.dept + '. Choose that department above.');
  $('#loginErr').textContent = '';
  if (st && st.mustChange) { pending = st; $('#pwWho').textContent = fullName(st); e.target.reset(); loginView(true); $('#pwForm').querySelector('input').focus(); return; }
  e.target.reset(); signIn(u);
});
$('#pwForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), p1 = String(f.get('p1')), p2 = String(f.get('p2')), err = m => { $('#pwErr').textContent = m; };
  if (!pending) return loginView(false);
  if (p1.length < 8) return err('Use at least 8 characters.');
  if (p1 !== p2) return err('The two passwords do not match.');
  if (p1 === pending.pass) return err('Choose a password different from the temporary one.');
  const st = db.staff.find(s => s.id === pending.id); if (!st) { pending = null; loginView(false); return; }
  st.pass = p1; st.mustChange = false; st.pwSetAt = new Date().toISOString(); save();
  $('#pwErr').textContent = ''; e.target.reset(); pending = null; loginView(false); signIn(toUser(st)); toast('Password created. Welcome!');
});
$('#pwCancel').addEventListener('click', () => { pending = null; $('#pwForm').reset(); $('#pwErr').textContent = ''; loginView(false); });
$('#logout').addEventListener('click', () => {
  user = null; try { sessionStorage.removeItem('csms_user'); } catch (e) { }
  location.hash = ''; closeMenu(); $('#app').hidden = true; $('#login').hidden = false;
});

load();
applyBrand();
(() => { const f = document.querySelector('.footer span:last-child'); if (f) f.textContent = 'CSMS Phase 2 · build 2026-12-01 (HR, Uniform, Disciplinary)'; })();
drawDepts();
let saved = null; try { saved = sessionStorage.getItem('csms_user'); } catch (e) { }
const su = USERS.find(u => u.email === saved) || (() => { const s = db.staff.find(x => x.email === saved && !x.mustChange && x.status !== 'Resigned'); return s ? toUser(s) : null; })();
if (su) signIn(su);

/* ---------- App updates: banner, Update button, three-dot "Updating" screen ---------- */
const APP_VERSION = 'dev'; /* the GitHub workflow stamps the real build number here */
(function appUpdater() {
  if (APP_VERSION === 'dev' || !/^https?:$/.test(location.protocol)) return;
  let shown = false;
  const bar = document.createElement('div');
  bar.id = 'updBar'; bar.hidden = true; bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>A new version is available. The update takes about 30 seconds and you will be signed out; your data is kept.</span><button class="btn" id="updNow" type="button">Update</button><button class="btn" id="updLater" type="button">Later</button>';
  const ov = document.createElement('div');
  ov.id = 'updScreen'; ov.hidden = true;
  ov.innerHTML = '<div class="upd-box"><strong>Updating</strong><div class="upd-dots"><i></i><i></i><i></i></div><p>Please wait. Do not close the app.</p></div>';
  document.body.append(bar, ov);
  async function check() {
    if (shown) return;
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const j = await r.json();
      if (j && j.v && j.v !== APP_VERSION) { shown = true; bar.hidden = false; }
    } catch (e) { /* offline: try again later */ }
  }
  async function applyUpdate() {
    bar.hidden = true; ov.hidden = false;
    const t0 = Date.now();
    try { sessionStorage.removeItem('csms_user'); } catch (e) { } /* sign out only; records in localStorage are untouched */
    try { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); } catch (e) { }
    try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) { }
    await Promise.all(['./', 'index.html', 'style.css', 'script.js', 'sw.js', 'manifest.json'].map(f => fetch(f, { cache: 'reload' }).catch(() => { })));
    setTimeout(() => { location.href = location.pathname; }, Math.max(0, 4000 - (Date.now() - t0)));
  }
  document.addEventListener('click', e => {
    if (e.target.id === 'updNow') applyUpdate();
    else if (e.target.id === 'updLater') { bar.hidden = true; setTimeout(() => { shown = false; }, 10 * 60 * 1000); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setTimeout(check, 4000); setInterval(check, 60000);
})();
