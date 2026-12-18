import mockCase from '@mocks/case.json';
import mockHealth from '@mocks/health.json';
import mockHistory from '@mocks/history.json';
import mockQuery from '@mocks/query_research.json';
import mockSection from '@mocks/section.json';
import mockStats from '@mocks/stats.json';
import mockTranscribe from '@mocks/transcribe.json';
import mockUpload from '@mocks/upload.json';
import type {
  CaseDetail,
  HealthResponse,
  HistoryItem,
  QueryResponse,
  SectionDetail,
  SimilarCase,
  StatsResponse,
  TranscribeResponse,
  UploadResponse,
} from '@/types/api';

export const BASE_MOCK_QUERY = mockQuery as QueryResponse;
export const BASE_MOCK_UPLOAD = mockUpload as UploadResponse;
export const BASE_MOCK_TRANSCRIBE = mockTranscribe as TranscribeResponse;
// The contract mocks use null where the frontend types use optional fields.
export const BASE_MOCK_STATS: StatsResponse = {
  ...mockStats,
  group_by: 'year',
  filters: { ...mockStats.filters, outcome: mockStats.filters.outcome ?? undefined },
};

// Role labels for the four paragraphs of contracts/mocks/case.json.
const CONTRACT_CASE_ROLES = ['Background', 'Facts', 'Evidence', 'Conclusion'];

const CONTRACT_MOCK_CASE: CaseDetail = {
  ...mockCase,
  source_url: mockCase.source_url ?? '',
  paragraphs: mockCase.paragraphs.map((p, idx) => ({ ...p, role: CONTRACT_CASE_ROLES[idx] ?? null })),
};
export const BASE_MOCK_HEALTH = mockHealth as HealthResponse;

const BASE_SECTIONS: SectionDetail[] = [
  mockSection as SectionDetail,
  {
    section_id: 'BNS-103(1)',
    law: 'BNS',
    number: '103(1)',
    title: 'Punishment for murder',
    text: 'Whoever commits murder shall be punished with death or imprisonment for life, and shall also be liable to fine.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-302',
        title: 'Punishment for murder',
        note: 'Corresponding repealed IPC provision',
      },
    ],
  },
  {
    section_id: 'IPC-304',
    law: 'IPC',
    number: '304',
    title: 'Punishment for culpable homicide not amounting to murder',
    text: 'Whoever commits culpable homicide not amounting to murder shall be punished with imprisonment for life, or imprisonment of either description for a term which may extend to ten years, and shall also be liable to fine, if the act by which the death is caused is done with the intention of causing death, or of causing such bodily injury as is likely to cause death.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNS-105',
        title: 'Punishment for culpable homicide not amounting to murder',
        note: 'Same offence; renumbered under Bharatiya Nyaya Sanhita, 2023',
      },
    ],
  },
  {
    section_id: 'BNS-105',
    law: 'BNS',
    number: '105',
    title: 'Punishment for culpable homicide not amounting to murder',
    text: 'Whoever commits culpable homicide not amounting to murder shall be punished with imprisonment for life, or imprisonment of either description for a term which shall not be less than five years but which may extend to ten years, and shall also be liable to fine.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-304',
        title: 'Punishment for culpable homicide not amounting to murder',
        note: 'Minimum 5-year sentence added in BNS Part I',
      },
    ],
  },
  {
    section_id: 'IPC-34',
    law: 'IPC',
    number: '34',
    title: 'Acts done by several persons in furtherance of common intention',
    text: 'When a criminal act is done by several persons in furtherance of the common intention of all, each of such persons is liable for that act in the same manner as if it were done by him alone.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNS-3(5)',
        title: 'General explanations — Common intention',
        note: 'Consolidated into Section 3(5) of BNS',
      },
    ],
  },
  {
    section_id: 'BNS-3(5)',
    law: 'BNS',
    number: '3(5)',
    title: 'Acts done by several persons in furtherance of common intention',
    text: 'When a criminal act is done by several persons in furtherance of the common intention of all, each of such persons is liable for that act in the same manner as if it were done by him alone.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-34',
        title: 'Acts done by several persons in furtherance of common intention',
        note: 'Identical wording moved to General Explanations',
      },
    ],
  },
  {
    section_id: 'IPC-420',
    law: 'IPC',
    number: '420',
    title: 'Cheating and dishonestly inducing delivery of property',
    text: 'Whoever cheats and thereby dishonestly induces the person deceived to deliver any property to any person, or to make, alter or destroy the whole or any part of a valuable security, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNS-318(4)',
        title: 'Cheating and dishonestly inducing delivery of property',
        note: 'Renumbered from IPC 420 to BNS 318(4)',
      },
    ],
  },
  {
    section_id: 'BNS-318(4)',
    law: 'BNS',
    number: '318(4)',
    title: 'Cheating and dishonestly inducing delivery of property',
    text: 'Whoever cheats and thereby dishonestly induces the person deceived to deliver any property to any person, or to make, alter or destroy the whole or any part of a valuable security, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-420',
        title: 'Cheating and dishonestly inducing delivery of property',
        note: 'Corresponding repealed IPC provision',
      },
    ],
  },
  {
    section_id: 'IPC-324',
    law: 'IPC',
    number: '324',
    title: 'Voluntarily causing hurt by dangerous weapons or means',
    text: 'Whoever, except in the case provided for by section 334, voluntarily causes hurt by means of any instrument for shooting, stabbing or cutting, or any instrument which, used as a weapon of offence, is likely to cause death, shall be punished with imprisonment up to three years, or with fine, or with both.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNS-118(1)',
        title: 'Voluntarily causing hurt or grievous hurt by dangerous weapons or means',
        note: 'Merged with dangerous weapons hurt provisions',
      },
    ],
  },
  {
    section_id: 'BNS-118(1)',
    law: 'BNS',
    number: '118(1)',
    title: 'Voluntarily causing hurt by dangerous weapons or means',
    text: 'Whoever, except in the case provided for by sub-section (1) of section 122, voluntarily causes hurt by means of any instrument for shooting, stabbing or cutting, shall be punished with imprisonment for a term which may extend to three years, or with fine which may extend to twenty thousand rupees, or with both.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-324',
        title: 'Voluntarily causing hurt by dangerous weapons or means',
        note: 'Fine cap specified up to Rs. 20,000',
      },
    ],
  },
  {
    section_id: 'CrPC-41',
    law: 'CrPC',
    number: '41',
    title: 'When police may arrest without warrant',
    text: 'Any police officer may without an order from a Magistrate and without a warrant, arrest any person who commits, in the presence of a police officer, a cognizable offence.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNSS-35',
        title: 'When police may arrest without warrant',
        note: 'Includes safeguards for senior citizens and infirm persons',
      },
    ],
  },
  {
    section_id: 'BNSS-35',
    law: 'BNSS',
    number: '35',
    title: 'When police may arrest without warrant',
    text: 'Any police officer may without an order from a Magistrate and without a warrant, arrest any person who commits, in the presence of a police officer, a cognizable offence, subject to written reasons and prior permission for offences punishable under 3 years in specified cases.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'CrPC-41',
        title: 'When police may arrest without warrant',
        note: 'Corresponding repealed CrPC section',
      },
    ],
  },
  {
    section_id: 'IEA-27',
    law: 'IEA',
    number: '27',
    title: 'How much of information received from accused may be proved',
    text: 'Provided that, when any fact is deposed to as discovered in consequence of information received from a person accused of any offence, in the custody of a police officer, so much of such information, whether it amounts to a confession or not, as relates distinctly to the fact thereby discovered, may be proved.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BSA-23',
        title: 'Information received from accused',
        note: 'Proviso retained under Section 23 of Bharatiya Sakshya Adhiniyam, 2023',
      },
    ],
  },
  {
    section_id: 'BSA-23',
    law: 'BSA',
    number: '23',
    title: 'Information received from accused',
    text: 'No confession made by any person while he is in the custody of a police officer, unless it be made in the immediate presence of a Magistrate, shall be proved against him: Provided that when any fact is deposed to as discovered in consequence of information received from a person accused of any offence, in the custody of a police officer, so much of such information as relates distinctly to the fact thereby discovered, may be proved.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IEA-27',
        title: 'How much of information received from accused may be proved',
        note: 'Consolidates IEA Sections 25, 26, and 27',
      },
    ],
  },
  {
    section_id: 'Constitution-21',
    law: 'Constitution',
    number: '21',
    title: 'Protection of life and personal liberty',
    text: 'No person shall be deprived of his life or personal liberty except according to procedure established by law.',
    status: 'in_force',
    equivalents: [],
  },
  {
    section_id: 'IPC-304B',
    law: 'IPC',
    number: '304B',
    title: 'Dowry death',
    text: 'Where the death of a woman is caused by any burns or bodily injury or occurs otherwise than under normal circumstances within seven years of her marriage and it is shown that soon before her death she was subjected to cruelty or harassment by her husband or any relative of her husband for, or in connection with, any demand for dowry, such death shall be called "dowry death", and such husband or relative shall be deemed to have caused her death. Whoever commits dowry death shall be punished with imprisonment for a term which shall not be less than seven years but which may extend to imprisonment for life.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNS-80',
        title: 'Dowry death',
        note: 'Same offence; renumbered as BNS 80',
      },
    ],
  },
  {
    section_id: 'BNS-80',
    law: 'BNS',
    number: '80',
    title: 'Dowry death',
    text: 'Where the death of a woman is caused by any burns or bodily injury or occurs otherwise than under normal circumstances within seven years of her marriage and it is shown that soon before her death she was subjected to cruelty or harassment by her husband or any relative of her husband for, or in connection with, any demand for dowry, such death shall be called "dowry death", and such husband or relative shall be deemed to have caused her death. Whoever commits dowry death shall be punished with imprisonment for a term which shall not be less than seven years but which may extend to imprisonment for life.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-304B',
        title: 'Dowry death',
        note: 'Corresponding repealed IPC provision',
      },
    ],
  },
  {
    section_id: 'IPC-498A',
    law: 'IPC',
    number: '498A',
    title: 'Husband or relative of husband of a woman subjecting her to cruelty',
    text: 'Whoever, being the husband or the relative of the husband of a woman, subjects such woman to cruelty shall be punished with imprisonment for a term which may extend to three years and shall also be liable to fine. Explanation.—For the purposes of this section, "cruelty" means (a) any wilful conduct which is of such a nature as is likely to drive the woman to commit suicide or to cause grave injury or danger to life, limb or health (whether mental or physical) of the woman; or (b) harassment of the woman where such harassment is with a view to coercing her or any person related to her to meet any unlawful demand for any property or valuable security or is on account of failure by her or any person related to her to meet such demand.',
    status: 'repealed',
    equivalents: [
      {
        section_id: 'BNS-85',
        title: 'Husband or relative of husband of a woman subjecting her to cruelty',
        note: 'Punishment part of IPC 498A',
      },
      {
        section_id: 'BNS-86',
        title: 'Cruelty defined',
        note: 'Explanation to IPC 498A, now a separate section',
      },
    ],
  },
  {
    section_id: 'BNS-85',
    law: 'BNS',
    number: '85',
    title: 'Husband or relative of husband of a woman subjecting her to cruelty',
    text: 'Whoever, being the husband or the relative of the husband of a woman, subjects such woman to cruelty shall be punished with imprisonment for a term which may extend to three years and shall also be liable to fine.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-498A',
        title: 'Husband or relative of husband of a woman subjecting her to cruelty',
        note: 'Corresponding repealed IPC provision',
      },
    ],
  },
  {
    section_id: 'BNS-86',
    law: 'BNS',
    number: '86',
    title: 'Cruelty defined',
    text: 'For the purposes of section 85, "cruelty" means— (a) any wilful conduct which is of such a nature as is likely to drive the woman to commit suicide or to cause grave injury or danger to life, limb or health (whether mental or physical) of the woman; or (b) harassment of the woman where such harassment is with a view to coercing her or any person related to her to meet any unlawful demand for any property or valuable security or is on account of failure by her or any person related to her to meet such demand.',
    status: 'in_force',
    equivalents: [
      {
        section_id: 'IPC-498A',
        title: 'Husband or relative of husband of a woman subjecting her to cruelty',
        note: 'Was the Explanation to IPC 498A',
      },
    ],
  },
];

interface SectionText {
  id: string;
  title: string;
  text: string;
}

/** A repealed section and its replacement, each listing the other as its equivalent. */
function mappedPair(old: SectionText, next: SectionText, note: string): SectionDetail[] {
  const entry = (sec: SectionText, other: SectionText, status: string, eqNote: string): SectionDetail => {
    const dash = sec.id.indexOf('-');
    return {
      section_id: sec.id,
      law: sec.id.slice(0, dash),
      number: sec.id.slice(dash + 1),
      title: sec.title,
      text: sec.text,
      status,
      equivalents: [{ section_id: other.id, title: other.title, note: eqNote }],
    };
  };
  return [
    entry(old, next, 'repealed', note),
    entry(next, old, 'in_force', 'Corresponding repealed provision'),
  ];
}

// Titles and text copied from data/sections/all_sections.jsonl (sub-sections: that
// sub-section of the parent record only).
export const MOCK_SECTIONS_CATALOG: SectionDetail[] = [
  ...BASE_SECTIONS,
  // Theft and house-breaking
  ...mappedPair(
    { id: "IPC-380", title: "Theft in dwelling house, etc", text: "Whoever commits theft in any building, tent or vessel, which building, tent or vessel is used as a human dwelling, or used for the custody of property, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine." },
    { id: "BNS-305", title: "Theft in a dwelling house, or means of transportation or place of worship, etc", text: "Whoever commits theft— (a) in any building, tent or vessel used as a human dwelling or used for the custody of property; or (b) of any means of transport used for the transport of goods or passengers; or (c) of any article or goods from any means of transport used for the transport of goods or passengers; or (d) of idol or icon in any place of worship; or (e) of any property of the Government or of a local authority, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine." },
    "Extended to transport, places of worship and Government property",
  ),
  ...mappedPair(
    { id: "IPC-457", title: "Lurking house-trespass or house-breaking by night in order to commit offence punishable with imprisonment", text: "Whoever commits lurking house-trespass by night, or house-breaking by night in order to the committing of any offence punishable with imprisonment, shall be punished with imprisonment of either description for a term which may extend to five years, and shall also be liable to fine; and, if the offence intended to be committed is theft, the term of the imprisonment may be extended to fourteen years." },
    { id: "BNS-331(4)", title: "Punishment for house-trespass or house-breaking", text: "Whoever commits lurking house-trespass or house-breaking after sunset and before sunrise, in order to the committing of any offence punishable with imprisonment, shall be punished with imprisonment of either description for a term which may extend to five years, and shall also be liable to fine; and, if the offence intended to be committed is theft, the term of the imprisonment may be extended to fourteen years." },
    "\"By night\" now reads \"after sunset and before sunrise\"",
  ),
  // Forgery
  ...mappedPair(
    { id: "IPC-467", title: "Forgery of valuable security, will, etc", text: "Whoever forges a document which purports to be a valuable security or a will, or an authority to adopt a son, or which purports to give authority to any person to make or transfer any valuable security, or to receive the principal, interest or dividends thereon, or to receive or deliver any money, movable property, or valuable security, or any document purporting to be an acquittance or receipt acknowledging the payment of money, or an acquittance or receipt for the delivery of any movable property or valuable security, shall be punished with imprisonment for life, or with imprisonment of either description for a term which may extend to ten years, and shall also be liable to fine." },
    { id: "BNS-338", title: "Forgery of valuable security, will, etc", text: "Whoever forges a document which purports to be a valuable security or a will, or an authority to adopt a son, or which purports to give authority to any person to make or transfer any valuable security, or to receive the principal, interest or dividends thereon, or to receive or deliver any money, movable property, or valuable security, or any document purporting to be an acquittance or receipt acknowledging the payment of money, or an acquittance or receipt for the delivery of any movable property or valuable security, shall be punished with imprisonment for life, or with imprisonment of either description for a term which may extend to ten years, and shall also be liable to fine." },
    "Same offence; renumbered as BNS 338",
  ),
  ...mappedPair(
    { id: "IPC-468", title: "Forgery for purpose of cheating", text: "Whoever commits forgery, intending that the document forged shall be used for the purpose of cheating, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine." },
    { id: "BNS-336(3)", title: "Forgery", text: "Whoever commits forgery, intending that the document or electronic record forged shall be used for the purpose of cheating, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine." },
    "Same offence; now BNS 336(3)",
  ),
  ...mappedPair(
    { id: "IPC-471", title: "Using as genuine a forged document", text: "Whoever fraudulently or dishonestly uses as genuine any document which he knows or has reason to believe to be a forged document, shall be punished in the same manner as if he had forged such document." },
    { id: "BNS-340(2)", title: "Forged document or electronic record and using it as genuine", text: "Whoever fraudulently or dishonestly uses as genuine any document or electronic record which he knows or has reason to believe to be a forged document or electronic record, shall be punished in the same manner as if he had forged such document or electronic record." },
    "Same offence; now BNS 340(2)",
  ),
  // Anticipatory bail
  ...mappedPair(
    { id: "CrPC-438", title: "Direction for grant of bail to person apprehending arrest", text: "(1) When any person has reason to believe that he may be arrested on an accusation of having committed a non-bailable offence, he may apply to the High Court or the Court of Session for a direction under this section ; and that Court may, if it thinks fit, direct that in the event of such arrest, he shall be released on bail. (2) When the High Court or the Court of Session makes a direction under sub-section (1), it may include such conditions in such directions in the light of the facts of the particular case, as it may think fit, including- (i) a condition that the person shall make himself available for interrogation by a police officer as and when required; (ii) a condition that the person shall not, directly or indirectly, make any inducement, threat or promise to any person acquainted with the facts of the case so as to dissuade him from disclosing such facts to the Court or to any police officer; (iii) a condition that the person shall not leave India without the previous permission of the Court ; (iv) such other condition as may be imposed under sub-section (3) of section 437, as if the bail were granted under that section. (3) If such person is thereafter arrested without warrant by an officer in charge of a police station on such accusation, and is prepared either at the time of arrest or at any time while in the custody of such officer to give bail, be shall be released on bail; and if a Magistrate taking cognizance of such offence decides that a warrant should issue in the first instance against that person, he shall issue a bailable warrant in conformity with the direction of the Court under sub-section (1)." },
    { id: "BNSS-482", title: "Direction for grant of bail to person apprehending arrest", text: "(1) When any person has reason to believe that he may be arrested on an accusation of having committed a non-bailable offence, he may apply to the High Court or the Court of Session for a direction under this section; and that Court may, if it thinks fit, direct that in the event of such arrest, he shall be released on bail. (2) When the High Court or the Court of Session makes a direction under sub-section (1), it may include such conditions in such directions in the light of the facts of the particular case, as it may think fit, including— (i) a condition that the person shall make himself available for interrogation by a police officer as and when required; (ii) a condition that the person shall not, directly or indirectly, make any inducement, threat or promise to any person acquainted with the facts of the case so as to dissuade him from disclosing such facts to the Court or to any police officer; (iii) a condition that the person shall not leave India without the previous permission of the Court; (iv) such other condition as may be imposed under sub-section (3) of section 480, as if the bail were granted under that section. (3) If such person is thereafter arrested without warrant by an officer in charge of a police station on such accusation, and is prepared either at the time of arrest or at any time while in the custody of such officer to give bail, he shall be released on bail; and if a Magistrate taking cognizance of such offence decides that a warrant should be issued in the first instance against that person, he shall issue a bailable warrant in conformity with the direction of the Court under sub-section (1). (4) Nothing in this section shall apply to any case involving the arrest of any person on accusation of having committed an offence under section 65 and sub-section (2) of section 70 of the Bharatiya Nyaya Sanhita, 2023." },
    "Anticipatory bail; now BNSS 482",
  ),
];

// ---------------------------------------------------------------------------
// Sample judgments. Every party name is fictional and ends in "(Sample)"; the
// facts are invented for demos and do not describe real cases.
// ---------------------------------------------------------------------------

const SAMPLE_BENCH = ['Sample Judge 1', 'Sample Judge 2'];

type SampleCaseInput = Pick<CaseDetail, 'case_id' | 'title' | 'date' | 'outcome' | 'sections'> & {
  paragraphs: Array<[role: string, text: string]>;
};

function sampleCase(input: SampleCaseInput): CaseDetail {
  return {
    case_id: input.case_id,
    title: input.title,
    date: input.date,
    year: Number(input.date.slice(0, 4)),
    bench: SAMPLE_BENCH,
    outcome: input.outcome,
    sections: input.sections,
    paragraphs: input.paragraphs.map(([role, text], idx) => ({ no: idx + 1, role, text })),
    source_url: '',
  };
}

const SAMPLE_CASES: CaseDetail[] = [
  // Murder fixture (case IDs used by contracts/mocks/query_research.json)
  { ...CONTRACT_MOCK_CASE, title: 'State v. Accused A (Sample)', bench: SAMPLE_BENCH },
  sampleCase({
    case_id: 'SC-2023-0871',
    title: 'Appellant B v. State (Sample)',
    date: '2023-08-02',
    outcome: 'Partly allowed',
    sections: ['IPC-302', 'IPC-304', 'BNS-103(1)', 'BNS-105'],
    paragraphs: [
      ['Facts', 'A sudden quarrel over the use of agricultural land led to a single blow on the head of the deceased with a stick lying nearby.'],
      ['Issue', 'Whether the act falls under Section 302 or under Section 304 Part I of the Indian Penal Code.'],
      ['Conclusion', 'There was no premeditation and only one blow was struck in the heat of the moment. The conviction is altered to Section 304 Part I and the appeal is partly allowed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2025-0214',
    title: 'Appellant C v. State (Sample)',
    date: '2025-01-21',
    outcome: 'Appeal dismissed',
    sections: ['IPC-302', 'IPC-324', 'BNS-103(1)', 'BNS-118(1)'],
    paragraphs: [
      ['Facts', 'Two eyewitnesses saw the accused strike the deceased with a sharp weapon near the disputed plot.'],
      ['Issue', 'Whether minor inconsistencies between the eyewitness accounts make their evidence unreliable.'],
      ['Conclusion', 'The inconsistencies do not touch the core of the prosecution case. The appeal is dismissed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2024-0099',
    title: 'State v. Respondent D (Sample)',
    date: '2024-01-30',
    outcome: 'Appeal allowed',
    sections: ['IPC-302', 'IEA-32', 'BNS-103(1)', 'BSA-26'],
    paragraphs: [
      ['Facts', 'The High Court acquitted the respondents, holding the dying declaration of the deceased unreliable.'],
      ['Issue', 'Whether a dying declaration recorded by a Magistrate can found a conviction without other corroboration.'],
      ['Conclusion', 'The declaration was voluntary, consistent and recorded by a Magistrate after a doctor certified fitness. The acquittal is set aside and the appeal is allowed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2023-1410',
    title: 'Appellant E v. State (Sample)',
    date: '2023-11-17',
    outcome: 'Disposed of',
    sections: ['IPC-307', 'IPC-34', 'BNS-109', 'BNS-3(5)'],
    paragraphs: [
      ['Facts', 'A land dispute between the parties had been pending before the civil court for several years when the incident occurred.'],
      ['Issue', 'Whether the sentence under Section 307 read with Section 34 calls for interference.'],
      ['Conclusion', 'The appellants have undergone the sentence during the pendency of the appeal. The appeal is disposed of.'],
    ],
  }),

  // Dowry-death fixture
  sampleCase({
    case_id: 'SC-2023-0847',
    title: 'Appellant F v. State (Sample)',
    date: '2023-05-09',
    outcome: 'Appeal dismissed',
    sections: ['IPC-304B', 'IPC-498A', 'BNS-80', 'BNS-85'],
    paragraphs: [
      ['Facts', 'The deceased suffered burn injuries in the matrimonial home within three years of marriage. Her parents deposed to repeated demands for a motorcycle and cash.'],
      ['Issue', 'Whether the harassment for dowry was shown to be "soon before" her death, so that the presumption of dowry death applies.'],
      ['Conclusion', 'The demands continued until a week before the death. The presumption applies and was not rebutted. The appeal is dismissed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2022-0563',
    title: 'Appellant G v. State (Sample)',
    date: '2022-09-14',
    outcome: 'Partly allowed',
    sections: ['IPC-304B', 'IPC-498A', 'BNS-80', 'BNS-85'],
    paragraphs: [
      ['Facts', 'The only evidence of a dowry demand related to a period about two years before the death of the deceased.'],
      ['Issue', 'Whether a demand made two years earlier satisfies the requirement that cruelty be shown "soon before" the death.'],
      ['Conclusion', 'There is no proximate link between the demand and the death. The conviction for dowry death is set aside, the conviction for cruelty is upheld, and the appeal is partly allowed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2024-2104',
    title: 'State v. Respondent H (Sample)',
    date: '2024-11-05',
    outcome: 'Appeal allowed',
    sections: ['IPC-498A', 'IPC-304B', 'BNS-85', 'BNS-80'],
    paragraphs: [
      ['Facts', "The High Court acquitted the husband's relatives, treating the allegations against them as general and omnibus."],
      ['Issue', 'Whether the trial court was right to find specific acts of harassment proved against each relative.'],
      ['Conclusion', 'The evidence names each relative and the specific demand made. The acquittal is set aside and the appeal is allowed.'],
    ],
  }),

  // Cheating fixture
  sampleCase({
    case_id: 'SC-2025-0319',
    title: 'Appellant K v. State (Sample)',
    date: '2025-03-04',
    outcome: 'Appeal dismissed',
    sections: ['IPC-420', 'IPC-468', 'IPC-471', 'BNS-318(4)', 'BNS-336(3)', 'BNS-340(2)'],
    paragraphs: [
      ['Facts', 'The accused accepted an advance for the sale of a plot after showing the buyer a title deed that was later found to be forged.'],
      ['Issue', 'Whether a dishonest intention existed when the advance was taken.'],
      ['Conclusion', 'Knowingly using a forged deed to obtain the advance shows dishonest intention from the start. The appeal is dismissed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2023-1920',
    title: 'Appellant L v. State (Sample)',
    date: '2023-07-18',
    outcome: 'Appeal allowed',
    sections: ['IPC-420', 'BNS-318(4)'],
    paragraphs: [
      ['Facts', 'The complaint alleged that the accused failed to execute a sale deed after receiving part payment.'],
      ['Issue', 'Whether a failure to complete a sale, without more, amounts to cheating.'],
      ['Conclusion', 'Nothing shows a dishonest intention when the agreement was made; the dispute is civil in nature. The criminal proceedings are quashed and the appeal is allowed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2024-0732',
    title: 'State v. Respondent M (Sample)',
    date: '2024-06-27',
    outcome: 'Disposed of',
    sections: ['IPC-420', 'IPC-34', 'BNS-318(4)', 'BNS-3(5)'],
    paragraphs: [
      ['Facts', 'Two brothers were accused of jointly taking advance money for a property they did not own.'],
      ['Issue', 'Whether the appeal survives after the parties settled the dispute.'],
      ['Conclusion', 'The complainant has been repaid in full and does not wish to proceed. The appeal is disposed of.'],
    ],
  }),

  // House-breaking theft fixture
  sampleCase({
    case_id: 'SC-2024-1187',
    title: 'Appellant N v. State (Sample)',
    date: '2024-08-21',
    outcome: 'Appeal dismissed',
    sections: ['IPC-380', 'IPC-457', 'BNS-305', 'BNS-331(4)'],
    paragraphs: [
      ['Facts', 'The accused broke the lock of a house at night while the family was away and removed jewellery and cash.'],
      ['Issue', 'Whether recovery of the jewellery at the instance of the accused, with no eyewitness, proves the offences.'],
      ['Conclusion', 'The recovery was promptly made, the articles were identified, and no explanation was offered. The appeal is dismissed.'],
    ],
  }),
  sampleCase({
    case_id: 'SC-2022-0941',
    title: 'Appellant P v. State (Sample)',
    date: '2022-02-10',
    outcome: 'Partly allowed',
    sections: ['IPC-380', 'IPC-457', 'BNS-305', 'BNS-331(4)'],
    paragraphs: [
      ['Facts', 'Articles stolen from a dwelling house were recovered from the appellant a week after the theft.'],
      ['Issue', 'Whether the prosecution proved that the house was entered at night.'],
      ['Conclusion', 'There is no evidence of the time of entry. The conviction for theft in a dwelling house is upheld, the conviction for house-breaking by night is set aside, and the appeal is partly allowed.'],
    ],
  }),
];

export const MOCK_CASES_CATALOG: Record<string, CaseDetail> = Object.fromEntries(
  SAMPLE_CASES.map((c) => [c.case_id, c]),
);

export const INITIAL_MOCK_HISTORY: HistoryItem[] = (mockHistory as { items: HistoryItem[] }).items;

// ---------------------------------------------------------------------------
// Research fixtures, chosen by keyword in the mock router (client.ts).
// Every case they mention is in MOCK_CASES_CATALOG; titles come from there.
// ---------------------------------------------------------------------------

export type MockFixtureKey = 'murder' | 'dowry' | 'cheating' | 'theft' | 'sample';

function caseRef(caseId: string, score: number, snippet: string): SimilarCase {
  const c = MOCK_CASES_CATALOG[caseId];
  return {
    case_id: c.case_id,
    title: c.title,
    year: c.year,
    outcome: c.outcome,
    score,
    snippet,
    sections: c.sections,
  };
}

const SECTION_TITLES = new Map(MOCK_SECTIONS_CATALOG.map((s) => [s.section_id, s.title]));

/**
 * Use the catalog's titles in an answer: sample titles for cases, and the section page's
 * title for sections (a possible section takes the title of its IPC section).
 */
function withCatalogTitles(q: QueryResponse): QueryResponse {
  return {
    ...q,
    citations: q.citations.map((c) => {
      if (c.type === 'case' && MOCK_CASES_CATALOG[c.id]) {
        return { ...c, title: MOCK_CASES_CATALOG[c.id].title };
      }
      const sectionTitle = c.type === 'section' ? SECTION_TITLES.get(c.id) : undefined;
      return sectionTitle ? { ...c, title: sectionTitle } : c;
    }),
    similar_cases: q.similar_cases.map((s) =>
      MOCK_CASES_CATALOG[s.case_id] ? { ...s, title: MOCK_CASES_CATALOG[s.case_id].title } : s,
    ),
    possible_sections: q.possible_sections.map((p) => {
      const title = SECTION_TITLES.get(p.ipc) ?? (p.bns ? SECTION_TITLES.get(p.bns) : undefined);
      return title ? { ...p, title } : p;
    }),
  };
}

const MURDER_FIXTURE: QueryResponse = withCatalogTitles(BASE_MOCK_QUERY);

const DOWRY_FIXTURE: QueryResponse = {
  query_id: 'q_fixture_dowry',
  route: 'research',
  answer:
    'The death of a woman by burns within seven years of marriage, after harassment for dowry, points to dowry death under BNS 80, formerly IPC 304B [S1]. The harassment itself may be cruelty by the husband or his relatives under BNS 85, formerly IPC 498A, with "cruelty" defined in BNS 86 [S2]. In a similar case the Supreme Court upheld a dowry-death conviction where the demands continued until shortly before the death [C1]. In another, it set aside the dowry-death conviction but kept the cruelty conviction, because the only proven demand was two years earlier [C2].',
  citations: [
    { ref: 'S1', type: 'section', id: 'BNS-80', title: 'Dowry death', verified: true },
    {
      ref: 'S2',
      type: 'section',
      id: 'BNS-85',
      title: 'Husband or relative of husband of a woman subjecting her to cruelty',
      verified: true,
    },
    { ref: 'C1', type: 'case', id: 'SC-2023-0847', title: MOCK_CASES_CATALOG['SC-2023-0847'].title, verified: true },
    { ref: 'C2', type: 'case', id: 'SC-2022-0563', title: MOCK_CASES_CATALOG['SC-2022-0563'].title, verified: true },
  ],
  similar_cases: [
    caseRef('SC-2023-0847', 0.84, 'The deceased suffered burn injuries in the matrimonial home within three years of marriage. Her parents deposed to repeated demands for a motorcycle and cash...'),
    caseRef('SC-2022-0563', 0.77, 'The only evidence of a dowry demand related to a period about two years before the death. Whether that satisfies "soon before her death"...'),
    caseRef('SC-2024-2104', 0.72, "The High Court acquitted the husband's relatives, treating the allegations as general and omnibus. The trial court had found specific acts of harassment..."),
  ],
  possible_sections: [
    { ipc: 'IPC-304B', bns: 'BNS-80', title: 'Dowry death', score: 0.89, above_threshold: true },
    {
      ipc: 'IPC-498A',
      bns: 'BNS-85',
      title: 'Husband or relative of husband of a woman subjecting her to cruelty',
      score: 0.81,
      above_threshold: true,
    },
    { ipc: 'IPC-306', bns: 'BNS-108', title: 'Abetment of suicide', score: 0.27, above_threshold: false },
  ],
  warnings: [],
  data_as_of: BASE_MOCK_QUERY.data_as_of,
  latency_ms: 3900,
};

const CHEATING_FIXTURE: QueryResponse = {
  query_id: 'q_fixture_cheating',
  route: 'research',
  answer:
    'Taking an advance on the strength of a forged title deed may be cheating and dishonestly inducing delivery of property under BNS 318(4), formerly IPC 420 [S1]. The key question is whether there was a dishonest intention when the promise was made; a later failure to complete the sale is, on its own, a civil dispute [C1]. Forging the deed for cheating and using it as genuine may also attract BNS 336(3) and BNS 340(2), formerly IPC 468 and 471 [S2]. Where a forged deed was knowingly used to obtain the advance, the court upheld the conviction [C2].',
  citations: [
    {
      ref: 'S1',
      type: 'section',
      id: 'BNS-318(4)',
      title: 'Cheating and dishonestly inducing delivery of property',
      verified: true,
    },
    { ref: 'S2', type: 'section', id: 'BNS-336(3)', title: 'Forgery', verified: true },
    { ref: 'C1', type: 'case', id: 'SC-2023-1920', title: MOCK_CASES_CATALOG['SC-2023-1920'].title, verified: true },
    { ref: 'C2', type: 'case', id: 'SC-2025-0319', title: MOCK_CASES_CATALOG['SC-2025-0319'].title, verified: true },
  ],
  similar_cases: [
    caseRef('SC-2025-0319', 0.82, 'The accused accepted an advance for the sale of a plot after showing a title deed that was later found to be forged...'),
    caseRef('SC-2023-1920', 0.76, 'The complaint alleged that the accused failed to execute a sale deed after receiving part payment. Nothing showed a dishonest intention at the time of the agreement...'),
    caseRef('SC-2024-0732', 0.69, 'Two brothers were accused of jointly taking advance money for a property they did not own. The parties later settled...'),
  ],
  possible_sections: [
    {
      ipc: 'IPC-420',
      bns: 'BNS-318(4)',
      title: 'Cheating and dishonestly inducing delivery of property',
      score: 0.93,
      above_threshold: true,
    },
    { ipc: 'IPC-468', bns: 'BNS-336(3)', title: 'Forgery for purpose of cheating', score: 0.78, above_threshold: true },
    {
      ipc: 'IPC-471',
      bns: 'BNS-340(2)',
      title: 'Using as genuine a forged document',
      score: 0.72,
      above_threshold: true,
    },
    { ipc: 'IPC-467', bns: 'BNS-338', title: 'Forgery of valuable security, will, etc', score: 0.46, above_threshold: false },
    {
      ipc: 'IPC-34',
      bns: 'BNS-3(5)',
      title: 'Acts done by several persons in furtherance of common intention',
      score: 0.41,
      above_threshold: false,
    },
    { ipc: 'IPC-406', bns: 'BNS-316(2)', title: 'Punishment for criminal breach of trust', score: 0.28, above_threshold: false },
  ],
  warnings: [],
  data_as_of: BASE_MOCK_QUERY.data_as_of,
  latency_ms: 3600,
};

const THEFT_FIXTURE: QueryResponse = {
  query_id: 'q_fixture_theft',
  route: 'research',
  answer:
    'Breaking into a house at night and stealing from it may be theft in a dwelling house under BNS 305, formerly IPC 380 [S1], and house-breaking after sunset to commit an offence under BNS 331(4), formerly IPC 457 [S2]. In a similar case the Supreme Court upheld both convictions where the stolen jewellery was recovered at the instance of the accused [C1]. In another, it upheld the theft conviction but set aside the night-time house-breaking conviction because the time of entry was not proved [C2].',
  citations: [
    {
      ref: 'S1',
      type: 'section',
      id: 'BNS-305',
      title: 'Theft in a dwelling house, or means of transportation or place of worship, etc',
      verified: true,
    },
    {
      ref: 'S2',
      type: 'section',
      id: 'BNS-331(4)',
      title: 'Punishment for house-trespass or house-breaking',
      verified: true,
    },
    { ref: 'C1', type: 'case', id: 'SC-2024-1187', title: MOCK_CASES_CATALOG['SC-2024-1187'].title, verified: true },
    { ref: 'C2', type: 'case', id: 'SC-2022-0941', title: MOCK_CASES_CATALOG['SC-2022-0941'].title, verified: true },
  ],
  similar_cases: [
    caseRef('SC-2024-1187', 0.81, 'The accused broke the lock of a house at night while the family was away and removed jewellery and cash...'),
    caseRef('SC-2022-0941', 0.73, 'Articles stolen from a dwelling house were recovered from the appellant a week later. Whether the entry was at night...'),
  ],
  possible_sections: [
    { ipc: 'IPC-380', bns: 'BNS-305', title: 'Theft in dwelling house, etc', score: 0.9, above_threshold: true },
    {
      ipc: 'IPC-457',
      bns: 'BNS-331(4)',
      title: 'Lurking house-trespass or house-breaking by night in order to commit offence punishable with imprisonment',
      score: 0.82,
      above_threshold: true,
    },
  ],
  warnings: [],
  data_as_of: BASE_MOCK_QUERY.data_as_of,
  latency_ms: 3400,
};

/** Returned when a research query matches none of the examples above. */
const SAMPLE_FIXTURE: QueryResponse = {
  query_id: 'q_fixture_sample',
  route: 'research',
  answer:
    'Sample result – real answers come from the AI service. This mock answer is shown because the query did not match any built-in example (murder, dowry death, cheating or house-breaking theft). Try one of the example queries to see a complete sample.',
  citations: [],
  similar_cases: [],
  possible_sections: [],
  warnings: [],
  data_as_of: BASE_MOCK_QUERY.data_as_of,
  latency_ms: 900,
};

export const MOCK_RESEARCH_FIXTURES: Record<MockFixtureKey, QueryResponse> = {
  murder: MURDER_FIXTURE,
  dowry: withCatalogTitles(DOWRY_FIXTURE),
  cheating: withCatalogTitles(CHEATING_FIXTURE),
  theft: withCatalogTitles(THEFT_FIXTURE),
  sample: SAMPLE_FIXTURE,
};
