// Legend from manual pages "Условные обозначения и цифровые коды" (PDF pp. 3–5).
export type Kind =
  | 'wire' | 'battery' | 'lamp' | 'led' | 'motor' | 'switch' | 'button' | 'reed'
  | 'resistor' | 'photo' | 'other'

export type Part = {
  code: number
  name: string
  kind: Kind
  color: string
  ohms?: number // series resistance used by the simulator
  ledColor?: string
}

const p = (code: number, name: string, kind: Kind, color: string, extra: Partial<Part> = {}): Part => ({
  code, name, kind, color, ...extra,
})

const BLUE = '#2f6fd6', PINK = '#d63a7a', GREEN = '#2f9a4a', YELLOW = '#e8b21c', RED = '#d23b2b'

export const PARTS: Part[] = [
  p(1, 'Шайба (с 1 соединительной клеммой)', 'other', BLUE),
  p(2, 'Провод с 2 клеммами', 'wire', BLUE),
  p(3, 'Провод с 3 клеммами', 'wire', BLUE),
  p(4, 'Провод с 4 клеммами', 'wire', BLUE),
  p(5, 'Провод с 5 клеммами', 'wire', BLUE),
  p(6, 'Провод с 6 клеммами', 'wire', BLUE),
  p(7, 'Провод с 7 клеммами', 'wire', BLUE),
  p(11, 'Пьезоизлучатель', 'other', YELLOW),
  p(12, 'Сенсорная пластина', 'other', YELLOW),
  p(13, 'Геркон (магнитоуправляемый контакт)', 'reed', GREEN),
  p(14, 'Кнопочный выключатель', 'button', GREEN),
  p(15, 'Выключатель', 'switch', GREEN),
  p(16, 'Фоторезистор', 'photo', PINK),
  p(17, 'Красный светодиод', 'led', PINK, { ledColor: '#ff2a2a' }),
  p(18, 'Лампа 2.5V', 'lamp', PINK, { ohms: 8 }),
  p(19, 'Батареи (3V)', 'battery', PINK),
  p(20, 'Динамик (громкоговоритель)', 'other', PINK),
  p(21, 'Музыкальная ИС', 'other', BLUE),
  p(22, 'Сигнальная ИС', 'other', PINK),
  p(23, 'ИС "Звездные войны"', 'other', GREEN),
  p(24, 'Электромотор', 'motor', PINK, { ohms: 5 }),
  p(25, 'Антенна', 'other', PINK),
  p(26, 'Зеленый светодиод', 'led', GREEN, { ledColor: '#2aff5a' }),
  p(27, 'Лампа 6V', 'lamp', PINK, { ohms: 30 }),
  p(28, 'Микрофон', 'other', PINK),
  p(29, 'Усилитель мощности', 'other', YELLOW),
  p(30, 'Резистор 100 Ом', 'resistor', YELLOW, { ohms: 100 }),
  p(31, 'Резистор 1 кОм', 'resistor', YELLOW, { ohms: 1_000 }),
  p(32, 'Резистор 5.1 кОм', 'resistor', YELLOW, { ohms: 5_100 }),
  p(33, 'Резистор 10 кОм', 'resistor', YELLOW, { ohms: 10_000 }),
  p(34, 'Резистор 100 кОм', 'resistor', YELLOW, { ohms: 100_000 }),
  p(40, 'Конденсатор 0.02 мкФ', 'other', GREEN),
  p(41, 'Конденсатор 0.1 мкФ', 'other', GREEN),
  p(42, 'Конденсатор электролитический 10 мкФ', 'other', GREEN),
  p(43, 'Конденсатор электролитический 100 мкФ', 'other', GREEN),
  p(44, 'Конденсатор электролитический 470 мкФ', 'other', GREEN),
  p(50, 'Усилитель высокой частоты', 'other', RED),
  p(51, 'PNP-транзистор', 'other', GREEN),
  p(52, 'NPN-транзистор', 'other', RED),
  p(53, 'Реостат (переменный резистор)', 'other', GREEN),
  p(54, 'Переменный конденсатор', 'other', GREEN),
  p(55, 'Высокочастотная ИС FM-диапазона', 'other', BLUE),
]

export const PART = Object.fromEntries(PARTS.map((x) => [x.code, x])) as Record<number, Part>

/** Number of grid steps a part covers: wire N spans N-1, every other block spans 2. */
export const spanOf = (code: number) => (PART[code].kind === 'wire' ? code - 1 : 2)

export const isSimulated = (code: number) => PART[code].kind !== 'other'
