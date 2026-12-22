// Every number the tool uses. Changing anything here must pass gate.mjs first.
export const VERSION = '2026-12-22';      // shown on every page as the date it was last updated
export const YEAR = 2027;
export const FLOOR_PCT = 1417;            // 141.7 %, in tenths of a percent
export const BASE_CF = 326286;            // CY 2027 final rule conversion factor $32.6286, x10^4
// The law ties the minimum to Medicare's rate “in effect on the date of service” (370c.4(b)(1)(B)), and Medicare's rate changes during 2027.
// Congress set the first period on Dec 12, 2026 (H.R. 1520, div. D, secs. 301 and 304): rates up 2.365%, and a work index of at least 1.0,
// for services from Jan 1 through Mar 31, 2027. 32.6286 x 1.02365 = 33.4003. H.R. 2290 would keep both through Dec 31; it passed both
// chambers on Dec 20 and was not signed as of Dec 22. When it is, make this one period to 2027-12-31.
export const PERIODS = [
  { from: '2027-01-01', to: '2027-03-31', cf: 334003, workFloor: 1000 },
  { from: '2027-04-01', to: '2027-12-31', cf: 326286, workFloor: 0 },
];
export const LAW_START = '2027-01-01';
export const DATA_END = '2027-12-31';     // 2028 Medicare rates are not published yet

// Medicare payment areas in Illinois. gpci = work, practice expense, malpractice, x1000 (CMS CY 2027 Addendum E).
export const AREAS = {
  chicago:  { name: 'Chicago (Cook County)', short: 'Cook County', locality: '16', gpci: [1007, 987, 2571], counties: ['Cook'] },
  suburban: { name: 'Suburban Chicago', short: 'Suburban Chicago', locality: '15', gpci: [1007, 1006, 1987], counties: ['DuPage', 'Kane', 'Lake', 'Will'] },
  eaststl:  { name: 'East St. Louis area', short: 'East St. Louis area', locality: '12', gpci: [976, 922, 2243],
    counties: ['Bond', 'Calhoun', 'Clinton', 'Jersey', 'Macoupin', 'Madison', 'Monroe', 'Montgomery', 'Randolph', 'St. Clair', 'Washington'] },
  rest:     { name: 'Rest of Illinois', short: 'Rest of Illinois', locality: '99', gpci: [977, 914, 1744],
    counties: ['Adams', 'Alexander', 'Boone', 'Brown', 'Bureau', 'Carroll', 'Cass', 'Champaign', 'Christian', 'Clark', 'Clay', 'Coles', 'Crawford',
      'Cumberland', 'DeKalb', 'De Witt', 'Douglas', 'Edgar', 'Edwards', 'Effingham', 'Fayette', 'Ford', 'Franklin', 'Fulton', 'Gallatin', 'Greene',
      'Grundy', 'Hamilton', 'Hancock', 'Hardin', 'Henderson', 'Henry', 'Iroquois', 'Jackson', 'Jasper', 'Jefferson', 'Jo Daviess', 'Johnson',
      'Kankakee', 'Kendall', 'Knox', 'LaSalle', 'Lawrence', 'Lee', 'Livingston', 'Logan', 'McDonough', 'McHenry', 'McLean', 'Macon', 'Marion',
      'Marshall', 'Mason', 'Massac', 'Menard', 'Mercer', 'Morgan', 'Moultrie', 'Ogle', 'Peoria', 'Perry', 'Piatt', 'Pike', 'Pope', 'Pulaski',
      'Putnam', 'Richland', 'Rock Island', 'Saline', 'Sangamon', 'Schuyler', 'Scott', 'Shelby', 'Stark', 'Stephenson', 'Tazewell', 'Union',
      'Vermilion', 'Wabash', 'Warren', 'Wayne', 'White', 'Whiteside', 'Williamson', 'Winnebago', 'Woodford'] },
};

// Share of the physician rate Medicare pays each licence.
export const LICENSES = {
  masters:      { name: 'LCSW, LCPC or LMFT', long: 'licensed clinical social worker, clinical professional counselor or marriage and family therapist', pct: 75 },
  psychologist: { name: 'Clinical psychologist', long: 'licensed clinical psychologist', pct: 100 },
  psychiatrist: { name: 'Psychiatrist', long: 'physician', pct: 100 },
  np:           { name: 'Nurse practitioner or PA', long: 'nurse practitioner or physician assistant', pct: 85 },
};
const ALL = ['masters', 'psychologist', 'psychiatrist', 'np'], MED = ['psychiatrist', 'np'];

// rvu = work, non-facility practice expense, malpractice, x100 (CMS CY 2027, as revised Dec 8 2026). Names are ours, not the AMA's.
export const CODES = {
  90791: { rvu: [384, 140, 2],  name: 'Intake evaluation', group: 'Intake', lic: ALL },
  90792: { rvu: [416, 181, 16], name: 'Intake evaluation with medical services', group: 'Intake', lic: MED },
  90832: { rvu: [202, 84, 1],   name: '30-minute session', group: 'Sessions', lic: ALL },
  90834: { rvu: [267, 112, 2],  name: '45-minute session', group: 'Sessions', lic: ALL },
  90837: { rvu: [394, 166, 2],  name: '60-minute session', group: 'Sessions', lic: ALL },
  90833: { rvu: [179, 81, 9],   name: '30 minutes of therapy added to a medical visit', group: 'Medical visits', lic: MED },
  90836: { rvu: [226, 101, 10], name: '45 minutes of therapy added to a medical visit', group: 'Medical visits', lic: MED },
  90838: { rvu: [298, 134, 12], name: '60 minutes of therapy added to a medical visit', group: 'Medical visits', lic: MED },
  90839: { rvu: [373, 159, 3],  name: 'Crisis session, first hour', group: 'Crisis', lic: ALL },
  90840: { rvu: [179, 77, 1],   name: 'Crisis session, each extra 30 minutes', group: 'Crisis', lic: ALL },
  90846: { rvu: [286, 81, 3],   name: 'Family session, client not there', group: 'Family and group', lic: ALL },
  90847: { rvu: [298, 83, 3],   name: 'Couples or family session', group: 'Family and group', lic: ALL },
  90853: { rvu: [70, 31, 1],    name: 'Group session, per person', group: 'Family and group', lic: ALL },
  90785: { rvu: [33, 11, 0],    name: 'Interactive complexity add-on', group: 'Add-ons', lic: ALL },
  99213: { rvu: [130, 142, 10], name: 'Office visit, lower complexity', group: 'Medical visits', lic: MED },
  99214: { rvu: [192, 195, 15], name: 'Office visit, moderate complexity', group: 'Medical visits', lic: MED },
  99492: { rvu: [325, 406, 25], name: 'Collaborative care, first month', group: 'Collaborative care', lic: MED },
  99493: { rvu: [256, 281, 20], name: 'Collaborative care, later months', group: 'Collaborative care', lic: MED },
  99494: { rvu: [128, 129, 9],  name: 'Collaborative care, each extra 30 minutes', group: 'Collaborative care', lic: MED },
  96130: { rvu: [256, 111, 10], name: 'Psychological testing evaluation, first hour', group: 'Testing', lic: ['psychologist', 'psychiatrist', 'np'] },
  96131: { rvu: [196, 66, 1],   name: 'Psychological testing evaluation, each extra hour', group: 'Testing', lic: ['psychologist', 'psychiatrist', 'np'] },
  96136: { rvu: [55, 77, 2],    name: 'Giving and scoring tests, first 30 minutes', group: 'Testing', lic: ['psychologist', 'psychiatrist', 'np'] },
  96137: { rvu: [46, 69, 0],    name: 'Giving and scoring tests, each extra 30 minutes', group: 'Testing', lic: ['psychologist', 'psychiatrist', 'np'] },
  G0396: { rvu: [77, 43, 7],    name: 'Substance use screening and brief help, 15 to 30 minutes', group: 'Screening', lic: ALL },
  G0397: { rvu: [155, 74, 10],  name: 'Substance use screening and brief help, over 30 minutes', group: 'Screening', lic: ALL },
  G2011: { rvu: [39, 17, 3],    name: 'Substance use screening and brief help, 5 to 14 minutes', group: 'Screening', lic: ALL },
};
// Medicare has no fee-for-service price for these, so the state's bulletin says the floor does not reach them.
export const UNPRICED = { 99408: 'Substance use screening, 15 to 30 minutes', 99409: 'Substance use screening, over 30 minutes' };
export const isUnpriced = c => c in UNPRICED || /^[HST]\d{4}$/.test(c);

// The day each fact below was last compared with its source. The gate refuses to publish when it is more than 45 days old.
export const CHECKED = '2026-12-22';
export const SOURCES = {
  law:      { name: 'Public Act 104-0446 (HB1085), 215 ILCS 5/370c.4', url: 'https://www.ilga.gov/documents/legislation/publicacts/104/104-0446.htm' },
  bulletin: { name: 'Illinois Department of Insurance, Company Bulletin 2026-12', url: 'https://idoi.illinois.gov/content/dam/soi/en/web/insurance/companies/companybulletins/cb-2026-12-guidance-on-implementation-of-hb-1085.pdf' },
  cms:      { name: 'Medicare Physician Fee Schedule relative value files, 2027', url: 'https://www.cms.gov/medicare/payment/fee-schedules/physician/pfs-relative-value-files' },
  gpci:     { name: 'Medicare’s 2027 area cost indices (Addendum E, reprinted by CGM)', url: 'https://www.cgm.com/usa_en/magazine/articles/2027-gpci-geographic-practice-cost-indices.html' },
  congress: { name: 'H.R. 1520, division D, sections 301 and 304, signed December 12, 2026', url: 'https://www.govinfo.gov/content/pkg/BILLS-119hr1520eah/html/BILLS-119hr1520eah.htm' },
  pending:  { name: 'H.R. 2290, which would extend them through 2027', url: 'https://www.congress.gov/bill/119th-congress/house-bill/2290/all-actions' },
  nasw:     { name: 'NASW-Illinois Chapter, HB1085 rate floor guide', url: 'https://www.naswil.org/hb1085.html' },
  naswfaq:  { name: 'NASW-Illinois Chapter, HB1085 FAQ', url: 'https://www.naswil.org/hb1085-faq.html' },
  complaint:{ name: 'Illinois Department of Insurance, provider complaints', url: 'https://idoi.illinois.gov/consumers/understanding-complaint-process-provider.html' },
  file:     { name: 'File a complaint', url: 'https://idoi.illinois.gov/consumers/file-a-complaint.html' },
  apa:      { name: 'APA Services, 2027 Medicare payment changes', url: 'https://www.apaservices.org/practice/reimbursement/government/cms-upcoming-changes' },
};
