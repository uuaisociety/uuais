/**
 * The programme list members pick from (join, account, team applications), and
 * a matcher that maps a free-text programme typed before the list existed onto
 * it. Only the list's exact strings are stored, so analytics can count them.
 */

export const OTHER_PROGRAMME = 'Other';

export const UU_PROGRAMMES: readonly string[] = [
  'BSc in Archaeology and Ancient History',
  'BSc in Archaeology and Osteology',
  'BSc in Behavioural Sciences',
  'BSc in Biology/Molecular Biology',
  'BSc in Biomedical Engineering',
  'BSc in Building Conservation',
  'BSc in Business and Economics',
  'BSc in Chemistry',
  'BSc in Computer Science',
  'BSc in Construction Engineering',
  'BSc in Culture, Society and Ethnography',
  'BSc in Digital Business Development',
  'BSc in Earth Science',
  'BSc in Earth Science (Including Preparatory Course in Bioscience)',
  'BSc in Education with a Focus on Children and Youth',
  'BSc in Egyptology',
  'BSc in Electrical Engineering',
  'BSc in Energy Transition – Sustainability and Leadership',
  'BSc in Foodservice and Nutrition',
  'BSc in Game Design and Graphics',
  'BSc in Game Design and Level Design',
  'BSc in Game Design and Programming',
  'BSc in Game Design and Project Management',
  'BSc in Global English Studies',
  'BSc in Historical Sciences',
  'BSc in Holocaust and Genocide Studies',
  'BSc in Human Resource Management and Working Life',
  'BSc in Information Systems – Game Design',
  'BSc in Information Systems – Software Engineering',
  'BSc in Information Systems – Systems Development',
  'BSc in Land Management',
  'BSc in Languages',
  'BSc in Leadership – Quality Management – Improvement',
  'BSc in Leadership – Quality Management – Improvement (Distance)',
  'BSc in Literature',
  'BSc in Mathematics',
  'BSc in Mechanical Engineering',
  'BSc in Media, Communication and Journalism Studies',
  'BSc in Musicology',
  'BSc in Nordic Studies',
  'BSc in Nuclear Engineering',
  'BSc in Objects Conservation',
  'BSc in Peace and Development Studies',
  'BSc in Pharmacy',
  'BSc in Physics – Astronomy',
  'BSc in Physics – Geophysics',
  'BSc in Physics – Meteorology and Climate Physics',
  'BSc in Physics – Physics',
  'BSc in Political Science',
  'BSc in Religious Studies',
  'BSc in Rhetoric',
  'BSc in Social Sciences',
  'BSc in Social Sustainability',
  'BSc in Sociology',
  'BSc in Theology – Christianity: Past and Present',
  'BSc in Theology – Islam: Past and Present',
  'BSc in Urban and Regional Planning',
  'Biomedical Laboratory Science Programme',
  'Biomedicine Programme',
  'Bridging Teacher Education Programme – Secondary Education',
  'Bridging Teacher Education Programme – Secondary Education (Condensed Course)',
  'Bridging Teacher Education Programme – Upper Secondary Education',
  'Bridging Teacher Education Programme – Upper Secondary Education (Condensed Course)',
  'Complementary Programme for Biomedical Laboratory Scientists with a Foreign Degree',
  'Complementary Programme for Pharmacists with a Foreign Degree',
  'Complementary Programme for Psychologists with a Foreign Degree',
  'Dietetics Programme',
  'International MSc in Innovative Medicine',
  'Joint Nordic MSc in Environmental Law',
  'Law Programme',
  'MSc in Accounting and Financial Management – Accounting, Governance and Financial Analysis',
  'MSc in Accounting and Financial Management – Strategic Management Control',
  'MSc in Aesthetics',
  'MSc in All-Electric Propulsion Systems',
  'MSc in Analytical Chemistry – EACH',
  'MSc in Archaeology',
  'MSc in Archive, Library and Museum Studies – Archival Science',
  'MSc in Archive, Library and Museum Studies – Library and Information Science',
  'MSc in Archive, Library and Museum Studies – Museum and Cultural Heritage Studies',
  'MSc in Art History',
  'MSc in Battery Technology and Energy Storage',
  'MSc in Bioinformatics – Biology Background',
  'MSc in Bioinformatics – Computer Science Background',
  'MSc in Biology – Cell and Molecular Biology',
  'MSc in Biology – Ecology and Conservation',
  'MSc in Biology – Ecosystems and Aquatic Ecology',
  'MSc in Biology – Environmental Toxicology',
  'MSc in Biology – Evolutionary Biology',
  'MSc in Biology – Immunology and Microbiology',
  'MSc in Biology – NABiS – Nordic Master in Biodiversity and Systematics',
  'MSc in Biomedical Laboratory Science',
  'MSc in Biomedicine',
  'MSc in Biopharmaceuticals',
  'MSc in Business and Management – Entrepreneurship',
  'MSc in Business and Management – International Business',
  'MSc in Business and Management – Marketing',
  'MSc in Business and Management – Organisation',
  'MSc in Chemical Engineering',
  'MSc in Chemistry – Analytical Chemistry',
  'MSc in Chemistry – Bio and Nano Materials',
  'MSc in Chemistry – Biochemistry',
  'MSc in Chemistry – Chemical Biology',
  'MSc in Chemistry – Chemistry for Renewable Energy',
  'MSc in Chemistry – Organic Chemistry',
  'MSc in Chemistry – Physical and Computational Chemistry',
  'MSc in Classical Archaeology and Ancient History',
  'MSc in Clinical Pharmacy',
  'MSc in Computational Science',
  'MSc in Computer Science',
  'MSc in Computer and Information Engineering',
  'MSc in Cultural Anthropology',
  'MSc in Cultural Heritage and Sustainability',
  'MSc in Data Science – Data Engineering',
  'MSc in Data Science – Image Analysis and Machine Learning',
  'MSc in Data Science – Machine Learning and Statistics',
  'MSc in Digital Art History',
  'MSc in Digital Humanities',
  'MSc in Digital Media and Society',
  'MSc in Drug Discovery and Development',
  'MSc in Drug Management',
  'MSc in Earth Science – Geology',
  'MSc in Earth Science – Hydrology/Hydrogeology',
  'MSc in Earth Science – Palaeobiology',
  'MSc in Earth Science – Physical Geography',
  'MSc in Economics',
  'MSc in Educational Management',
  'MSc in Educational Sciences – Child and Youth Studies',
  'MSc in Educational Sciences – Curriculum Studies',
  'MSc in Educational Sciences – Education',
  'MSc in Educational Sciences – Sociology of Education',
  'MSc in Educational Sciences – Special Education',
  'MSc in Egyptology',
  'MSc in Electrical Engineering',
  'MSc in Embedded Systems',
  'MSc in Energy Systems Engineering',
  'MSc in Engineering Mathematics',
  'MSc in Engineering Physics',
  'MSc in English – American Literature and Culture',
  'MSc in English – English Linguistics',
  'MSc in English – English Literature',
  'MSc in Environmental and Water Engineering',
  'MSc in Ethnology and Folkloristics',
  'MSc in Euroculture',
  'MSc in Evolutionary Biology – MEME',
  'MSc in Experimental Game Design and Development',
  'MSc in Forensic Science',
  'MSc in Game Design',
  'MSc in Gender Studies',
  'MSc in Global Environmental History',
  'MSc in Global Health',
  'MSc in Global Markets, Local Creativities',
  'MSc in History of Science and Ideas',
  'MSc in Holocaust and Genocide Studies',
  'MSc in Human Geography',
  'MSc in Human Rights',
  'MSc in Humanitarian Action and Conflict',
  'MSc in Human–Computer Interaction',
  'MSc in Implementation, Transformative Learning and Sustainability',
  'MSc in Industrial Analytics',
  'MSc in Industrial Engineering and Management',
  'MSc in Industrial Management and Innovation',
  'MSc in Infection Biology',
  'MSc in Information Systems',
  'MSc in International Humanitarian Action',
  'MSc in Investment Treaty Arbitration',
  'MSc in Language Technology',
  'MSc in Languages – Chinese',
  'MSc in Languages – Finno-Ugric Languages',
  'MSc in Languages – General Linguistics',
  'MSc in Languages – German',
  'MSc in Languages – Greek and Byzantine Studies',
  'MSc in Languages – Romance Languages',
  'MSc in Languages – Slavic Languages',
  'MSc in Languages – Turkic Languages',
  'MSc in Law for Social Work',
  'MSc in Literature',
  'MSc in Management, Communication and IT',
  'MSc in Materials Engineering',
  'MSc in Materials Science',
  'MSc in Mathematics',
  'MSc in Medical Nuclide Techniques',
  'MSc in Medical Research',
  'MSc in Molecular Biotechnology Engineering',
  'MSc in Molecular Medicine',
  'MSc in Musicology',
  'MSc in Palaeobiology – PANGEA',
  'MSc in Peace and Conflict Studies',
  'MSc in Pharmaceutical Modelling',
  'MSc in Pharmacy',
  'MSc in Philosophy',
  'MSc in Physics – Astronomy and Space Physics',
  'MSc in Physics – Geophysics',
  'MSc in Physics – Mathematical Physics',
  'MSc in Physics – Meteorology and Climate Physics',
  'MSc in Physics – Nuclear and Particle Physics',
  'MSc in Physics – Physics of Sustainable Energy and Complex Systems',
  'MSc in Physics – Theoretical Physics: Quantum Fields and Strings',
  'MSc in Political Science',
  'MSc in Precision Medicine',
  'MSc in Psychology',
  'MSc in Public Health',
  'MSc in Quantum Technology',
  'MSc in Religion and European Public Life',
  'MSc in Religion in Peace and Conflict',
  'MSc in Renewable Electricity Production',
  'MSc in Rhetoric',
  'MSc in Russian and Eurasian Studies',
  'MSc in Scandinavian Studies',
  'MSc in Social Work',
  'MSc in Sociology',
  'MSc in Sociology of Education',
  'MSc in Sociotechnical Systems Engineering',
  'MSc in Statistics and Data Science',
  'MSc in Sustainable Development',
  'MSc in Sustainable Development of Coastal Areas',
  'MSc in Sustainable Management',
  'MSc in Sustainable and Innovative Natural Resource Management – SINReM',
  'MSc in Swedish – Multilingualism and Swedish as a Second Language',
  'MSc in Swedish – Swedish and Scandinavian Languages',
  'MSc in Theology and Religious Studies – Biblical Studies',
  'MSc in Theology and Religious Studies – Church History and Mission History',
  'MSc in Theology and Religious Studies – Ethics and Philosophy of Religion',
  'MSc in Theology and Religious Studies – General',
  'MSc in Theology and Religious Studies – History of Religions and World Christianity',
  'MSc in Theology and Religious Studies – Social Sciences of Religion and Practical Theology',
  'MSc in Theology and Religious Studies – Systematic Theology',
  'MSc in Transformative Game Design',
  'MSc in Turkic Studies',
  'MSc in Wind Power Project Management',
  'Medicine Programme',
  'Midwifery Programme',
  'Nursing Programme',
  'Occupational Therapy Programme',
  'Open BSc in the Humanities',
  'Physiotherapy Programme',
  'Preschool Teacher Education Programme',
  'Primary School Teacher Education Programme – Primary Education – Pre-School and School Years 1-3',
  'Primary School Teacher Education Programme – Primary Education – School Years 4-6',
  'Psychology Programme',
  'Psychotherapy Programme',
  'Radiography Programme',
  'Science and Technology Foundation Semester Programme – Reserved Place on a BSc in Engineering, 20 weeks (BASTN)',
  'Science and Technology Foundation Semester Programme – Reserved Place on a MSc in Engineering, 20 weeks (BASTN)',
  'Science and Technology Foundation Semester Programme – Reserved Place on the BSc in Biology, Chemistry or Earth Science, 20 weeks (BASTN)',
  'Science and Technology Foundation Semester Programme – Reserved Place on the BSc in Computer Science, Physics or Mathematics, 20 weeks (BASTN)',
  'Science and Technology Foundation Year Programme – Reserved Place on a BSc in Engineering, 40 weeks (BASAR)',
  'Science and Technology Foundation Year Programme – Reserved Place on a BSc in Natural Sciences, 40 weeks (BASAR)',
  'Science and Technology Foundation Year Programme – Reserved Place on a MSc in Engineering, 40 weeks (BASAR)',
  'Science and Technology Foundation Year Programme – Reserved Place on the Teacher Education Programme, Mathematics, Technology or Natural Science Subjects, 40 weeks (BASAR)',
  'Social Work Programme',
  'Special Needs Teacher Education Programme – The Development of Language, Writing and Reading',
  'Special Needs Teacher Education Programme – The Development of Language, Writing and Reading - Included in the Teacher Initiative',
  'Specialist Nursing Programme – Anaesthesia Care',
  'Specialist Nursing Programme – Diabetes Care',
  'Specialist Nursing Programme – Emergency Care',
  'Specialist Nursing Programme – Intensive Care',
  'Specialist Nursing Programme – Mental Health Care',
  'Specialist Nursing Programme – Oncology Care',
  'Specialist Nursing Programme – Paediatric Care',
  'Specialist Nursing Programme – Pre-Hospital Emergency Care',
  'Specialist Nursing Programme – Primary Health Care',
  'Specialist Nursing Programme – Surgical Care',
  'Specialist Nursing Programme – Theatre Care',
  'Speech and Language Pathology Programme',
  'The Uppsala Culture and Society Programme',
  'Upper Secondary School Teacher Education Programme – Biology',
  'Upper Secondary School Teacher Education Programme – Chemistry',
  'Upper Secondary School Teacher Education Programme – Chemistry and Biology',
  'Upper Secondary School Teacher Education Programme – English',
  'Upper Secondary School Teacher Education Programme – French',
  'Upper Secondary School Teacher Education Programme – German',
  'Upper Secondary School Teacher Education Programme – History',
  'Upper Secondary School Teacher Education Programme – Mathematics',
  'Upper Secondary School Teacher Education Programme – Physics and Mathematics',
  'Upper Secondary School Teacher Education Programme – Religion',
  'Upper Secondary School Teacher Education Programme – Social Studies',
  'Upper Secondary School Teacher Education Programme – Spanish',
  'Upper Secondary School Teacher Education Programme – Swedish',
  'Upper Secondary School Teacher Education Programme – Swedish as a Second Language',
  'Upper Secondary School Teacher Education Programme – Technology and Mathematics',
  'Other',
];

const LISTED = new Set(UU_PROGRAMMES);

export const isListedProgramme = (value: string | undefined | null): boolean =>
  !!value && LISTED.has(value);

/** Lowercase, unaccented, punctuation folded to single spaces. */
function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// "Master's programme in X", "Masters in X", "MSc X", "M.Sc. X" → "msc in x";
// the same for bachelor's. Runs on folded text, so "Master's" is "master s".
const LEVELS: [RegExp, string][] = [
  [
    /^(?:master(?: s)?|masters|msc|m sc|ma|mphil)(?: of (?:science|arts))?(?: programme| program)?(?: in| of)? /,
    'msc in ',
  ],
  [
    /^(?:bachelor(?: s)?|bachelors|bsc|b sc|ba)(?: of (?:science|arts))?(?: programme| program)?(?: in| of)? /,
    'bsc in ',
  ],
];

/** The comparable form of a programme name: folded, level prefix unified. */
function key(value: string): string {
  let k = fold(value).replace(/\bprogram\b/g, 'programme');
  for (const [re, prefix] of LEVELS) {
    if (re.test(k)) {
      k = k.replace(re, prefix);
      break;
    }
  }
  return k;
}

const withoutLevel = (k: string) => k.replace(/^(?:msc|bsc) in /, '');

const BY_KEY = new Map<string, string>();
const BY_SUBJECT = new Map<string, string[]>();
for (const p of UU_PROGRAMMES) {
  const k = key(p);
  BY_KEY.set(k, p);
  const subject = withoutLevel(k);
  BY_SUBJECT.set(subject, [...(BY_SUBJECT.get(subject) ?? []), p]);
}

export type ProgrammeMatch = {
  programme: string;
  /** exact: same name up to case/punctuation/level wording; subject: no level given, one candidate. */
  how: 'exact' | 'subject';
};

/**
 * The listed programme a free-text value means, or null when it is unknown or
 * ambiguous ("Computer Science" could be the BSc or the MSc). Conservative by
 * design: a wrong guess is worse than leaving the member to pick.
 */
export function matchProgramme(
  raw: string | undefined | null,
): ProgrammeMatch | null {
  if (!raw?.trim()) return null;
  if (LISTED.has(raw)) return { programme: raw, how: 'exact' };
  const k = key(raw);
  const exact = BY_KEY.get(k);
  if (exact) return { programme: exact, how: 'exact' };
  // Only a bare subject may be completed with a level; "BSc in Economics"
  // must not become the MSc.
  if (withoutLevel(k) !== k) return null;
  const candidates = BY_SUBJECT.get(k);
  return candidates?.length === 1
    ? { programme: candidates[0], how: 'subject' }
    : null;
}
