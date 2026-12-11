// API pública de core (ver README.md). La interfaz importa solo desde aquí.
export * from './types';
export { getCatalog, getImageSource } from './bundled';
export {
  examItems,
  findItem,
  getItem,
  parseSavedRegions,
  toggleRegion,
  topicTree,
  topicDescendants,
  topicLabel,
  withSpecies,
  type ExamFilter,
  type TopicNode,
} from './catalog';
export {
  buildChoiceQuestion,
  buildSession,
  buildWriteQuestion,
  checkChoice,
  choiceOptionState,
  setResultAt,
  type OptionState,
  type SessionOptions,
} from './session';
export {
  buildDailyQuestion,
  DAILY_OPTIONS,
  dailyComparison,
  dailyGroup,
  dailyItem,
  dayKey,
  parseDailyRecord,
  type DailyComparison,
  type DailyRecord,
} from './daily';
export { sessionExit, type SavedOrigin, type SessionExit, type SessionOrigin } from './exit';
export { buildDemoSession, DEMO_SIZE, type DemoSession } from './demo';
export { sessionScore, type SessionScore } from './score';
export { explainMistake, type Explanation } from './explain';
export { RANKS, RANK_LABELS_ES, sharedDepth, type Rank } from './taxonomy';
export { mulberry32, shuffle } from './rng';
export {
  CODE_LENGTH,
  CODE_MINUTES,
  DELETE_ACCOUNT_WARNING,
  RESEND_SECONDS,
  authErrorMessage,
  cleanCode,
  isCompleteCode,
  isValidEmail,
  resendLabel,
  retryAfterSeconds,
  signOutWarning,
  type AuthError,
} from './auth';
export {
  REPORT_MAX,
  REPORT_MESSAGES,
  REPORT_REASONS,
  reportProblem,
  reportResult,
  reportRow,
  type ReportDraft,
  type ReportResult,
  type ReportType,
} from './report';
export {
  DATA_EXPORT_OFFLINE,
  DATA_EXPORT_UNAVAILABLE,
  dataExportNotice,
  type DataExportFile,
} from './dataExport';
