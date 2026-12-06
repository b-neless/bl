// Majors, vocational programmes and graduate schools.

export interface Major {
  id: string;
  name: string;
  field: 'stem' | 'health' | 'business' | 'arts' | 'humanities' | 'social' | 'applied';
  difficulty: number; // 1-5, affects grades and acceptance
}

const m = (id: string, name: string, field: Major['field'], difficulty: number): Major => ({ id, name, field, difficulty });

export const MAJORS: Major[] = [
  m('cs', 'Computer Science', 'stem', 4), m('math', 'Mathematics', 'stem', 5), m('physics', 'Physics', 'stem', 5),
  m('chemistry', 'Chemistry', 'stem', 4), m('biology', 'Biology', 'stem', 4), m('mecheng', 'Mechanical Engineering', 'stem', 5),
  m('ee', 'Electrical Engineering', 'stem', 5), m('civeng', 'Civil Engineering', 'stem', 4), m('envsci', 'Environmental Science', 'stem', 3),
  m('nursing', 'Nursing', 'health', 4), m('kinesiology', 'Sports Science', 'health', 3), m('nutrition', 'Nutrition & Dietetics', 'health', 3),
  m('business', 'Business Administration', 'business', 2), m('finance', 'Finance', 'business', 3), m('accounting', 'Accounting', 'business', 3),
  m('economics', 'Economics', 'business', 4), m('marketing', 'Marketing', 'business', 2), m('hospitality', 'Hospitality Management', 'business', 2),
  m('psychology', 'Psychology', 'social', 3), m('sociology', 'Sociology', 'social', 2), m('polisci', 'Political Science', 'social', 3),
  m('criminology', 'Criminology', 'social', 2), m('education', 'Education', 'social', 2), m('socialwork', 'Social Work', 'social', 2),
  m('history', 'History', 'humanities', 3), m('english', 'English Literature', 'humanities', 3), m('philosophy', 'Philosophy', 'humanities', 4),
  m('journalism', 'Journalism', 'humanities', 2), m('linguistics', 'Modern Languages', 'humanities', 3), m('communications', 'Communications', 'humanities', 2),
  m('finearts', 'Fine Arts', 'arts', 2), m('music', 'Music', 'arts', 3), m('theatre', 'Theatre & Drama', 'arts', 2),
  m('film', 'Film Production', 'arts', 2), m('design', 'Graphic Design', 'arts', 2), m('architecture', 'Architecture', 'arts', 4),
  m('agriculture', 'Agricultural Science', 'applied', 3), m('aviation', 'Aviation Studies', 'applied', 4),
];

export const MAJOR_BY_ID: Record<string, Major> = Object.fromEntries(MAJORS.map((x) => [x.id, x]));

export interface Programme {
  id: string;
  name: string;
  kind: 'vocational' | 'associate';
  years: number;
  cost: number; // yearly USD-equivalent
}

export const TRADE_PROGRAMMES: Programme[] = [
  { id: 'electrician', name: 'Electrical Installation', kind: 'vocational', years: 2, cost: 4000 },
  { id: 'plumbing', name: 'Plumbing & Heating', kind: 'vocational', years: 2, cost: 4000 },
  { id: 'carpentry', name: 'Carpentry & Joinery', kind: 'vocational', years: 2, cost: 3500 },
  { id: 'welding', name: 'Welding & Fabrication', kind: 'vocational', years: 1, cost: 5000 },
  { id: 'automotive', name: 'Automotive Technology', kind: 'vocational', years: 2, cost: 4500 },
  { id: 'hvac', name: 'HVAC Engineering', kind: 'vocational', years: 2, cost: 4500 },
  { id: 'culinary', name: 'Culinary Arts', kind: 'vocational', years: 2, cost: 6000 },
  { id: 'cosmetology', name: 'Hairdressing & Beauty', kind: 'vocational', years: 1, cost: 5000 },
  { id: 'emt', name: 'Emergency Medical Technician', kind: 'vocational', years: 1, cost: 3000 },
  { id: 'flight', name: 'Commercial Flight School', kind: 'vocational', years: 2, cost: 45000 },
  { id: 'coding', name: 'Coding Bootcamp', kind: 'vocational', years: 1, cost: 12000 },
  { id: 'paralegal', name: 'Paralegal Studies', kind: 'associate', years: 2, cost: 5000 },
  { id: 'dentalhyg', name: 'Dental Hygiene', kind: 'associate', years: 2, cost: 6000 },
  { id: 'earlyyears', name: 'Early Years Childcare', kind: 'associate', years: 2, cost: 3500 },
  { id: 'business', name: 'Business Studies', kind: 'associate', years: 2, cost: 4000 },
];

export interface GradSchool {
  id: string;     // degree kind
  name: string;
  years: number;
  cost: number;   // yearly USD-equivalent (scaled by country tuition level)
  needMajors?: string[]; // bachelor majors that qualify (undefined = any)
  minPerf: number;
  minSmarts: number;
}

export const GRAD_SCHOOLS: GradSchool[] = [
  { id: 'medical', name: 'Medical School', years: 4, cost: 55000, needMajors: ['biology', 'chemistry', 'nursing', 'nutrition', 'kinesiology', 'psychology'], minPerf: 70, minSmarts: 70 },
  { id: 'law', name: 'Law School', years: 3, cost: 50000, minPerf: 62, minSmarts: 62 },
  { id: 'dental', name: 'Dental School', years: 4, cost: 60000, needMajors: ['biology', 'chemistry', 'nutrition'], minPerf: 68, minSmarts: 65 },
  { id: 'vet', name: 'Veterinary School', years: 4, cost: 45000, needMajors: ['biology', 'chemistry', 'agriculture', 'envsci'], minPerf: 66, minSmarts: 64 },
  { id: 'pharmacy', name: 'Pharmacy School', years: 4, cost: 40000, needMajors: ['chemistry', 'biology'], minPerf: 62, minSmarts: 60 },
  { id: 'mba', name: 'Business School (MBA)', years: 2, cost: 65000, minPerf: 55, minSmarts: 55 },
  { id: 'master', name: "Master's Degree", years: 2, cost: 25000, minPerf: 58, minSmarts: 52 },
  { id: 'phd', name: 'Doctorate (PhD)', years: 5, cost: 0, minPerf: 72, minSmarts: 70 },
];

export const DEGREE_LABEL: Record<string, string> = {
  primary: 'Primary School', secondary: 'Secondary School Diploma', vocational: 'Vocational Certificate', associate: 'Associate Degree',
  bachelor: "Bachelor's Degree", master: "Master's Degree", mba: 'MBA', law: 'Juris Doctor', medical: 'Doctor of Medicine',
  dental: 'Doctor of Dental Surgery', vet: 'Doctor of Veterinary Medicine', pharmacy: 'Doctor of Pharmacy', phd: 'Doctorate (PhD)',
};

export const DEGREE_RANK: Record<string, number> = {
  primary: 1, secondary: 2, vocational: 3, associate: 3, bachelor: 4, master: 5, mba: 5, law: 6, medical: 6, dental: 6, vet: 6, pharmacy: 6, phd: 6,
};

export const CLUBS = [
  { id: 'football', name: 'Football Team', stat: 'fitness' }, { id: 'basketball', name: 'Basketball Team', stat: 'fitness' },
  { id: 'athletics', name: 'Athletics Club', stat: 'fitness' }, { id: 'swimming', name: 'Swim Team', stat: 'fitness' },
  { id: 'drama', name: 'Drama Society', stat: 'confidence' }, { id: 'choir', name: 'Choir', stat: 'confidence' },
  { id: 'band', name: 'School Band', stat: 'discipline' }, { id: 'debate', name: 'Debate Club', stat: 'smarts' },
  { id: 'chess', name: 'Chess Club', stat: 'smarts' }, { id: 'robotics', name: 'Robotics Club', stat: 'smarts' },
  { id: 'art', name: 'Art Club', stat: 'happiness' }, { id: 'council', name: 'Student Council', stat: 'confidence' },
  { id: 'newspaper', name: 'School Newspaper', stat: 'smarts' }, { id: 'volunteer', name: 'Volunteering Society', stat: 'karma' },
] as const;
