// Career tracks. Salaries are US-level annual figures in USD and are scaled by
// each country's wage level and currency. `req` grammar (alternatives with |):
//   none | secondary | bachelor | bachelor:cs,math | master:x | phd:x | mba | law
//   medical | dental | vet | pharmacy | vocational:electrician | associate:paralegal

export interface Level { title: string; salary: number }
export interface Track {
  id: string;
  name: string;
  family: string;
  req: string;
  levels: Level[];
  minAge: number;
  smarts: number;
  looks: number;
  fitness: number;
  hours: number;
  stress: number;   // 1-10
  risk: number;     // yearly chance of a workplace injury event (0-0.1)
  partTime: boolean;
  license?: string;
  promoYears: number; // typical years before promotion is possible
  from?: number;      // first year anyone is hired for this (the job didn’t exist before)
  until?: number;     // last year anyone is hired for this (the job has gone)
}

export const FAMILIES: Record<string, string> = {
  starter: 'Part-time & Starter Jobs', health: 'Healthcare', tech: 'Technology', science: 'Engineering & Science',
  business: 'Business & Finance', law: 'Law & Government', safety: 'Emergency Services', trades: 'Skilled Trades',
  transport: 'Transport & Logistics', creative: 'Creative Industries', hospitality: 'Retail & Hospitality',
  outdoors: 'Agriculture & Environment', education: 'Education', military: 'Military', care: 'Care & Community',
};

function t(id: string, name: string, family: string, req: string, levels: string, o: Partial<Track> = {}): Track {
  return {
    id, name, family, req,
    levels: levels.split(';').map((x) => { const [title, sal] = x.split(':'); return { title: title!, salary: Number(sal) }; }),
    minAge: 18, smarts: 0, looks: 0, fitness: 0, hours: 40, stress: 4, risk: 0, partTime: false, promoYears: 3, ...o,
  };
}
const PT = { partTime: true, hours: 15, stress: 2, promoYears: 2 };

export const TRACKS: Track[] = [
  // ------------------------------------------------------------ starter / part-time
  t('babysitter', 'Babysitter', 'starter', 'none', 'Babysitter:6000', { ...PT, minAge: 13 }),
  t('dogwalker', 'Dog Walker', 'starter', 'none', 'Dog Walker:5000', { ...PT, minAge: 13 }),
  t('newspaper', 'Newspaper Delivery', 'starter', 'none', 'Paper Round:3500', { ...PT, minAge: 13 }),
  t('fastfood', 'Fast Food Crew', 'starter', 'none', 'Crew Member:11000;Shift Lead:15000', { ...PT, minAge: 15 }),
  t('grocer', 'Supermarket Assistant', 'starter', 'none', 'Shelf Stacker:10000;Checkout Supervisor:14000', { ...PT, minAge: 15 }),
  t('lifeguard', 'Lifeguard', 'starter', 'none', 'Lifeguard:10000;Senior Lifeguard:13000', { ...PT, minAge: 16, fitness: 45 }),
  t('tutor', 'Private Tutor', 'starter', 'none', 'Tutor:9000;Senior Tutor:14000', { ...PT, minAge: 16, smarts: 70 }),
  t('barista', 'Barista', 'starter', 'none', 'Barista:12000;Head Barista:16000', { ...PT, minAge: 16 }),
  t('cinema', 'Cinema Usher', 'starter', 'none', 'Usher:9000;Floor Supervisor:12000', { ...PT, minAge: 15 }),
  t('carwash', 'Car Wash Attendant', 'starter', 'none', 'Attendant:9000', { ...PT, minAge: 15 }),
  t('courier', 'Delivery Courier', 'starter', 'none', 'Bike Courier:16000;Courier:24000', { ...PT, minAge: 16, fitness: 30 }),

  // ------------------------------------------------------------ healthcare
  t('physician', 'Physician', 'health', 'medical', 'Medical Resident:62000;Attending Physician:230000;Senior Consultant:290000;Chief of Medicine:380000', { smarts: 70, hours: 55, stress: 8, promoYears: 4 }),
  t('surgeon', 'Surgeon', 'health', 'medical', 'Surgical Resident:65000;Surgeon:340000;Senior Surgeon:420000;Chief of Surgery:520000', { smarts: 78, hours: 60, stress: 9, promoYears: 5 }),
  t('psychiatrist', 'Psychiatrist', 'health', 'medical', 'Psychiatry Resident:62000;Psychiatrist:250000;Senior Psychiatrist:300000', { smarts: 70, hours: 45, stress: 7, promoYears: 4 }),
  t('nurse', 'Nurse', 'health', 'bachelor:nursing', 'Registered Nurse:72000;Charge Nurse:86000;Nurse Manager:105000;Director of Nursing:140000', { hours: 40, stress: 7, risk: 0.01 }),
  t('dentist', 'Dentist', 'health', 'dental', 'Associate Dentist:140000;Dentist:180000;Practice Partner:240000', { smarts: 65, stress: 5, promoYears: 4 }),
  t('hygienist', 'Dental Hygienist', 'health', 'associate:dentalhyg', 'Dental Hygienist:70000;Senior Hygienist:82000', { stress: 3 }),
  t('pharmacist', 'Pharmacist', 'health', 'pharmacy', 'Pharmacist:120000;Lead Pharmacist:135000;Pharmacy Director:160000', { smarts: 60, stress: 5 }),
  t('vet', 'Veterinarian', 'health', 'vet', 'Associate Veterinarian:95000;Veterinarian:115000;Senior Veterinarian:135000;Clinic Director:165000', { smarts: 62, stress: 6 }),
  t('paramedic', 'Paramedic', 'health', 'vocational:emt', 'Emergency Medical Technician:38000;Paramedic:52000;Senior Paramedic:62000;Ambulance Supervisor:74000', { fitness: 40, stress: 8, risk: 0.03 }),
  t('psychologist', 'Psychologist', 'health', 'phd:psychology|master:psychology', 'Assistant Psychologist:52000;Clinical Psychologist:88000;Principal Psychologist:115000', { smarts: 60, stress: 6 }),
  t('physio', 'Physiotherapist', 'health', 'bachelor:kinesiology', 'Physiotherapist:62000;Senior Physiotherapist:76000;Clinic Lead:92000', { fitness: 40 }),
  t('dietitian', 'Dietitian', 'health', 'bachelor:nutrition', 'Dietitian:58000;Senior Dietitian:70000;Head of Nutrition:86000', {}),
  t('careworker', 'Healthcare Assistant', 'health', 'secondary', 'Care Assistant:28000;Senior Care Assistant:33000;Care Coordinator:41000', { stress: 6 }),
  t('radiographer', 'Radiographer', 'health', 'bachelor:biology,physics', 'Radiographer:62000;Senior Radiographer:74000;Lead Radiographer:88000', {}),
  t('medresearch', 'Medical Researcher', 'health', 'phd:biology,chemistry|medical', 'Postdoctoral Fellow:56000;Research Scientist:92000;Principal Investigator:135000;Research Director:180000', { smarts: 72, stress: 6, promoYears: 4 }),

  // ------------------------------------------------------------ technology
  t('software', 'Software Developer', 'tech', 'bachelor:cs,math,ee,physics|vocational:coding', 'Junior Developer:72000;Software Developer:105000;Senior Developer:145000;Staff Engineer:190000;Engineering Director:250000', { smarts: 58, hours: 42, stress: 5, from: 1955 }),
  t('gamedev', 'Game Developer', 'tech', 'bachelor:cs,math,design|vocational:coding', 'Junior Gameplay Programmer:60000;Game Programmer:85000;Lead Programmer:120000;Technical Director:165000', { smarts: 58, hours: 48, stress: 7, from: 1975 }),
  t('cyber', 'Cybersecurity Specialist', 'tech', 'bachelor:cs,ee,math', 'Security Analyst:80000;Security Engineer:115000;Security Lead:150000;Chief Information Security Officer:230000', { smarts: 62, stress: 6, from: 1990 }),
  t('datasci', 'Data Scientist', 'tech', 'bachelor:math,cs,physics,economics', 'Junior Data Analyst:68000;Data Scientist:110000;Senior Data Scientist:145000;Head of Data:200000', { smarts: 65, from: 2010 }),
  t('aieng', 'AI Engineer', 'tech', 'master:cs,math,physics|phd:cs,math,physics', 'Machine Learning Engineer:140000;Senior ML Engineer:190000;Principal AI Scientist:260000;Chief AI Officer:350000', { smarts: 75, hours: 45, stress: 6, from: 2015 }),
  t('itsupport', 'IT Support', 'tech', 'secondary', 'Helpdesk Technician:38000;IT Support Specialist:50000;Systems Administrator:72000;IT Manager:98000', { smarts: 45, from: 1980 }),
  t('webdev', 'Web Developer', 'tech', 'secondary', 'Junior Web Developer:48000;Web Developer:72000;Senior Web Developer:98000;Lead Web Developer:120000', { smarts: 55, from: 1995 }),
  t('hardware', 'Hardware Engineer', 'tech', 'bachelor:ee,physics', 'Hardware Engineer:95000;Senior Hardware Engineer:130000;Principal Engineer:170000', { smarts: 65, from: 1950 }),
  t('robotics', 'Robotics Engineer', 'tech', 'bachelor:mecheng,ee,cs', 'Robotics Engineer:92000;Senior Robotics Engineer:125000;Head of Robotics:170000', { smarts: 68, from: 1970 }),
  t('techexec', 'Product Manager', 'tech', 'bachelor:cs,business,economics,design|mba', 'Associate Product Manager:90000;Product Manager:130000;Senior Product Manager:165000;VP of Product:230000;Chief Technology Officer:320000', { smarts: 58, stress: 6, promoYears: 3 }),

  // ------------------------------------------------------------ engineering & science
  t('civileng', 'Civil Engineer', 'science', 'bachelor:civeng', 'Graduate Civil Engineer:62000;Civil Engineer:85000;Senior Civil Engineer:110000;Principal Engineer:140000', { smarts: 58 }),
  t('mecheng', 'Mechanical Engineer', 'science', 'bachelor:mecheng', 'Graduate Mechanical Engineer:66000;Mechanical Engineer:90000;Senior Mechanical Engineer:115000;Engineering Manager:145000', { smarts: 60 }),
  t('eleceng', 'Electrical Engineer', 'science', 'bachelor:ee', 'Graduate Electrical Engineer:68000;Electrical Engineer:95000;Senior Electrical Engineer:120000;Chief Engineer:150000', { smarts: 62 }),
  t('aero', 'Aerospace Engineer', 'science', 'bachelor:mecheng,physics,ee', 'Aerospace Engineer:85000;Senior Aerospace Engineer:120000;Lead Propulsion Engineer:150000;Chief Engineer:190000', { smarts: 72, stress: 6 }),
  t('chemeng', 'Chemical Engineer', 'science', 'bachelor:chemistry', 'Process Engineer:72000;Chemical Engineer:98000;Senior Chemical Engineer:125000;Plant Director:160000', { smarts: 62, risk: 0.01 }),
  t('envsci', 'Environmental Scientist', 'science', 'bachelor:envsci,biology,chemistry', 'Field Technician:45000;Environmental Scientist:68000;Senior Scientist:88000;Programme Director:110000', {}),
  t('physicist', 'Physicist', 'science', 'phd:physics', 'Postdoctoral Researcher:60000;Physicist:110000;Senior Physicist:140000;Laboratory Director:180000', { smarts: 78 }),
  t('chemist', 'Chemist', 'science', 'bachelor:chemistry', 'Laboratory Technician:45000;Chemist:70000;Senior Chemist:92000;Head of Laboratory:120000', { smarts: 58, risk: 0.01 }),
  t('astronomer', 'Astronomer', 'science', 'phd:physics,math', 'Research Fellow:62000;Astronomer:105000;Senior Astronomer:135000;Observatory Director:170000', { smarts: 78 }),
  t('geologist', 'Geologist', 'science', 'bachelor:envsci,physics,chemistry', 'Junior Geologist:58000;Geologist:85000;Senior Geologist:115000', {}),
  t('biologist', 'Biologist', 'science', 'bachelor:biology', 'Lab Assistant:40000;Biologist:66000;Senior Biologist:88000;Research Lead:110000', {}),
  t('marinebio', 'Marine Biologist', 'science', 'bachelor:biology,envsci', 'Research Assistant:42000;Marine Biologist:65000;Senior Marine Biologist:85000', { fitness: 35 }),
  t('architect', 'Architect', 'science', 'bachelor:architecture', 'Architectural Assistant:52000;Architect:85000;Senior Architect:115000;Partner:170000', { smarts: 55 }),

  // ------------------------------------------------------------ business & finance
  t('accountant', 'Accountant', 'business', 'bachelor:accounting,finance,math,economics', 'Junior Accountant:55000;Accountant:72000;Senior Accountant:92000;Finance Manager:120000;Chief Financial Officer:220000', { smarts: 55, hours: 45 }),
  t('ibanker', 'Investment Banker', 'business', 'bachelor:finance,economics,math,business|mba', 'Analyst:110000;Associate:180000;Vice President:260000;Managing Director:450000', { smarts: 68, hours: 70, stress: 9, promoYears: 3 }),
  t('analyst', 'Financial Analyst', 'business', 'bachelor:finance,economics,accounting,math,business', 'Junior Analyst:62000;Financial Analyst:82000;Senior Analyst:105000;Portfolio Manager:160000', { smarts: 58 }),
  t('actuary', 'Actuary', 'business', 'bachelor:math,economics,physics', 'Actuarial Analyst:72000;Actuary:115000;Senior Actuary:150000;Chief Actuary:200000', { smarts: 72 }),
  t('consultant', 'Management Consultant', 'business', 'bachelor:business,economics,finance,math,cs,mecheng|mba', 'Business Analyst:85000;Consultant:120000;Manager:165000;Partner:300000', { smarts: 62, hours: 55, stress: 7 }),
  t('marketing', 'Marketing', 'business', 'bachelor:marketing,communications,business,design,psychology', 'Marketing Coordinator:48000;Marketing Manager:82000;Marketing Director:130000;Chief Marketing Officer:210000', {}),
  t('hr', 'Human Resources', 'business', 'bachelor:psychology,business,sociology', 'HR Assistant:42000;HR Officer:58000;HR Manager:85000;HR Director:130000', {}),
  t('sales', 'Sales', 'business', 'secondary', 'Sales Representative:45000;Account Executive:65000;Sales Manager:95000;VP of Sales:170000', { stress: 6 }),
  t('banking', 'Retail Banking', 'business', 'secondary', 'Bank Teller:33000;Personal Banker:45000;Branch Manager:72000;Regional Manager:105000', {}),
  t('realestate', 'Real Estate Agent', 'business', 'secondary', 'Trainee Agent:35000;Real Estate Agent:62000;Senior Agent:90000;Broker:130000', { looks: 35, stress: 5 }),
  t('economist', 'Economist', 'business', 'master:economics|phd:economics', 'Junior Economist:72000;Economist:105000;Senior Economist:140000;Chief Economist:200000', { smarts: 70 }),
  t('executive', 'Corporate Management', 'business', 'mba|bachelor:business', 'Management Trainee:60000;Department Manager:95000;Director:150000;Executive Vice President:260000;Chief Executive Officer:650000', { smarts: 58, hours: 55, stress: 8, promoYears: 4 }),
  t('insurance', 'Insurance Underwriter', 'business', 'bachelor', 'Underwriting Assistant:45000;Underwriter:68000;Senior Underwriter:88000', {}),

  // ------------------------------------------------------------ law & government
  t('lawyer', 'Lawyer', 'law', 'law', 'Junior Associate:85000;Associate:135000;Senior Associate:180000;Partner:320000;Managing Partner:520000', { smarts: 65, hours: 55, stress: 8, promoYears: 3 }),
  t('prosecutor', 'Prosecutor', 'law', 'law', 'Assistant Prosecutor:65000;Prosecutor:95000;Senior Prosecutor:125000;Chief Prosecutor:165000', { smarts: 65, stress: 7 }),
  t('defender', 'Public Defender', 'law', 'law', 'Assistant Public Defender:62000;Public Defender:85000;Chief Public Defender:120000', { smarts: 62, stress: 8 }),
  t('judge', 'Judge', 'law', 'law', 'Magistrate:120000;District Judge:170000;Appeals Court Judge:210000;Supreme Court Justice:270000', { smarts: 72, minAge: 35, stress: 6, promoYears: 5 }),
  t('paralegal', 'Paralegal', 'law', 'associate:paralegal|bachelor:criminology,polisci,english,history', 'Legal Assistant:40000;Paralegal:55000;Senior Paralegal:68000', {}),
  t('civilservant', 'Civil Servant', 'law', 'bachelor', 'Administrative Officer:42000;Policy Officer:58000;Senior Policy Adviser:82000;Department Director:120000;Permanent Secretary:180000', { promoYears: 4 }),
  t('diplomat', 'Diplomat', 'law', 'bachelor:polisci,history,linguistics,economics', 'Attaché:58000;Third Secretary:72000;First Secretary:95000;Ambassador:160000', { smarts: 65, stress: 6, promoYears: 5 }),
  t('urbanplanner', 'Urban Planner', 'law', 'bachelor:civeng,architecture,envsci,sociology', 'Planning Officer:55000;Urban Planner:75000;Head of Planning:105000', {}),

  // ------------------------------------------------------------ emergency services
  t('police', 'Police', 'safety', 'secondary', 'Police Cadet:42000;Police Officer:62000;Detective:78000;Sergeant:88000;Lieutenant:102000;Chief of Police:150000', { fitness: 40, stress: 8, risk: 0.04, promoYears: 3 }),
  t('firefighter', 'Firefighter', 'safety', 'secondary', 'Recruit Firefighter:40000;Firefighter:56000;Fire Engineer:68000;Fire Captain:84000;Fire Chief:120000', { fitness: 55, stress: 7, risk: 0.05 }),
  t('dispatcher', 'Emergency Dispatcher', 'safety', 'secondary', 'Dispatcher:42000;Senior Dispatcher:52000;Dispatch Supervisor:64000', { stress: 8 }),
  t('corrections', 'Correctional Officer', 'safety', 'secondary', 'Correctional Officer:45000;Senior Officer:56000;Prison Warden:95000', { fitness: 35, stress: 8, risk: 0.03 }),
  t('forensic', 'Forensic Scientist', 'safety', 'bachelor:chemistry,biology,criminology', 'Forensic Technician:48000;Forensic Scientist:68000;Senior Forensic Scientist:88000;Crime Lab Director:120000', { smarts: 60 }),
  t('intel', 'Intelligence Analyst', 'safety', 'bachelor:polisci,cs,linguistics,history,math', 'Intelligence Analyst:68000;Senior Analyst:92000;Station Chief:135000;Deputy Director:190000', { smarts: 66, stress: 7, promoYears: 4 }),
  t('security', 'Security Guard', 'safety', 'none', 'Security Guard:30000;Security Supervisor:38000;Head of Security:52000', { fitness: 30, risk: 0.02 }),

  // ------------------------------------------------------------ skilled trades
  t('electrician', 'Electrician', 'trades', 'vocational:electrician', 'Apprentice Electrician:32000;Journeyman Electrician:56000;Master Electrician:78000;Electrical Contractor:105000', { risk: 0.02 }),
  t('plumber', 'Plumber', 'trades', 'vocational:plumbing', 'Apprentice Plumber:30000;Plumber:54000;Master Plumber:75000;Plumbing Contractor:100000', { risk: 0.02 }),
  t('carpenter', 'Carpenter', 'trades', 'vocational:carpentry', 'Apprentice Carpenter:29000;Carpenter:50000;Master Carpenter:68000;Joinery Business Owner:90000', { risk: 0.03 }),
  t('welder', 'Welder', 'trades', 'vocational:welding', 'Welder:44000;Senior Welder:58000;Welding Inspector:76000', { risk: 0.03 }),
  t('mechanic', 'Mechanic', 'trades', 'vocational:automotive', 'Apprentice Mechanic:30000;Mechanic:48000;Master Technician:65000;Garage Owner:85000', { risk: 0.02 }),
  t('hvac', 'HVAC Technician', 'trades', 'vocational:hvac', 'HVAC Apprentice:32000;HVAC Technician:52000;HVAC Supervisor:70000', { risk: 0.02 }),
  t('construction', 'Construction', 'trades', 'none', 'Labourer:33000;Skilled Labourer:42000;Site Foreman:62000;Site Manager:85000', { fitness: 40, risk: 0.05 }),
  t('painter', 'Painter & Decorator', 'trades', 'none', 'Painter:36000;Senior Decorator:46000;Decorating Contractor:62000', { risk: 0.01 }),

  // ------------------------------------------------------------ transport & logistics
  t('pilot', 'Airline Pilot', 'transport', 'vocational:flight|bachelor:aviation', 'First Officer:90000;Captain:180000;Senior Captain:240000;Chief Pilot:290000', { smarts: 58, fitness: 35, stress: 7, promoYears: 4 }),
  t('cabin', 'Flight Attendant', 'transport', 'secondary', 'Flight Attendant:40000;Senior Flight Attendant:52000;Cabin Purser:64000', { looks: 40, stress: 5 }),
  t('atc', 'Air Traffic Controller', 'transport', 'secondary', 'Trainee Controller:52000;Air Traffic Controller:120000;Senior Controller:150000', { smarts: 66, stress: 9 }),
  t('trucker', 'Truck Driver', 'transport', 'none', 'Delivery Driver:36000;HGV Driver:52000;Owner-Operator:72000', { license: 'driver', minAge: 21, stress: 5, risk: 0.02 }),
  t('taxi', 'Taxi Driver', 'transport', 'none', 'Rideshare Driver:28000;Licensed Taxi Driver:38000', { license: 'driver', minAge: 21 }),
  t('train', 'Train Driver', 'transport', 'secondary', 'Trainee Driver:45000;Train Driver:68000;Senior Train Driver:80000', { stress: 5 }),
  t('logistics', 'Logistics', 'transport', 'bachelor:business,economics,math|secondary', 'Warehouse Operative:30000;Logistics Coordinator:46000;Logistics Manager:72000;Supply Chain Director:125000', {}),
  t('shipcaptain', 'Merchant Navy', 'transport', 'secondary', 'Deckhand:34000;Third Mate:52000;Chief Officer:85000;Ship Captain:130000', { fitness: 35, risk: 0.02, promoYears: 4 }),

  // ------------------------------------------------------------ creative
  t('graphic', 'Graphic Designer', 'creative', 'bachelor:design,finearts|secondary', 'Junior Designer:40000;Graphic Designer:56000;Senior Designer:75000;Creative Director:120000', {}),
  t('photographer', 'Photographer', 'creative', 'none', "Photographer's Assistant:28000;Photographer:45000;Senior Photographer:65000", {}),
  t('journalist', 'Journalist', 'creative', 'bachelor:journalism,english,communications,polisci,history', 'Junior Reporter:38000;Reporter:55000;Correspondent:75000;Editor:95000;Editor-in-Chief:150000', { stress: 6 }),
  t('animator', 'Animator', 'creative', 'bachelor:film,finearts,design', 'Junior Animator:45000;Animator:65000;Senior Animator:85000;Animation Director:120000', {}),
  t('interior', 'Interior Designer', 'creative', 'bachelor:design,architecture,finearts', 'Design Assistant:38000;Interior Designer:56000;Senior Interior Designer:78000', {}),
  t('fashion', 'Fashion Designer', 'creative', 'bachelor:design,finearts', 'Design Intern:30000;Assistant Designer:45000;Fashion Designer:72000;Head Designer:130000', { looks: 30, stress: 6 }),
  t('filmeditor', 'Film Editor', 'creative', 'bachelor:film', 'Assistant Editor:40000;Film Editor:65000;Senior Editor:90000', { hours: 48 }),
  t('curator', 'Museum Curator', 'creative', 'master:history,finearts|phd:history', 'Curatorial Assistant:40000;Curator:60000;Senior Curator:80000;Museum Director:130000', { smarts: 60 }),
  t('copywriter', 'Copywriter', 'creative', 'bachelor:english,communications,marketing,journalism', 'Junior Copywriter:42000;Copywriter:58000;Senior Copywriter:78000;Head of Content:105000', {}),
  t('tattoo', 'Tattoo Artist', 'creative', 'none', 'Apprentice Tattooist:20000;Tattoo Artist:42000;Studio Owner:70000', {}),

  // ------------------------------------------------------------ retail & hospitality
  t('chef', 'Chef', 'hospitality', 'vocational:culinary|none', 'Line Cook:28000;Sous Chef:42000;Head Chef:60000;Executive Chef:85000', { hours: 50, stress: 7, risk: 0.02 }),
  t('baker', 'Baker', 'hospitality', 'none', 'Bakery Assistant:25000;Baker:34000;Head Baker:44000', { hours: 45 }),
  t('waiter', 'Waiting Staff', 'hospitality', 'none', 'Waiter:24000;Head Waiter:32000;Restaurant Manager:52000', { stress: 5 }),
  t('bartender', 'Bartender', 'hospitality', 'none', 'Bartender:26000;Head Bartender:34000;Bar Manager:48000', { minAge: 21 }),
  t('hotel', 'Hotel Management', 'hospitality', 'bachelor:hospitality,business|secondary', 'Front Desk Agent:30000;Guest Services Supervisor:40000;Hotel Manager:68000;General Manager:110000', {}),
  t('retail', 'Retail', 'hospitality', 'none', 'Sales Assistant:26000;Shift Supervisor:32000;Store Manager:52000;Regional Manager:85000', {}),
  t('hairdresser', 'Hairdresser', 'hospitality', 'vocational:cosmetology', 'Junior Stylist:24000;Stylist:36000;Senior Stylist:48000;Salon Owner:65000', { looks: 25 }),
  t('cleaner', 'Cleaner', 'hospitality', 'none', 'Cleaner:25000;Cleaning Supervisor:31000;Facilities Manager:48000', {}),
  t('eventplanner', 'Event Planner', 'hospitality', 'bachelor:hospitality,communications,marketing|secondary', 'Event Assistant:34000;Event Planner:50000;Senior Event Manager:72000', { stress: 6 }),

  // ------------------------------------------------------------ outdoors
  t('farmer', 'Farmer', 'outdoors', 'none', 'Farmhand:27000;Farmer:45000;Farm Manager:65000', { fitness: 40, hours: 55, risk: 0.03 }),
  t('agriscience', 'Agricultural Scientist', 'outdoors', 'bachelor:agriculture,biology,envsci', 'Research Technician:44000;Agronomist:66000;Senior Agricultural Scientist:88000', {}),
  t('landscaper', 'Landscape Gardener', 'outdoors', 'none', 'Gardener:28000;Landscape Gardener:38000;Head Groundskeeper:50000', { fitness: 30, risk: 0.01 }),
  t('ranger', 'Park Ranger', 'outdoors', 'bachelor:envsci,biology,agriculture', 'Seasonal Ranger:32000;Park Ranger:48000;Chief Ranger:68000', { fitness: 40 }),
  t('zookeeper', 'Zookeeper', 'outdoors', 'none', 'Assistant Zookeeper:27000;Zookeeper:36000;Head Keeper:50000', { risk: 0.02 }),
  t('fisher', 'Commercial Fisher', 'outdoors', 'none', 'Deckhand:30000;Fisher:45000;Boat Skipper:70000', { fitness: 40, risk: 0.05 }),

  // ------------------------------------------------------------ education
  t('teacher', 'Teacher', 'education', 'bachelor', 'Newly Qualified Teacher:42000;Teacher:54000;Head of Department:66000;Deputy Head:80000;Headteacher:105000', { stress: 7, promoYears: 4 }),
  t('ta', 'Teaching Assistant', 'education', 'secondary', 'Teaching Assistant:24000;Senior Teaching Assistant:29000', { stress: 5 }),
  t('professor', 'University Academic', 'education', 'phd', 'Lecturer:62000;Assistant Professor:80000;Associate Professor:98000;Professor:130000;Dean:180000', { smarts: 72, promoYears: 5 }),
  t('librarian', 'Librarian', 'education', 'bachelor:english,history,communications,linguistics', 'Library Assistant:28000;Librarian:48000;Head Librarian:65000', { stress: 2 }),
  t('nursery', 'Childcare Worker', 'education', 'associate:earlyyears|secondary', 'Nursery Assistant:24000;Nursery Practitioner:29000;Nursery Manager:40000', { stress: 5 }),

  // ------------------------------------------------------------ military
  t('enlisted', 'Armed Forces (Enlisted)', 'military', 'secondary', 'Private:30000;Corporal:36000;Sergeant:45000;Staff Sergeant:52000;Warrant Officer:64000', { fitness: 50, stress: 7, risk: 0.04, promoYears: 3 }),
  t('officer', 'Armed Forces (Officer)', 'military', 'bachelor', 'Second Lieutenant:48000;Captain:68000;Major:86000;Colonel:112000;General:190000', { fitness: 50, smarts: 55, stress: 8, risk: 0.03, promoYears: 4 }),

  // ------------------------------------------------------------ care & community
  t('socialworker', 'Social Worker', 'care', 'bachelor:socialwork,sociology,psychology', 'Social Worker:48000;Senior Social Worker:58000;Team Manager:72000', { stress: 8 }),
  t('counsellor', 'Counsellor', 'care', 'bachelor:psychology,socialwork', 'Trainee Counsellor:36000;Counsellor:48000;Senior Counsellor:62000', { stress: 6 }),
  t('trainer', 'Personal Trainer', 'care', 'none', 'Gym Instructor:26000;Personal Trainer:42000;Head Trainer:58000', { fitness: 65 }),
  t('clergy', 'Clergy', 'care', 'bachelor:philosophy,history,sociology', 'Assistant Minister:32000;Minister:44000;Senior Minister:56000', { stress: 4 }),
  t('charity', 'Charity Worker', 'care', 'bachelor', 'Charity Officer:34000;Programme Manager:52000;Charity Director:85000', {}),

  // ------------------------------------------------------------ additional careers (v0.2)
  t('astronaut', 'Astronaut', 'science', 'phd:physics,mecheng,ee,biology|master:physics,mecheng,ee|medical', 'Astronaut Candidate:95000;Astronaut:130000;Mission Specialist:155000;Mission Commander:185000', { smarts: 80, fitness: 65, stress: 8, risk: 0.02, minAge: 26, promoYears: 4, from: 1961 }),
  t('model', 'Fashion Model', 'creative', 'none', 'New Face:25000;Catalogue Model:48000;Runway Model:110000;Supermodel:600000', { looks: 78, minAge: 16, stress: 6, promoYears: 2 }),
  t('director', 'Film Director', 'creative', 'bachelor:film,theatre,english', 'Assistant Director:52000;Director:120000;Acclaimed Director:300000;Auteur:900000', { smarts: 60, hours: 55, stress: 8, promoYears: 4 }),
  t('newsanchor', 'News Presenter', 'creative', 'bachelor:journalism,communications,polisci', 'Field Reporter:45000;News Presenter:95000;Chief Anchor:250000', { looks: 55, stress: 7 }),
  t('chefceleb', 'Celebrity Chef', 'hospitality', 'vocational:culinary', 'Chef de Partie:36000;TV Chef:90000;Restaurant Empire Founder:450000', { looks: 40, hours: 55, stress: 7, promoYears: 4 }),
  t('detective', 'Private Investigator', 'safety', 'secondary', 'Junior Investigator:42000;Private Investigator:62000;Agency Director:105000', { smarts: 60 }),
  t('spy', 'Intelligence Officer', 'safety', 'bachelor:linguistics,polisci,cs,history', 'Case Officer:72000;Senior Officer:98000;Head of Station:140000;Director of Operations:210000', { smarts: 70, fitness: 45, stress: 9, risk: 0.02, promoYears: 4 }),
  t('coach', 'Sports Coach', 'care', 'bachelor:kinesiology|secondary', 'Assistant Coach:34000;Head Coach:68000;Performance Director:120000', { fitness: 50 }),
  t('esports', 'Esports Professional', 'starter', 'none', 'Amateur Player:12000;Pro Player:65000;Team Captain:150000', { minAge: 16, stress: 6, partTime: false, hours: 50, from: 2005 }),
  t('streamer', 'Live Streamer', 'creative', 'none', 'Part-time Streamer:8000;Partnered Streamer:55000;Top Streamer:250000', { minAge: 16, stress: 5, from: 2010 }),
  t('librarian2', 'Archivist', 'education', 'master:history,english,linguistics', 'Assistant Archivist:38000;Archivist:55000;Head of Archives:78000', {}),
  t('sommelier', 'Sommelier', 'hospitality', 'none', 'Wine Waiter:30000;Sommelier:52000;Head Sommelier:80000', { minAge: 21, smarts: 50 }),
  t('locksmith', 'Locksmith', 'trades', 'none', 'Trainee Locksmith:28000;Locksmith:44000;Security Systems Specialist:62000', {}),
  t('roofer', 'Roofer', 'trades', 'none', 'Roofing Labourer:32000;Roofer:47000;Roofing Contractor:68000', { fitness: 40, risk: 0.05 }),
  t('bricklayer', 'Bricklayer', 'trades', 'none', 'Apprentice Bricklayer:28000;Bricklayer:48000;Master Builder:72000', { fitness: 40, risk: 0.03 }),
  t('dispatcher2', 'Air Cabin Engineer', 'transport', 'vocational:automotive|bachelor:mecheng', 'Aircraft Mechanic:52000;Licensed Engineer:78000;Chief Engineer:105000', { smarts: 55, risk: 0.01 }),
  t('busdriver', 'Bus Driver', 'transport', 'none', 'Bus Driver:36000;Senior Driver:42000;Depot Supervisor:55000', { license: 'driver', minAge: 21 }),
  t('postal', 'Postal Worker', 'transport', 'none', 'Postal Worker:32000;Senior Postal Worker:38000;Delivery Office Manager:55000', { fitness: 30 }),
  t('optometrist', 'Optometrist', 'health', 'bachelor:biology,physics', 'Optometrist:90000;Senior Optometrist:110000;Practice Owner:150000', { smarts: 60 }),
  t('midwife', 'Midwife', 'health', 'bachelor:nursing', 'Midwife:62000;Senior Midwife:76000;Head of Midwifery:98000', { stress: 7 }),
  t('ot', 'Occupational Therapist', 'health', 'bachelor:psychology,kinesiology', 'Occupational Therapist:64000;Senior OT:78000;Therapy Lead:92000', {}),
  t('sciencewriter', 'Science Communicator', 'science', 'bachelor:biology,physics,chemistry,envsci,journalism', 'Science Writer:48000;Science Editor:70000;Head of Public Engagement:95000', {}),
  t('ux', 'UX Designer', 'tech', 'bachelor:design,psychology,cs|vocational:coding', 'Junior UX Designer:62000;UX Designer:92000;Lead Designer:125000;Head of Design:165000', { from: 1995 }),
  t('devops', 'Cloud Engineer', 'tech', 'bachelor:cs,ee|vocational:coding', 'Cloud Support Engineer:70000;Cloud Engineer:110000;Principal Cloud Architect:165000', { smarts: 60, from: 2009 }),
  t('qa', 'QA Tester', 'tech', 'secondary', 'Game Tester:30000;QA Engineer:62000;QA Lead:88000', {}),
  t('quant', 'Quantitative Trader', 'business', 'master:math,physics,cs,economics|phd:math,physics', 'Junior Quant:150000;Quant Trader:280000;Head of Trading:600000', { smarts: 82, hours: 60, stress: 9, from: 1975 }),
  t('auditor', 'Auditor', 'business', 'bachelor:accounting,finance', 'Audit Associate:58000;Auditor:76000;Audit Manager:105000;Audit Partner:210000', { smarts: 55, hours: 48 }),
  t('procurement', 'Procurement', 'business', 'bachelor:business,economics', 'Buyer:48000;Senior Buyer:65000;Procurement Director:115000', {}),
  t('translator', 'Translator', 'creative', 'bachelor:linguistics', 'Translator:45000;Senior Translator:60000;Conference Interpreter:90000', { smarts: 60 }),
  t('tourguide', 'Tour Guide', 'hospitality', 'none', 'Tour Guide:26000;Senior Guide:34000;Tour Company Manager:55000', { minAge: 18 }),
  t('dogtrainer', 'Animal Trainer', 'outdoors', 'none', 'Dog Trainer:28000;Animal Trainer:38000;Head of Animal Behaviour:56000', {}),
  t('winemaker', 'Winemaker', 'outdoors', 'bachelor:agriculture,chemistry|none', 'Cellar Hand:28000;Assistant Winemaker:42000;Head Winemaker:85000', {}),
  // ------------------------------------------------------------ 0.24.0: more of the working world
  // starter & part-time
  t('kitchenporter', 'Kitchen Porter', 'starter', 'none', 'Kitchen Porter:11000;Head Porter:14000', { ...PT, minAge: 15 }),
  t('caddie', 'Golf Caddie', 'starter', 'none', 'Caddie:7000;Senior Caddie:10000', { ...PT, minAge: 14, fitness: 30 }),
  t('farmhand', 'Seasonal Farmhand', 'starter', 'none', 'Fruit Picker:8000;Farmhand:11000', { ...PT, minAge: 15, fitness: 30 }),
  t('callcentre', 'Call Centre Agent', 'starter', 'none', 'Call Centre Agent:13000;Team Leader:17000', { ...PT, minAge: 16, stress: 5, from: 1975 }),
  t('petsitter', 'Pet Sitter', 'starter', 'none', 'Pet Sitter:4500', { ...PT, minAge: 13 }),
  t('swimteacher', 'Swimming Teacher', 'starter', 'none', 'Swimming Teacher:11000;Lead Swimming Teacher:14000', { ...PT, minAge: 16, fitness: 40 }),
  t('referee', 'Youth Referee', 'starter', 'none', 'Referee:5000;County Referee:8000', { ...PT, minAge: 14, fitness: 35 }),
  t('rideshare', 'Ride-share Driver', 'starter', 'none', 'Ride-share Driver:19000', { ...PT, minAge: 21, license: 'driver', from: 2012 }),
  t('fooddelivery', 'Food Delivery Rider', 'starter', 'none', 'Delivery Rider:14000', { ...PT, minAge: 16, fitness: 25, from: 2014, risk: 0.02 }),
  t('boxoffice', 'Box Office Assistant', 'starter', 'none', 'Box Office Assistant:9500;Box Office Supervisor:12500', { ...PT, minAge: 16 }),
  t('invigilator', 'Exam Invigilator', 'starter', 'secondary', 'Invigilator:6000', { ...PT, minAge: 18 }),
  t('lunchsupervisor', 'School Lunch Supervisor', 'starter', 'none', 'Lunchtime Supervisor:7000', { ...PT, minAge: 18 }),
  // healthcare
  t('anaesthetist', 'Anaesthetist', 'health', 'medical', 'Anaesthesia Resident:64000;Anaesthetist:360000;Senior Anaesthetist:420000', { smarts: 75, hours: 55, stress: 8, promoYears: 5 }),
  t('paediatrician', 'Paediatrician', 'health', 'medical', 'Paediatric Resident:62000;Paediatrician:210000;Senior Paediatrician:260000', { smarts: 70, hours: 50, stress: 7, promoYears: 4 }),
  t('emergencydoc', 'Emergency Physician', 'health', 'medical', 'Emergency Resident:64000;Emergency Physician:290000;Head of Emergency:360000', { smarts: 72, hours: 50, stress: 9, promoYears: 4, risk: 0.01 }),
  t('radiologist', 'Radiologist', 'health', 'medical', 'Radiology Resident:64000;Radiologist:400000;Lead Radiologist:470000', { smarts: 75, stress: 6, promoYears: 5 }),
  t('pharmtech', 'Pharmacy Technician', 'health', 'secondary', 'Pharmacy Technician:38000;Senior Technician:46000', { stress: 4 }),
  t('nursingassistant', 'Nursing Assistant', 'health', 'none', 'Healthcare Assistant:34000;Senior Healthcare Assistant:40000', { stress: 6, risk: 0.01 }),
  t('speechtherapist', 'Speech & Language Therapist', 'health', 'bachelor:linguistics,psychology', 'Speech Therapist:68000;Senior Speech Therapist:82000;Clinical Lead:96000', {}),
  t('audiologist', 'Audiologist', 'health', 'bachelor:biology,physics', 'Audiologist:72000;Senior Audiologist:88000', {}),
  t('labscientist', 'Medical Lab Scientist', 'health', 'bachelor:biology,chemistry', 'Lab Scientist:52000;Senior Lab Scientist:64000;Lab Manager:82000', { smarts: 55 }),
  t('phlebotomist', 'Phlebotomist', 'health', 'secondary', 'Phlebotomist:36000;Senior Phlebotomist:42000', {}),
  t('hospitaladmin', 'Hospital Administrator', 'health', 'bachelor:business,finance,nursing', 'Ward Administrator:42000;Service Manager:72000;Hospital Director:150000', { stress: 6 }),
  t('porter', 'Hospital Porter', 'health', 'none', 'Porter:30000;Porter Supervisor:36000', { fitness: 30 }),
  t('massage', 'Massage Therapist', 'health', 'vocational:cosmetology|secondary', 'Massage Therapist:42000;Senior Therapist:52000', {}),
  t('vetnurse', 'Veterinary Nurse', 'health', 'secondary', 'Veterinary Nurse:36000;Head Veterinary Nurse:44000', { stress: 5 }),
  // technology
  t('mobiledev', 'Mobile App Developer', 'tech', 'bachelor:cs|vocational:coding', 'Junior App Developer:72000;App Developer:110000;Lead Mobile Engineer:150000', { smarts: 60, from: 2008 }),
  t('dba', 'Database Administrator', 'tech', 'bachelor:cs,math|vocational:coding', 'Junior DBA:62000;Database Administrator:98000;Data Platform Lead:135000', { smarts: 60, from: 1975 }),
  t('networkeng', 'Network Engineer', 'tech', 'bachelor:cs,ee|vocational:coding', 'Network Technician:52000;Network Engineer:92000;Network Architect:135000', { smarts: 55, from: 1985 }),
  t('cloud', 'Cloud Engineer', 'tech', 'bachelor:cs|vocational:coding', 'Cloud Engineer:105000;Senior Cloud Engineer:140000;Cloud Architect:175000', { smarts: 62, from: 2008 }),
  t('productmgr', 'Product Manager', 'tech', 'bachelor', 'Associate Product Manager:85000;Product Manager:125000;Head of Product:175000;Chief Product Officer:240000', { smarts: 60, stress: 6, from: 1995 }),
  t('techwriter', 'Technical Writer', 'tech', 'bachelor:english,communications,cs', 'Technical Writer:62000;Senior Technical Writer:80000;Documentation Lead:98000', { from: 1960 }),
  t('sysadmin', 'Systems Administrator', 'tech', 'bachelor:cs|vocational:coding|secondary', 'IT Technician:48000;Systems Administrator:78000;Infrastructure Manager:115000', { from: 1970 }),
  t('computerop', 'Computer Operator', 'tech', 'secondary', 'Computer Operator:32000;Senior Operator:40000;Operations Supervisor:50000', { from: 1955, until: 1995 }),
  t('gametester', 'Game Tester', 'tech', 'none', 'QA Tester:30000;Senior Tester:40000;QA Lead:58000', { minAge: 18, from: 1985 }),
  t('blockchain', 'Blockchain Developer', 'tech', 'bachelor:cs,math|vocational:coding', 'Smart Contract Developer:105000;Senior Blockchain Engineer:150000', { smarts: 65, stress: 6, from: 2015 }),
  t('mlops', 'Machine Learning Engineer', 'tech', 'bachelor:cs,math,physics', 'ML Engineer:135000;Senior ML Engineer:185000;Principal ML Engineer:250000', { smarts: 72, from: 2014 }),
  t('itconsult', 'IT Consultant', 'tech', 'bachelor:cs,business|vocational:coding', 'IT Consultant:70000;Senior Consultant:100000;Practice Lead:145000', { from: 1975, stress: 5 }),
  // engineering & science
  t('meteorologist', 'Meteorologist', 'science', 'bachelor:physics,envsci,math', 'Weather Forecaster:58000;Meteorologist:82000;Chief Meteorologist:110000', { smarts: 62 }),
  t('oceanographer', 'Oceanographer', 'science', 'bachelor:envsci,physics,biology', 'Research Assistant:48000;Oceanographer:78000;Principal Scientist:112000', { smarts: 62 }),
  t('statistician', 'Statistician', 'science', 'bachelor:math,economics', 'Statistician:72000;Senior Statistician:98000;Head of Statistics:130000', { smarts: 68 }),
  t('archaeologist', 'Archaeologist', 'science', 'bachelor:history', 'Field Archaeologist:36000;Project Archaeologist:52000;Director of Excavations:76000', { fitness: 30 }),
  t('nuclear', 'Nuclear Engineer', 'science', 'bachelor:physics,mecheng', 'Graduate Nuclear Engineer:82000;Nuclear Engineer:120000;Plant Chief Engineer:165000', { smarts: 70, from: 1950, stress: 6 }),
  t('biomedeng', 'Biomedical Engineer', 'science', 'bachelor:mecheng,ee,biology', 'Biomedical Engineer:74000;Senior Biomedical Engineer:100000;R&D Director:145000', { smarts: 65 }),
  t('materials', 'Materials Scientist', 'science', 'bachelor:chemistry,physics', 'Materials Scientist:72000;Senior Scientist:98000;Head of Materials:130000', { smarts: 65 }),
  t('labtech', 'Laboratory Technician', 'science', 'secondary|bachelor:chemistry,biology', 'Lab Technician:38000;Senior Lab Technician:48000;Lab Supervisor:60000', {}),
  t('surveyor', 'Land Surveyor', 'science', 'bachelor:civeng,math|secondary', 'Survey Technician:42000;Land Surveyor:68000;Chartered Surveyor:92000', { fitness: 25 }),
  t('geneticist', 'Geneticist', 'science', 'phd:biology', 'Postdoctoral Researcher:56000;Geneticist:98000;Head of Genomics:150000', { smarts: 75, from: 1960 }),
  t('petroleum', 'Petroleum Engineer', 'science', 'bachelor:mecheng,chemistry,physics', 'Graduate Petroleum Engineer:92000;Petroleum Engineer:135000;Chief Petroleum Engineer:190000', { smarts: 62, risk: 0.01 }),
  t('mininge', 'Mining Engineer', 'science', 'bachelor:mecheng,civeng,chemistry', 'Mining Engineer:78000;Senior Mining Engineer:105000;Mine Manager:150000', { risk: 0.02 }),
  // business & finance
  t('projectmgr', 'Project Manager', 'business', 'bachelor|secondary', 'Project Coordinator:52000;Project Manager:88000;Programme Director:135000', { stress: 6 }),
  t('opsmgr', 'Operations Manager', 'business', 'bachelor:business,economics|secondary', 'Operations Supervisor:50000;Operations Manager:85000;Chief Operating Officer:210000', { stress: 6, promoYears: 4 }),
  t('bizanalyst', 'Business Analyst', 'business', 'bachelor', 'Business Analyst:70000;Senior Business Analyst:92000;Head of Analysis:120000', { smarts: 55, from: 1975 }),
  t('fundmanager', 'Fund Manager', 'business', 'bachelor:finance,economics,math', 'Investment Analyst:90000;Portfolio Manager:180000;Chief Investment Officer:320000', { smarts: 68, hours: 55, stress: 8, promoYears: 4 }),
  t('trader', 'Stock Trader', 'business', 'bachelor:finance,economics,math,physics', 'Trading Assistant:80000;Trader:160000;Head of Trading:280000', { smarts: 65, hours: 60, stress: 9 }),
  t('taxadviser', 'Tax Adviser', 'business', 'bachelor:accounting,finance,economics', 'Tax Associate:58000;Tax Adviser:85000;Tax Partner:180000', { smarts: 58 }),
  t('payroll', 'Payroll Clerk', 'business', 'secondary', 'Payroll Clerk:40000;Payroll Supervisor:52000;Payroll Manager:68000', {}),
  t('admin', 'Administrative Assistant', 'business', 'secondary', 'Office Junior:30000;Administrative Assistant:40000;Office Manager:56000', {}),
  t('receptionist', 'Receptionist', 'business', 'none', 'Receptionist:30000;Senior Receptionist:35000;Front of House Manager:44000', { minAge: 16 }),
  t('typist', 'Typist', 'business', 'secondary', 'Typist:28000;Senior Typist:33000;Typing Pool Supervisor:40000', { until: 1995 }),
  t('switchboard', 'Switchboard Operator', 'business', 'none', 'Telephone Operator:27000;Chief Operator:34000', { until: 1990 }),
  t('execassistant', 'Executive Assistant', 'business', 'secondary|bachelor', 'Personal Assistant:48000;Executive Assistant:65000;Chief of Staff:110000', { stress: 6 }),
  t('recruiter', 'Recruiter', 'business', 'bachelor|secondary', 'Recruitment Consultant:45000;Senior Recruiter:65000;Talent Director:110000', { looks: 40, stress: 6 }),
  t('pr', 'Public Relations', 'business', 'bachelor:communications,journalism,marketing,english', 'PR Assistant:42000;PR Manager:72000;Director of Communications:130000', { looks: 40, stress: 6 }),
  t('advertising', 'Advertising', 'business', 'bachelor:marketing,communications,design', 'Account Executive:48000;Account Director:90000;Agency Managing Director:170000', { stress: 6 }),
  t('mortgage', 'Mortgage Adviser', 'business', 'secondary|bachelor:finance', 'Mortgage Adviser:46000;Senior Adviser:62000;Branch Manager:82000', {}),
  t('claims', 'Insurance Claims Handler', 'business', 'secondary', 'Claims Handler:38000;Claims Manager:58000;Head of Claims:90000', {}),
  t('propertymgr', 'Property Manager', 'business', 'secondary|bachelor:business', 'Lettings Negotiator:36000;Property Manager:58000;Portfolio Manager:85000', {}),
  t('compliance', 'Compliance Officer', 'business', 'bachelor:business,finance,polisci,economics', 'Compliance Analyst:62000;Compliance Officer:85000;Chief Compliance Officer:170000', { smarts: 55, from: 1980 }),
  t('riskmgr', 'Risk Manager', 'business', 'bachelor:finance,economics,math', 'Risk Analyst:72000;Risk Manager:110000;Chief Risk Officer:220000', { smarts: 62, from: 1980 }),
  t('vc', 'Venture Capitalist', 'business', 'mba|bachelor:finance,cs,economics', 'Associate:130000;Principal:200000;General Partner:350000', { smarts: 68, stress: 7, promoYears: 4, from: 1970 }),
  t('socialmedia', 'Social Media Manager', 'business', 'bachelor:marketing,communications,journalism|secondary', 'Social Media Executive:40000;Social Media Manager:60000;Head of Social:90000', { from: 2008 }),
  t('seo', 'SEO Specialist', 'business', 'bachelor|vocational:coding|secondary', 'SEO Executive:44000;SEO Manager:68000;Head of Search:95000', { from: 2000 }),
  t('ecommerce', 'E-commerce Manager', 'business', 'bachelor:business,marketing|secondary', 'E-commerce Assistant:40000;E-commerce Manager:72000;Head of Digital:115000', { from: 2000 }),
  t('customerservice', 'Customer Service Adviser', 'business', 'none', 'Customer Service Adviser:30000;Team Leader:38000;Customer Service Manager:52000', { minAge: 16, stress: 5 }),
  // law & government
  t('courtclerk', 'Court Clerk', 'law', 'secondary', 'Court Clerk:38000;Senior Clerk:48000;Chief Clerk:62000', {}),
  t('policyanalyst', 'Policy Analyst', 'law', 'bachelor:polisci,economics,sociology', 'Policy Analyst:58000;Senior Policy Adviser:82000;Director of Policy:120000', { smarts: 58 }),
  t('immigration', 'Immigration Officer', 'law', 'secondary', 'Immigration Officer:46000;Senior Immigration Officer:60000;Chief Immigration Officer:82000', { stress: 6 }),
  t('customs', 'Customs Officer', 'law', 'secondary', 'Customs Officer:44000;Senior Customs Officer:58000;Port Customs Chief:80000', { stress: 5 }),
  t('taxinspector', 'Tax Inspector', 'law', 'bachelor:accounting,finance,economics', 'Tax Inspector:58000;Senior Inspector:78000;Head of Investigations:110000', { smarts: 58 }),
  t('probation', 'Probation Officer', 'law', 'bachelor:criminology,socialwork,psychology', 'Probation Officer:52000;Senior Probation Officer:64000;Probation Manager:80000', { stress: 7 }),
  t('legalsec', 'Legal Secretary', 'law', 'secondary|associate:paralegal', 'Legal Secretary:40000;Senior Legal Secretary:50000;Practice Manager:68000', {}),
  t('patentattorney', 'Patent Attorney', 'law', 'law', 'Trainee Patent Attorney:90000;Patent Attorney:170000;Patent Partner:280000', { smarts: 70, hours: 50, stress: 7, promoYears: 4 }),
  t('bailiff', 'Bailiff', 'law', 'secondary', 'Enforcement Agent:36000;Senior Enforcement Agent:46000', { fitness: 35, stress: 7, risk: 0.01 }),
  t('councilofficer', 'Council Officer', 'law', 'secondary|bachelor', 'Council Officer:38000;Senior Officer:52000;Head of Service:85000', {}),
  // emergency services
  t('coastguard', 'Coastguard', 'safety', 'secondary', 'Coastguard Officer:44000;Senior Coastguard:56000;Station Commander:72000', { fitness: 50, stress: 7, risk: 0.03 }),
  t('bodyguard', 'Close Protection Officer', 'safety', 'secondary', 'Close Protection Officer:60000;Team Leader:85000;Head of Security Detail:120000', { fitness: 60, stress: 7, risk: 0.03, minAge: 21 }),
  t('trafficwarden', 'Traffic Warden', 'safety', 'none', 'Civil Enforcement Officer:32000;Senior Enforcement Officer:38000', { stress: 6 }),
  t('fireinvestigator', 'Fire Investigator', 'safety', 'secondary|bachelor:chemistry', 'Fire Investigator:62000;Senior Fire Investigator:80000', { stress: 6, risk: 0.01 }),
  t('emergencyplanner', 'Emergency Planner', 'safety', 'bachelor', 'Emergency Planning Officer:52000;Emergency Planning Manager:75000', {}),
  // skilled trades
  t('glazier', 'Glazier', 'trades', 'none', 'Apprentice Glazier:28000;Glazier:46000;Glazing Contractor:64000', { risk: 0.02 }),
  t('plasterer', 'Plasterer', 'trades', 'none', 'Apprentice Plasterer:27000;Plasterer:45000;Plastering Contractor:62000', { fitness: 30 }),
  t('tiler', 'Tiler', 'trades', 'none', 'Apprentice Tiler:27000;Tiler:44000;Tiling Contractor:60000', {}),
  t('scaffolder', 'Scaffolder', 'trades', 'none', 'Labourer:30000;Scaffolder:50000;Scaffolding Supervisor:66000', { fitness: 45, risk: 0.04 }),
  t('gasengineer', 'Gas Engineer', 'trades', 'vocational:plumbing,hvac', 'Trainee Gas Engineer:34000;Gas Engineer:58000;Gas Contractor:78000', { risk: 0.01 }),
  t('solar', 'Solar Panel Installer', 'trades', 'vocational:electrician|none', 'Solar Installer:42000;Lead Installer:54000;Installation Manager:72000', { fitness: 35, risk: 0.02, from: 2005 }),
  t('evtech', 'EV Technician', 'trades', 'vocational:automotive,electrician', 'EV Technician:52000;Senior EV Technician:66000;Workshop Manager:80000', { from: 2012 }),
  t('stonemason', 'Stonemason', 'trades', 'none', 'Apprentice Mason:28000;Stonemason:46000;Master Mason:64000', { fitness: 40, risk: 0.02 }),
  t('farrier', 'Farrier', 'trades', 'none', 'Apprentice Farrier:26000;Farrier:48000;Master Farrier:66000', { fitness: 45, risk: 0.02 }),
  t('upholsterer', 'Upholsterer', 'trades', 'none', 'Upholsterer:34000;Master Upholsterer:46000', {}),
  t('liftengineer', 'Lift Engineer', 'trades', 'vocational:electrician|secondary', 'Lift Engineer:62000;Senior Lift Engineer:80000', { risk: 0.02 }),
  t('crane', 'Crane Operator', 'trades', 'secondary', 'Crane Operator:56000;Tower Crane Operator:72000', { minAge: 21, risk: 0.02 }),
  t('handyman', 'Handyman', 'trades', 'none', 'Odd-Job Handyman:30000;Handyman:40000', {}),
  t('windowcleaner', 'Window Cleaner', 'trades', 'none', 'Window Cleaner:26000;Round Owner:36000', { risk: 0.02 }),
  t('chimneysweep', 'Chimney Sweep', 'trades', 'none', 'Chimney Sweep:30000;Master Sweep:40000', {}),
  t('pestcontrol', 'Pest Controller', 'trades', 'secondary', 'Pest Control Technician:36000;Pest Control Manager:50000', {}),
  t('jeweller', 'Jeweller', 'trades', 'none', 'Bench Jeweller:36000;Jeweller:50000;Master Goldsmith:70000', {}),
  t('watchmaker', 'Watchmaker', 'trades', 'none', 'Watch Repairer:38000;Watchmaker:56000;Master Watchmaker:80000', { smarts: 50 }),
  t('tailor', 'Tailor', 'trades', 'none', 'Alterations Tailor:28000;Tailor:42000;Master Tailor:64000', {}),
  t('cobbler', 'Shoe Repairer', 'trades', 'none', 'Cobbler:26000;Master Cobbler:34000', {}),
  t('pianotuner', 'Piano Tuner', 'trades', 'none', 'Piano Tuner:36000;Piano Technician:48000', {}),
  // transport & logistics
  t('deckhand', 'Ferry Deckhand', 'transport', 'none', 'Deckhand:32000;Bosun:42000;Mate:56000', { fitness: 35, risk: 0.02 }),
  t('metrodriver', 'Tram & Metro Driver', 'transport', 'secondary', 'Trainee Driver:42000;Metro Driver:60000;Driver Manager:72000', { from: 1900 }),
  t('removals', 'Removals Driver', 'transport', 'none', 'Removals Porter:28000;Removals Driver:38000;Crew Leader:46000', { fitness: 40, license: 'driver' }),
  t('forklift', 'Forklift Operator', 'transport', 'none', 'Forklift Operator:36000;Warehouse Team Leader:44000', { risk: 0.02 }),
  t('docker', 'Dock Worker', 'transport', 'none', 'Dock Labourer:40000;Stevedore:56000;Port Foreman:72000', { fitness: 45, risk: 0.03 }),
  t('baggage', 'Baggage Handler', 'transport', 'none', 'Baggage Handler:32000;Ramp Supervisor:42000', { fitness: 35, from: 1950 }),
  t('drone', 'Drone Pilot', 'transport', 'secondary', 'Drone Operator:48000;Senior Drone Pilot:66000;Survey Operations Lead:85000', { from: 2014 }),
  t('chauffeur', 'Chauffeur', 'transport', 'none', 'Chauffeur:38000;Private Chauffeur:52000', { license: 'driver', minAge: 21, looks: 35 }),
  t('signaller', 'Railway Signaller', 'transport', 'secondary', 'Trainee Signaller:40000;Signaller:56000;Signalling Manager:74000', { stress: 6 }),
  t('aircraftmech', 'Aircraft Mechanic', 'transport', 'vocational:automotive|secondary', 'Apprentice Engineer:40000;Licensed Aircraft Engineer:72000;Chief Engineer:98000', { smarts: 50, from: 1920 }),
  // creative industries
  t('illustrator', 'Illustrator', 'creative', 'bachelor:finearts,design|none', 'Freelance Illustrator:32000;Illustrator:50000;Lead Illustrator:70000', {}),
  t('soundeng', 'Sound Engineer', 'creative', 'bachelor:music,ee|none', 'Studio Assistant:30000;Sound Engineer:52000;Head of Sound:80000', {}),
  t('videographer', 'Videographer', 'creative', 'bachelor:film|none', 'Camera Assistant:32000;Videographer:50000;Director of Photography:85000', { from: 1975 }),
  t('radio', 'Radio Presenter', 'creative', 'bachelor:journalism,communications|none', 'Producer:34000;Presenter:52000;Breakfast Show Host:110000', { from: 1925 }),
  t('editor', 'Book Editor', 'creative', 'bachelor:english,journalism,history', 'Editorial Assistant:36000;Editor:58000;Publishing Director:110000', { smarts: 58 }),
  t('podcast', 'Podcast Producer', 'creative', 'bachelor:journalism,communications,music|none', 'Podcast Producer:46000;Senior Producer:64000;Head of Audio:90000', { from: 2005 }),
  t('motiondesign', 'Motion Designer', 'creative', 'bachelor:design,film,finearts', 'Motion Designer:56000;Senior Motion Designer:76000;Creative Director:120000', { from: 1995 }),
  t('vfx', 'VFX Artist', 'creative', 'bachelor:film,design,cs', 'Junior VFX Artist:48000;VFX Artist:72000;VFX Supervisor:125000', { from: 1990, hours: 50 }),
  t('florist', 'Florist', 'creative', 'none', 'Florist:28000;Senior Florist:34000;Head Florist:42000', {}),
  t('ceramicist', 'Ceramicist', 'creative', 'bachelor:finearts|none', 'Studio Potter:26000;Ceramicist:38000', {}),
  t('stagetech', 'Stage Technician', 'creative', 'none', 'Stagehand:30000;Stage Technician:42000;Technical Manager:62000', { risk: 0.01 }),
  t('costume', 'Costume Designer', 'creative', 'bachelor:design,theatre,finearts', 'Costume Assistant:34000;Costume Designer:58000;Head of Costume:85000', {}),
  t('makeup', 'Make-up Artist', 'creative', 'vocational:cosmetology|none', 'Make-up Artist:34000;Senior Make-up Artist:52000;Head of Make-up:80000', { looks: 30 }),
  t('artdirector', 'Art Director', 'creative', 'bachelor:design,finearts,film', 'Junior Designer:42000;Art Director:98000;Executive Creative Director:170000', { promoYears: 4 }),
  t('narrative', 'Narrative Designer', 'creative', 'bachelor:english,film,theatre', 'Junior Writer:50000;Narrative Designer:78000;Lead Writer:110000', { from: 1990 }),
  t('conservator', 'Art Conservator', 'creative', 'bachelor:chemistry,finearts,history', 'Conservation Assistant:38000;Conservator:56000;Head of Conservation:80000', { smarts: 55 }),
  t('archivist', 'Archivist', 'creative', 'bachelor:history,english', 'Archive Assistant:34000;Archivist:52000;Head of Archives:74000', {}),
  // retail & hospitality
  t('butcher', 'Butcher', 'hospitality', 'none', 'Trainee Butcher:26000;Butcher:36000;Master Butcher:46000', { risk: 0.02 }),
  t('fishmonger', 'Fishmonger', 'hospitality', 'none', 'Fishmonger:27000;Head Fishmonger:34000', {}),
  t('housekeeper', 'Housekeeper', 'hospitality', 'none', 'Room Attendant:26000;Housekeeping Supervisor:33000;Executive Housekeeper:48000', { fitness: 30 }),
  t('concierge', 'Concierge', 'hospitality', 'secondary', 'Concierge:38000;Head Concierge:54000', { looks: 40 }),
  t('cruise', 'Cruise Ship Crew', 'hospitality', 'none', 'Cabin Steward:28000;Guest Services Officer:38000;Hotel Director:95000', { hours: 60, minAge: 21 }),
  t('barber', 'Barber', 'hospitality', 'vocational:cosmetology|none', 'Barber:30000;Senior Barber:40000;Shop Owner:56000', {}),
  t('nailtech', 'Nail Technician', 'hospitality', 'vocational:cosmetology|none', 'Nail Technician:26000;Senior Nail Technician:34000', { from: 1975 }),
  t('personalshopper', 'Personal Shopper', 'hospitality', 'none', 'Personal Shopper:36000;Head of Personal Shopping:58000', { looks: 45 }),
  t('merchandiser', 'Visual Merchandiser', 'hospitality', 'none|bachelor:design', 'Visual Merchandiser:34000;Visual Merchandising Manager:54000', {}),
  t('pastry', 'Pastry Chef', 'hospitality', 'vocational:culinary|none', 'Commis Pastry Chef:30000;Pastry Chef:44000;Executive Pastry Chef:70000', { hours: 50 }),
  t('catering', 'Catering Manager', 'hospitality', 'secondary|vocational:culinary', 'Catering Assistant:28000;Catering Supervisor:36000;Catering Manager:52000', {}),
  t('travelagent', 'Travel Agent', 'hospitality', 'secondary', 'Travel Consultant:32000;Senior Travel Consultant:40000;Branch Manager:54000', {}),
  t('spa', 'Spa Therapist', 'hospitality', 'vocational:cosmetology|none', 'Spa Therapist:30000;Senior Therapist:38000;Spa Manager:54000', {}),
  // agriculture & environment
  t('forester', 'Forester', 'outdoors', 'bachelor:envsci,agriculture,biology', 'Forest Worker:34000;Forester:56000;Head Forester:76000', { fitness: 35, risk: 0.02 }),
  t('arborist', 'Arborist', 'outdoors', 'none', 'Groundworker:28000;Tree Surgeon:44000;Arboricultural Manager:60000', { fitness: 45, risk: 0.04 }),
  t('beekeeper', 'Beekeeper', 'outdoors', 'none', 'Apiary Assistant:26000;Beekeeper:36000;Honey Farm Owner:52000', {}),
  t('gamekeeper', 'Gamekeeper', 'outdoors', 'none', 'Under-keeper:26000;Gamekeeper:34000;Head Keeper:44000', { fitness: 35 }),
  t('groom', 'Stable Groom', 'outdoors', 'none', 'Stable Hand:24000;Groom:30000;Yard Manager:40000', { fitness: 35, risk: 0.02 }),
  t('fishfarmer', 'Fish Farmer', 'outdoors', 'none|bachelor:biology', 'Fish Farm Technician:32000;Site Manager:52000', { risk: 0.01 }),
  t('conservation', 'Conservation Officer', 'outdoors', 'bachelor:envsci,biology', 'Conservation Volunteer Leader:30000;Conservation Officer:46000;Reserve Manager:62000', {}),
  t('greenkeeper', 'Greenkeeper', 'outdoors', 'none', 'Assistant Greenkeeper:28000;Greenkeeper:36000;Head Greenkeeper:50000', {}),
  t('windtech', 'Wind Turbine Technician', 'outdoors', 'vocational:electrician|secondary', 'Wind Technician:56000;Senior Wind Technician:70000;Site Manager:88000', { fitness: 45, risk: 0.02, from: 2000 }),
  t('skiinstructor', 'Ski Instructor', 'outdoors', 'none', 'Ski Instructor:26000;Senior Instructor:34000;Ski School Director:52000', { fitness: 55, risk: 0.02 }),
  t('diveinstructor', 'Dive Instructor', 'outdoors', 'none', 'Divemaster:26000;Dive Instructor:34000;Dive Centre Manager:48000', { fitness: 50, risk: 0.02, from: 1960 }),
  t('mountainguide', 'Mountain Guide', 'outdoors', 'none', 'Trainee Guide:30000;Mountain Guide:48000;Expedition Leader:70000', { fitness: 65, risk: 0.04 }),
  // education
  t('drivinginstructor', 'Driving Instructor', 'education', 'secondary', 'Driving Instructor:36000;Senior Instructor:44000;Driving School Owner:60000', { license: 'driver', minAge: 21, stress: 5 }),
  t('musicteacher', 'Music Teacher', 'education', 'bachelor:music', 'Music Teacher:44000;Head of Music:60000', { stress: 5 }),
  t('eflteacher', 'Language Teacher', 'education', 'bachelor', 'EFL Teacher:30000;Senior Teacher:40000;Director of Studies:56000', {}),
  t('peteacher', 'PE Teacher', 'education', 'bachelor:kinesiology,education', 'PE Teacher:46000;Head of PE:62000', { fitness: 50 }),
  t('edpsych', 'Educational Psychologist', 'education', 'bachelor:psychology', 'Trainee Ed Psych:48000;Educational Psychologist:78000;Principal Ed Psych:96000', { smarts: 60 }),
  t('careersadviser', 'Careers Adviser', 'education', 'bachelor', 'Careers Adviser:40000;Senior Adviser:50000', {}),
  t('museumed', 'Museum Educator', 'education', 'bachelor:history,education,finearts', 'Learning Officer:36000;Head of Learning:56000', {}),
  // care & community
  t('youthworker', 'Youth Worker', 'care', 'secondary|bachelor:socialwork,sociology', 'Youth Worker:32000;Senior Youth Worker:40000;Youth Services Manager:54000', { stress: 6 }),
  t('addiction', 'Addiction Counsellor', 'care', 'bachelor:psychology,socialwork', 'Recovery Worker:36000;Addiction Counsellor:48000;Service Manager:62000', { stress: 7 }),
  t('signinterp', 'Sign Language Interpreter', 'care', 'bachelor:linguistics', 'Trainee Interpreter:38000;BSL Interpreter:56000', { smarts: 55 }),
  t('funeral', 'Funeral Director', 'care', 'secondary', 'Funeral Arranger:32000;Funeral Director:48000;Funeral Home Owner:72000', { stress: 5 }),
  t('nanny', 'Nanny', 'care', 'none', 'Nanny:32000;Maternity Nurse:48000', { minAge: 18 }),
  t('activities', 'Activities Coordinator', 'care', 'none', 'Activities Coordinator:28000;Activities Manager:36000', {}),
  t('housingofficer', 'Housing Officer', 'care', 'secondary|bachelor', 'Housing Officer:38000;Senior Housing Officer:48000;Housing Manager:64000', { stress: 6 }),
  t('supportworker', 'Support Worker', 'care', 'none', 'Support Worker:28000;Senior Support Worker:33000;Team Manager:44000', { stress: 6 }),
  // military
  t('reservist', 'Army Reservist', 'military', 'none', 'Reservist:6000;Reserve Corporal:8000;Reserve Sergeant:10000', { ...PT, hours: 10, minAge: 18, fitness: 45, risk: 0.01 }),
];

export const TRACK_BY_ID: Record<string, Track> = Object.fromEntries(TRACKS.map((x) => [x.id, x]));

export function track(id: string): Track {
  const tr = TRACK_BY_ID[id];
  if (!tr) throw new Error('Unknown career track ' + id);
  return tr;
}

/** Whether anyone is hired for this job in a given year. */
export function trackExists(tr: Track, year: number): boolean {
  return (tr.from === undefined || year >= tr.from) && (tr.until === undefined || year <= tr.until);
}
