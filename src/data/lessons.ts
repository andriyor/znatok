// Lessons retold from the theory sections of the «Знаток» practical physics book (А.А. Бахметьев).
// Lessons 8, 9, 13, 15, 19, 20 use parts of the 999-circuit kit (56–59). Texts live in src/i18n; here: lesson number, parts, and the
// circuit each "try it" task opens (in the same order as the task texts).
/** presets: a 320-manual circuit number, a book-1 figure like '9.5', or null for build-it-yourself tasks. */
export type Lesson = { n: number; parts: number[]; presets: (number | string | null)[] }

export const LESSONS: Lesson[] = [
  { n: 1, parts: [19], presets: [16, 17, 14] },
  { n: 2, parts: [15, 14, 13, 12], presets: [1, 208, 2] },
  { n: 3, parts: [18, 27, 17, 26], presets: [7, 8, 209] },
  { n: 4, parts: [24], presets: [3, 15, 3] },
  { n: 5, parts: [30, 31, 32, 33, 34, 53], presets: [206, 119] },
  { n: 6, parts: [18, 27, 24], presets: [210, 211, 5] },
  { n: 7, parts: [2, 12], presets: [9] },
  { n: 8, parts: [25, 56], presets: ['8.2', '8.3'] },
  { n: 9, parts: [56, 30, 33], presets: ['9.5', '9.6', '9.7'] },
  { n: 10, parts: [20, 11], presets: [18, 233] },
  { n: 11, parts: [28, 11], presets: [233, null] },
  { n: 12, parts: [40, 41, 42, 43, 44, 54], presets: [216, 233] },
  { n: 13, parts: [57], presets: ['13.3', '13.4', '9.7'] },
  { n: 14, parts: [52, 51], presets: [119, 233] },
  { n: 15, parts: [59], presets: ['15.2'] },
  { n: 16, parts: [25, 54, 50, 55, 29], presets: [201, 319] },
  { n: 17, parts: [16], presets: [null] },
  { n: 18, parts: [21, 22, 23, 29, 55], presets: [18, 39, 56] },
  { n: 19, parts: [58], presets: ['19.2', '19.3'] },
  { n: 20, parts: [14, 15, 52], presets: ['20.1', '20.2', '20.3', '20.4', '20.5'] },
]
