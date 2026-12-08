/**
 * Utility for storing and managing student custom homework disguise configuration.
 * Allows students to enter real school assignment details, paste worksheet text,
 * or configure an embedded URL / Google Classroom link to display when hitting Escape.
 */

export interface HomeworkConfig {
  mode: 'custom_text' | 'url_embed' | 'classroom_doc';
  courseName: string;
  teacherName: string;
  assignmentTitle: string;
  dueDate: string;
  customQuestions: string;
  studentAnswer: string;
  externalUrl: string;
  platformPreset: 'classroom' | 'canvas' | 'desmos' | 'custom';
}

const STORAGE_KEY = 'scholarhub_custom_homework_v2';

export const DEFAULT_HOMEWORK_CONFIG: HomeworkConfig = {
  mode: 'classroom_doc',
  courseName: 'AP European History & Macroeconomics (Period 3)',
  teacherName: 'Dr. Harrison',
  assignmentTitle: 'Unit 4 Graded FRQ: Industrial Mechanization & Capital Formation',
  dueDate: 'Today at 11:59 PM',
  customQuestions: `1. Evaluate the extent to which mineral abundance (coal and iron ore) transformed macroeconomic trade flows in 18th century Western Europe.\n\n2. Primary Source Analysis: Compare the Adam Smith "Wealth of Nations" excerpt with parliamentary labor testimonies from the 1833 Factory Act.\n\n3. Calculate the percentage increase in textile output between 1780 and 1830 using the provided data table.`,
  studentAnswer: `The transition from agrarian feudal structures to mechanized industrial production in late eighteenth-century Britain was precipitated by a confluence of geographic, institutional, and technological determinants.\n\nFirst, Britain possessed extensive and accessible deposits of subterranean coal and iron ore, particularly in the Midlands and Northern counties. This proximity drastically reduced fuel transport friction relative to continental contemporaries such as France.\n\nSecond, the institutional framework established after the Glorious Revolution protected private property rights and enforced patent incentives, encouraging entrepreneurial risk-taking and capital formation.`,
  externalUrl: 'https://www.desmos.com/calculator',
  platformPreset: 'classroom',
};

export const HOMEWORK_PRESETS: Record<string, Partial<HomeworkConfig>> = {
  biology: {
    courseName: 'AP Biology (Period 4)',
    teacherName: 'Mrs. Gable',
    assignmentTitle: 'Lab Investigation 5: Cellular Respiration & ATP Yields',
    dueDate: 'Tomorrow at 8:00 AM',
    customQuestions: `1. Explain the biochemical role of NAD+ as an electron carrier in glycolysis and the citric acid cycle.\n\n2. Predict the effect on oxygen consumption if an uncoupling agent (DNP) is introduced into the mitochondrial matrix.\n\n3. Data Analysis: Plot the oxygen consumption rate of germinating versus non-germinating peas over 20 minutes.`,
    studentAnswer: `In glycolysis, NAD+ functions as an essential oxidizing agent by accepting two electrons and one proton to form NADH, which subsequently transfers high-energy electrons to Complex I of the electron transport chain.\n\nIf 2,4-dinitrophenol (DNP) is introduced, it dissipates the proton gradient across the inner mitochondrial membrane without inhibiting the electron transport chain. Consequently, oxygen consumption continues or increases while ATP synthesis decreases.`,
    externalUrl: 'https://en.wikipedia.org/wiki/Cellular_respiration',
    platformPreset: 'classroom',
  },
  algebra: {
    courseName: 'Algebra II & Trigonometry Honors',
    teacherName: 'Mr. Vance',
    assignmentTitle: 'Problem Set 7.3: Quadratic Systems & Conic Sections',
    dueDate: 'Friday by 3:15 PM',
    customQuestions: `1. Solve the system of non-linear equations:\n   x² + y² = 25\n   y = 2x - 5\n\n2. Find the coordinates of the vertex and focus for the parabola: y = -2(x - 3)² + 8.\n\n3. Graph the ellipse 9x² + 16y² = 144 and determine the length of the major and minor axes.`,
    studentAnswer: `For Problem 1:\nSubstitute y = 2x - 5 into x² + y² = 25:\nx² + (2x - 5)² = 25\nx² + (4x² - 20x + 25) = 25\n5x² - 20x = 0\n5x(x - 4) = 0\nTherefore, x = 0 or x = 4.\nWhen x = 0, y = -5 => Solution (0, -5)\nWhen x = 4, y = 3  => Solution (4, 3)`,
    externalUrl: 'https://www.desmos.com/calculator',
    platformPreset: 'desmos',
  },
  chemistry: {
    courseName: 'AP Chemistry (Period 2)',
    teacherName: 'Dr. Zimmerman',
    assignmentTitle: 'Thermodynamics Problem Set: Enthalpy & Hess Law',
    dueDate: 'Tonight at 11:59 PM',
    customQuestions: `1. Calculate the standard enthalpy change ΔH°rxn for the combustion of propane C3H8(g) + 5O2(g) -> 3CO2(g) + 4H2O(l).\n\n2. Given the bond dissociation energies, determine the energy released per gram of fuel.\n\n3. Explain why the entropy of the surroundings increases during an exothermic reaction at constant temperature.`,
    studentAnswer: `Using Hess's Law:\nΔH°rxn = Σ ΔH°f(products) - Σ ΔH°f(reactants)\nΔH°rxn = [3(-393.5 kJ/mol) + 4(-285.8 kJ/mol)] - [-103.8 kJ/mol]\nΔH°rxn = [-1180.5 - 1143.2] - [-103.8] = -2323.7 + 103.8 = -2219.9 kJ/mol.\nTherefore, the molar combustion of propane releases 2220 kJ.`,
    externalUrl: 'https://en.wikipedia.org/wiki/Hess%27s_law',
    platformPreset: 'canvas',
  },
  literature: {
    courseName: 'English 11: American Literature',
    teacherName: 'Ms. Thornton',
    assignmentTitle: 'The Great Gatsby: Symbolism & The American Dream Thesis Draft',
    dueDate: 'Monday 9:00 AM',
    customQuestions: `1. Analyze how F. Scott Fitzgerald utilizes the green light at the end of Daisy's dock as an evolving motif.\n\n2. Contrast the Valley of Ashes with the opulent mansions of West Egg in terms of moral decay.\n\n3. Formulate your 3-point thesis statement for the upcoming analytical research essay.`,
    studentAnswer: `In The Great Gatsby, F. Scott Fitzgerald employs the incandescent green light across the Long Island Sound not merely as a beacon for Gatsby's romantic fixation on Daisy Buchanan, but as a broader indictment of the elusive American Dream.\n\nWhile Gatsby projects his aspirations toward this distant luminescence, the narrative demonstrates that the idealized past is fundamentally irrecoverable. The contrast between West Egg's superficial luxury and the bleak industrial desolation of the Valley of Ashes underscores the human cost of unbridled material ambition.`,
    externalUrl: 'https://classroom.google.com',
    platformPreset: 'classroom',
  },
};

export function getHomeworkConfig(): HomeworkConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HOMEWORK_CONFIG;
    return { ...DEFAULT_HOMEWORK_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HOMEWORK_CONFIG;
  }
}

export function saveHomeworkConfig(config: Partial<HomeworkConfig>): HomeworkConfig {
  const current = getHomeworkConfig();
  const updated: HomeworkConfig = { ...current, ...config };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function resetHomeworkConfig(): HomeworkConfig {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  return DEFAULT_HOMEWORK_CONFIG;
}
