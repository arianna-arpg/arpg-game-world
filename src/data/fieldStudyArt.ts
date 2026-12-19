/** The form identifies the outcome. Its subject is the real bestiary or skill catalog id. */
export const STUDY_FORMS = {
  mastery: { seconds: 2.2 }, bounty: { seconds: 1.9 }, recovered: { seconds: 1.9 },
  witnessed: { seconds: 1.85, witnessGap: 11 }, captured: { seconds: 1.85, witnessGap: 11 },
  bound: { seconds: 2.05, witnessGap: 13 }, released: { seconds: 2.05, witnessGap: 13 },
  clasped: { seconds: 1.55, witnessGap: 13 },
} as const;
export type StudyForm = keyof typeof STUDY_FORMS;
export type StudyArt = {kind:'fieldStudy'; form:StudyForm; raised:true; witnessGap?:number};
export const studyKey = (form:StudyForm) => `fieldStudy_${form}` as const;
export const STUDY_MOMENTS = Object.fromEntries<StudyArt>((Object.keys(STUDY_FORMS) as StudyForm[]).map(form =>
  [studyKey(form), {kind:'fieldStudy', form, raised:true, ...STUDY_FORMS[form]} satisfies StudyArt & {seconds:number}])) as Record<ReturnType<typeof studyKey>, StudyArt>;
