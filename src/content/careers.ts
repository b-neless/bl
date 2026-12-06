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
  t('software', 'Software Developer', 'tech', 'bachelor:cs,math,ee,physics|vocational:coding', 'Junior Developer:72000;Software Developer:105000;Senior Developer:145000;Staff Engineer:190000;Engineering Director:250000', { smarts: 58, hours: 42, stress: 5 }),
  t('gamedev', 'Game Developer', 'tech', 'bachelor:cs,math,design|vocational:coding', 'Junior Gameplay Programmer:60000;Game Programmer:85000;Lead Programmer:120000;Technical Director:165000', { smarts: 58, hours: 48, stress: 7 }),
  t('cyber', 'Cybersecurity Specialist', 'tech', 'bachelor:cs,ee,math', 'Security Analyst:80000;Security Engineer:115000;Security Lead:150000;Chief Information Security Officer:230000', { smarts: 62, stress: 6 }),
  t('datasci', 'Data Scientist', 'tech', 'bachelor:math,cs,physics,economics', 'Junior Data Analyst:68000;Data Scientist:110000;Senior Data Scientist:145000;Head of Data:200000', { smarts: 65 }),
  t('aieng', 'AI Engineer', 'tech', 'master:cs,math,physics|phd:cs,math,physics', 'Machine Learning Engineer:140000;Senior ML Engineer:190000;Principal AI Scientist:260000;Chief AI Officer:350000', { smarts: 75, hours: 45, stress: 6 }),
  t('itsupport', 'IT Support', 'tech', 'secondary', 'Helpdesk Technician:38000;IT Support Specialist:50000;Systems Administrator:72000;IT Manager:98000', { smarts: 45 }),
  t('webdev', 'Web Developer', 'tech', 'secondary', 'Junior Web Developer:48000;Web Developer:72000;Senior Web Developer:98000;Lead Web Developer:120000', { smarts: 55 }),
  t('hardware', 'Hardware Engineer', 'tech', 'bachelor:ee,physics', 'Hardware Engineer:95000;Senior Hardware Engineer:130000;Principal Engineer:170000', { smarts: 65 }),
  t('robotics', 'Robotics Engineer', 'tech', 'bachelor:mecheng,ee,cs', 'Robotics Engineer:92000;Senior Robotics Engineer:125000;Head of Robotics:170000', { smarts: 68 }),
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
  t('astronaut', 'Astronaut', 'science', 'phd:physics,mecheng,ee,biology|master:physics,mecheng,ee|medical', 'Astronaut Candidate:95000;Astronaut:130000;Mission Specialist:155000;Mission Commander:185000', { smarts: 80, fitness: 65, stress: 8, risk: 0.02, minAge: 26, promoYears: 4 }),
  t('model', 'Fashion Model', 'creative', 'none', 'New Face:25000;Catalogue Model:48000;Runway Model:110000;Supermodel:600000', { looks: 78, minAge: 16, stress: 6, promoYears: 2 }),
  t('director', 'Film Director', 'creative', 'bachelor:film,theatre,english', 'Assistant Director:52000;Director:120000;Acclaimed Director:300000;Auteur:900000', { smarts: 60, hours: 55, stress: 8, promoYears: 4 }),
  t('newsanchor', 'News Presenter', 'creative', 'bachelor:journalism,communications,polisci', 'Field Reporter:45000;News Presenter:95000;Chief Anchor:250000', { looks: 55, stress: 7 }),
  t('chefceleb', 'Celebrity Chef', 'hospitality', 'vocational:culinary', 'Chef de Partie:36000;TV Chef:90000;Restaurant Empire Founder:450000', { looks: 40, hours: 55, stress: 7, promoYears: 4 }),
  t('detective', 'Private Investigator', 'safety', 'secondary', 'Junior Investigator:42000;Private Investigator:62000;Agency Director:105000', { smarts: 60 }),
  t('spy', 'Intelligence Officer', 'safety', 'bachelor:linguistics,polisci,cs,history', 'Case Officer:72000;Senior Officer:98000;Head of Station:140000;Director of Operations:210000', { smarts: 70, fitness: 45, stress: 9, risk: 0.02, promoYears: 4 }),
  t('coach', 'Sports Coach', 'care', 'bachelor:kinesiology|secondary', 'Assistant Coach:34000;Head Coach:68000;Performance Director:120000', { fitness: 50 }),
  t('esports', 'Esports Professional', 'starter', 'none', 'Amateur Player:12000;Pro Player:65000;Team Captain:150000', { minAge: 16, stress: 6, partTime: false, hours: 50 }),
  t('streamer', 'Live Streamer', 'creative', 'none', 'Part-time Streamer:8000;Partnered Streamer:55000;Top Streamer:250000', { minAge: 16, stress: 5 }),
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
  t('ux', 'UX Designer', 'tech', 'bachelor:design,psychology,cs|vocational:coding', 'Junior UX Designer:62000;UX Designer:92000;Lead Designer:125000;Head of Design:165000', {}),
  t('devops', 'Cloud Engineer', 'tech', 'bachelor:cs,ee|vocational:coding', 'Cloud Support Engineer:70000;Cloud Engineer:110000;Principal Cloud Architect:165000', { smarts: 60 }),
  t('qa', 'QA Tester', 'tech', 'secondary', 'Game Tester:30000;QA Engineer:62000;QA Lead:88000', {}),
  t('quant', 'Quantitative Trader', 'business', 'master:math,physics,cs,economics|phd:math,physics', 'Junior Quant:150000;Quant Trader:280000;Head of Trading:600000', { smarts: 82, hours: 60, stress: 9 }),
  t('auditor', 'Auditor', 'business', 'bachelor:accounting,finance', 'Audit Associate:58000;Auditor:76000;Audit Manager:105000;Audit Partner:210000', { smarts: 55, hours: 48 }),
  t('procurement', 'Procurement', 'business', 'bachelor:business,economics', 'Buyer:48000;Senior Buyer:65000;Procurement Director:115000', {}),
  t('translator', 'Translator', 'creative', 'bachelor:linguistics', 'Translator:45000;Senior Translator:60000;Conference Interpreter:90000', { smarts: 60 }),
  t('tourguide', 'Tour Guide', 'hospitality', 'none', 'Tour Guide:26000;Senior Guide:34000;Tour Company Manager:55000', { minAge: 18 }),
  t('dogtrainer', 'Animal Trainer', 'outdoors', 'none', 'Dog Trainer:28000;Animal Trainer:38000;Head of Animal Behaviour:56000', {}),
  t('winemaker', 'Winemaker', 'outdoors', 'bachelor:agriculture,chemistry|none', 'Cellar Hand:28000;Assistant Winemaker:42000;Head Winemaker:85000', {}),
];

export const TRACK_BY_ID: Record<string, Track> = Object.fromEntries(TRACKS.map((x) => [x.id, x]));

export function track(id: string): Track {
  const tr = TRACK_BY_ID[id];
  if (!tr) throw new Error('Unknown career track ' + id);
  return tr;
}
