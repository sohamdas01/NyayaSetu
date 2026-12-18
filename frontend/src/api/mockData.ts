import mockCase from '@mocks/case.json';
import mockHealth from '@mocks/health.json';
import mockHistory from '@mocks/history.json';
import mockQuery from "@mocks/query_research.json";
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
  StatsResponse,
  TranscribeResponse,
  UploadResponse,
} from '@/types/api';

export const BASE_MOCK_QUERY = mockQuery as QueryResponse;
export const BASE_MOCK_UPLOAD = mockUpload as UploadResponse;
export const BASE_MOCK_TRANSCRIBE = mockTranscribe as TranscribeResponse;
export const BASE_MOCK_STATS = mockStats as StatsResponse;
export const BASE_MOCK_HEALTH = mockHealth as HealthResponse;

export const MOCK_SECTIONS_CATALOG: SectionDetail[] = [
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
];

export const MOCK_CASES_CATALOG: Record<string, CaseDetail> = {
  'SC-2024-1532': mockCase as CaseDetail,
  'SC-2023-0847': {
    case_id: 'SC-2023-0847',
    title: 'Ramesh Kumar v. State of Madhya Pradesh',
    date: '2023-08-22',
    year: 2023,
    bench: ['Justice B. R. Gavai', 'Justice P. S. Narasimha'],
    outcome: 'Appeal dismissed',
    sections: ['IPC-302', 'IEA-27'],
    paragraphs: [
      {
        no: 3,
        role: 'Facts',
        text: 'Repeated blows with a sharp-edged weapon on vital organs during an agricultural land altercation caused immediate fatal trauma to the deceased.',
      },
      {
        no: 14,
        role: 'Issue',
        text: 'Whether the disclosure statement leading to recovery of the blood-stained weapon under Section 27 of the Indian Evidence Act stands corroborated by forensic serology.',
      },
      {
        no: 27,
        role: 'Conclusion',
        text: 'The medical and forensic evidence leaves no doubt regarding intention to cause death under Section 302 IPC. The appeal is dismissed.',
      },
    ],
    source_url: 'https://main.sci.gov.in/supremecourt/2023/0847/judgment.pdf',
  },
  'SC-2024-2104': {
    case_id: 'SC-2024-2104',
    title: 'Anil Sharma v. State of Uttar Pradesh',
    date: '2024-11-05',
    year: 2024,
    bench: ['Justice Surya Kant', 'Justice Ujjal Bhuyan'],
    outcome: 'Appeal allowed',
    sections: ['IPC-302', 'IPC-304', 'BNS-103(1)'],
    paragraphs: [
      {
        no: 5,
        role: 'Facts',
        text: 'On a sudden quarrel without premeditation over an irrigation channel, the appellant struck a single blow in the heat of passion.',
      },
      {
        no: 19,
        role: 'Issue',
        text: 'Whether Exception 4 to Section 300 IPC applies to convert the conviction to culpable homicide not amounting to murder.',
      },
      {
        no: 29,
        role: 'Conclusion',
        text: 'The appeal is partly allowed; the conviction is altered from Section 302 IPC to Section 304 Part I IPC.',
      },
    ],
    source_url: 'https://main.sci.gov.in/supremecourt/2024/2104/judgment.pdf',
  },
  'SC-2025-0319': {
    case_id: 'SC-2025-0319',
    title: 'State of Maharashtra v. Devendra Patil',
    date: '2025-02-18',
    year: 2025,
    bench: ['Justice Vikram Nath', 'Justice S. C. Sharma'],
    outcome: 'Disposed of',
    sections: ['BNS-103(1)', 'BSA-23'],
    paragraphs: [
      {
        no: 6,
        role: 'Facts',
        text: 'Dying declaration recorded by the Executive Magistrate in the hospital corroborated recovery of the weapon under Section 23 of the Bharatiya Sakshya Adhiniyam.',
      },
      {
        no: 22,
        role: 'Conclusion',
        text: 'Having regard to the concurrent evidentiary record, the special leave petition is disposed of with sentence directions.',
      },
    ],
    source_url: 'https://main.sci.gov.in/supremecourt/2025/0319/judgment.pdf',
  },
  'SC-2023-1920': {
    case_id: 'SC-2023-1920',
    title: 'Suresh & Anr. v. State of Haryana',
    date: '2023-10-11',
    year: 2023,
    bench: ['Justice M. M. Sundresh', 'Justice Aravind Kumar'],
    outcome: 'Appeal dismissed',
    sections: ['IPC-302', 'IPC-34'],
    paragraphs: [
      {
        no: 7,
        role: 'Facts',
        text: 'Prior enmity over ancestral land coupled with a coordinated joint assault by both appellants established common intention.',
      },
      {
        no: 25,
        role: 'Conclusion',
        text: 'Common intention under Section 34 IPC is clearly made out from the concerted conduct. Appeal dismissed.',
      },
    ],
    source_url: 'https://main.sci.gov.in/supremecourt/2023/1920/judgment.pdf',
  },
};

export const INITIAL_MOCK_HISTORY: HistoryItem[] = (mockHistory as { items: HistoryItem[] }).items;
