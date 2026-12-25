export const en = {
  ui: {
    lang: 'English',
    brand: 'Znatok',
    schemesCount: '320 circuits',
    tabs: { build: '3D builder', lessons: 'Lessons', book: 'Circuits & manual', parts: 'Parts' },
    fromBook: 'Circuits from the manual',
    pageInBook: (p: number) => `page ${p} in the manual →`,
    mode: 'Mode',
    play: 'Play',
    erase: 'Erase',
    clear: 'Clear',
    playHint: 'Click a switch to toggle it, hold button 14. On the FM chip: T seeks a station, R resets. Drag to rotate the board.',
    eraseHint: 'Click a part to remove it.',
    placeChip: (code: number) => `Click a stud for the corner of part ${code}.`,
    placeTwo: (code: number) => `Click two studs for part ${code}.`,
    secondStud: 'Pick the second stud',
    span: (code: number, n: number) => `Part ${code} takes ${n} studs in a straight line`,
    noFit: 'The part does not fit on the board here',
    noMic: 'No access to the microphone',
    rotate: 'Rotate',
    flip: 'Flip',
    soundEnv: 'Sound and surroundings',
    sound: 'Speaker sound',
    realMic: 'Real microphone (for 28)',
    clap: '👏 Clap',
    magnet: 'Magnet near the reed switch',
    light: 'Light (photoresistor)',
    touch: 'Finger on the touch plate',
    spin: 'Blow on the fan (motor as generator)',
    wiper: 'wiper',
    tuning: 'tuning',
    addPart: 'Add a part',
    currents: 'Currents',
    short: 'Battery short circuit! Open the circuit.',
    mA: 'mA',
    search: 'Search: lamp, LED, 120…',
    of: (a: number, b: number) => `${a} of ${b}`,
    pageShort: 'p.',
    page: (p: number) => `Page ${p}`,
    intro: 'Introduction',
    schemesRange: (a: number, b: number) => `Circuits ${a}–${b}`,
    scanNote: 'Original manual scans (in Russian).',
    textbookSection: 'Physics textbook section',
    history: 'History.',
    questions: 'Questions',
    tryIt: 'Try it in 3D',
    scheme: (n: number) => `Circuit ${n}`,
    lessonSource: (n: number) => `Based on the book «Znatok. Practical physics lessons», lesson ${n}.`,
    code: 'Code',
    name: 'Name',
    studs: 'Studs',
  },

  parts: {
    1: 'Washer (1 snap)', 2: 'Wire, 2 snaps', 3: 'Wire, 3 snaps', 4: 'Wire, 4 snaps', 5: 'Wire, 5 snaps',
    6: 'Wire, 6 snaps', 7: 'Wire, 7 snaps', 11: 'Piezo buzzer', 12: 'Touch plate', 13: 'Reed switch (magnetic contact)',
    14: 'Push button', 15: 'Slide switch', 16: 'Photoresistor', 17: 'Red LED', 18: 'Lamp 2.5V', 19: 'Batteries (3V)',
    20: 'Speaker', 21: 'Music IC', 22: 'Alarm IC', 23: '"Star Wars" IC', 24: 'Electric motor', 25: 'Antenna',
    26: 'Green LED', 27: 'Lamp 6V', 28: 'Microphone', 29: 'Power amplifier', 30: 'Resistor 100 Ω', 31: 'Resistor 1 kΩ',
    32: 'Resistor 5.1 kΩ', 33: 'Resistor 10 kΩ', 34: 'Resistor 100 kΩ', 40: 'Capacitor 0.02 µF', 41: 'Capacitor 0.1 µF',
    42: 'Electrolytic capacitor 10 µF', 43: 'Electrolytic capacitor 100 µF', 44: 'Electrolytic capacitor 470 µF',
    50: 'RF amplifier', 51: 'PNP transistor', 52: 'NPN transistor', 53: 'Rheostat (variable resistor) 50 kΩ',
    54: 'Variable capacitor', 55: 'FM radio IC',
  } as Record<number, string>,

  schemes: `
1|Lamp
2|Magnet-controlled lamp
3|Electric fan
4|Magnet-controlled fan
5|Lamp and fan in series
6|Lamp and fan in parallel
7|LED
8|Checking LED conduction
9|Conductivity tester
10|Lamp and LED switched in turn
11|Fan and LED switched in turn
12|Lamp with variable brightness
13|Fan with variable speed
14|Flying propeller
15|Reversing the motor
16|Batteries in series, same direction
17|Batteries in parallel
18|Musical doorbell, manual
19|Musical doorbell, magnet-controlled
20|Musical doorbell, light-controlled
21|Musical doorbell, water-controlled
22|Musical doorbell, sound-controlled
23|Musical doorbell, motor-controlled
24|LED switched on by light
25|LED switched on by water
26|LED switched on by sound, with delay
27|LED switched on by the motor, with delay
28|Lamp switched on by light
29|Lamp switched on by water
30|Lamp switched on by sound, with delay
31|Lamp switched on by the motor, with delay
32|Singing motor
33|Light-and-music doorbell, manual
34|Light-and-music doorbell, magnet-controlled
35|Light-and-music doorbell, light-controlled
36|Alarm when the baby is wet
37|Light-and-music doorbell, motor-controlled
38|Buzzer switched on by light
39|Police siren
40|Machine gun sounds
41|Fire engine siren
42|Ambulance siren
43|Slot machine sounds
44|Blinking LED
45|Blinking lamp
46|Police siren with lights
47|Machine gun sounds with lights
48|Fire engine siren with lights
49|Ambulance siren with lights
50|Slot machine sounds with lights
51|Police siren, light-controlled
52|Machine gun sounds, light-controlled
53|Fire engine siren, light-controlled
54|Ambulance siren, light-controlled
55|Slot machine sounds, light-controlled
56|Star Wars sounds, manual
57|Star Wars sounds, magnet-controlled
58|Star Wars sounds, light-controlled
59|Star Wars sounds, touch-controlled
60|Blinking LED, light-controlled
61|Touch-controlled LED
62|Light-controlled lamp
63|Blinking lamp, light-controlled
64|Star Wars sound and light, manual
65|Star Wars sound and light, magnet-controlled
66|Star Wars sound and light, light-controlled
67|Star Wars sound and light, touch-controlled
68|Light-controlled electric fan
69|Touch-controlled fan
70|Bright touch-controlled lamp
71|Bright light-controlled lamp
72|Fan with sound, magnet-controlled
73|Fan with sound, light-controlled
74|Sounding fan, touch-controlled
75|Loud police siren, light-controlled
76|Loud machine gun sounds, light-controlled
77|Loud fire engine siren, light-controlled
78|Loud ambulance siren, light-controlled
79|Loud slot machine sounds, light-controlled
80|Police siren, rain-controlled
81|Machine gun sounds, rain-controlled
82|Fire engine siren, rain-controlled
83|Ambulance siren, rain-controlled
84|Slot machine sounds, rain-controlled
85|Police siren, sound-controlled
86|Machine gun sounds, sound-controlled
87|Fire engine siren, sound-controlled
88|Ambulance siren, sound-controlled
89|Slot machine sounds, sound-controlled
90|Police siren, motor-controlled
91|Machine gun sounds, motor-controlled
92|Fire engine siren, motor-controlled
93|Ambulance siren, motor-controlled
94|Machine gun sounds, motor-controlled
95|Blinking LED, rain-controlled
96|Blinking lamp, rain-controlled
97|Blinking LED, light-controlled
98|Blinking lamp, light-controlled
99|Blinking LED, sound-controlled
100|Blinking LED, motor-controlled
101|Blinking lamp, sound-controlled
102|Blinking lamp, motor-controlled
103|Sound-controlled LED
104|Sound-controlled lamp
105|Star Wars sounds, sound-controlled
106|Star Wars sounds, motor-controlled
107|Motor-controlled LED
108|Motor-controlled lamp
109|Star Wars shoot-out
110|Blinking lamp in space
111|Star Wars police siren, touch-controlled
112|Musical doorbell with intermittent sound
113|Two lamps blinking intermittently
114|AND gate
115|OR gate
116|NOT gate
117|NAND gate
118|NOR gate
119|Amplifying effect of an NPN transistor
120|Amplifying effect of a PNP transistor
121|Storing energy in a capacitor
122|Lamp with adjustable brightness
123|Fan with variable speed
124|Automatic street light
125|Fan that stops when the light comes on
126|Adjustable light-controlled lamp
127|Adjustable light-controlled fan
128|Blinking colour lamp, sound-controlled
129|Blowing out a lamp
130|Fan that slows down as the airflow grows
131|Electric light gun
132|"Lazy" fan
133|Multi-tone sound generator
134|Light-controlled electric piano
135|"Dee…dee…" sound on touch
136|Electronic cicada
138|Steamship sounds
139|Steamship sounds, light-controlled
140|Adjustable electronic metronome
141|Adjustable blinking lamp
142|Automatic lighthouse
143|Blinking lamp
144|Simple metronome
145|Bell sounds
146|Steamship sounds
147|Big steamship sounds
148|Simple lamp with delay
149|Simple fan with delay
150|Piercing doorbell with delay
151|Metronome with delay
152|Blinking lamp with delay
153|Very sensitive sound-controlled doorbell (1)
154|Very sensitive sound-controlled doorbell (2)
155|Very sensitive sound-controlled doorbell (3)
156|Star Wars sounds switched on by an air jet
157|Fan switched on by an air jet
158|Loud Star Wars sounds switched on by an air jet
159|Two lamps lit by an air jet
160|Security alarm triggered by sound
161|Security alarm triggered by motion
162|Security alarm triggered by light
163|Security alarm triggered by a broken thread
164|Security alarm triggered by light
165|Reminder that it is getting dark
166|Music radio station
167|Wireless alarm when the baby is wet
168|Emergency radio station
169|Wireless music lamp controller
170|Wireless blinking lamp controller
171|Radio station for a musical security alarm
172|Music over the radio, light-controlled
173|Music over the radio reminding that it is getting dark
174|Wireless alarm with machine gun sounds
175|Wireless alarm, light-controlled
176|Wireless alarm reminding that it is getting dark
177|Automatic lighthouse
178|Blinking lamp, light-controlled
179|Delay circuits
180|Musical doorbell with delay
181|Touch-controlled musical doorbell
182|Touch-controlled LED
183|Long-ringing doorbell, touch-controlled
184|Lamp with delay, touch-controlled
185|Music announcing sunset
186|Music announcing sunrise
187|Musical doorbell switched off by an air jet
188|LED that an air jet can switch off
189|Musical doorbell switched on by an air jet
190|LED that stays dark without an air jet
191|Machine gun sounds switched on by an air jet
192|LED switched on by an air jet
193|Star Wars sounds stopped by an air jet
194|LED switched off by an air jet
195|Music / Star Wars switch, touch-controlled
196|Lamps switched in turn
197|Star Wars machine gun sounds, touch-controlled
198|Star Wars blinking lamp, touch-controlled
199|Mail-in-the-mailbox indicator
200|Light-and-music electronic mailbox
201|Radio receiver with amplifier
202|Loud radio receiver
203|Radio receiver with volume control
204|Basic LED circuit
205|Red and green LEDs
206|Resistor as a current limiter
207|LEDs in series
208|Simple training telegraph
209|Finding battery polarity
210|Lamps in series
211|Lamps in parallel
212|LED switched on by light (1)
213|LED switched on by darkness (1)
214|LED switched on by light (2)
215|LED switched on by darkness (2)
216|Charging and discharging a capacitor
217|LED with adjustable brightness
218|Simple charging and discharging
219|One lamp with variable brightness (1)
220|One lamp with variable brightness (2)
221|One fan with variable speed (1)
222|One fan with variable speed (2)
223|One lamp with variable brightness (3)
224|One lamp with variable brightness (4)
225|One fan with variable speed (3)
226|One fan with variable speed (4)
227|Security alarm with one lamp
228|Security alarm with two lamps
229|Simple automatic street light
230|Simple fan stopped by light
231|Simple light-controlled lamp
232|Simple light-controlled fan
233|High-pitched sound generator
234|Medium-pitched sound generator
235|Low-pitched sound generator
236|Simple electronic metronome
237|Simple blinking lamp
238|Quiet mosquito whine
239|Security alarm with a piercing sound
240|High-pitched sound generator, light-controlled
241|High-pitched sound generator, touch-controlled
242|Loud mosquito whine
243|Flickering lamp
244|Electronic metronome
245|High-pitched sound generator
246|High-pitched sound generator, touch-controlled
247|High-pitched sound generator, light-controlled
248|Mosquito whine, light-controlled
249|Mosquito whine, touch-controlled
250|Adjustable high-pitched sound generator
251|Adjustable high-pitched sound, light-controlled
252|Adjustable high-pitched sound, touch-controlled
253|Lie detector
254|Police whistle sound
255|Learning Morse code
256|Medium-pitched musical instrument sounds
257|Low-pitched musical instrument sounds
258|Adjustable metronome
259|Adjustable blinking lamp
260|Lamp with delay
261|Fan with delay
262|Night light with delay
263|Bedroom fan with delay
264|Adjustable lamp with delay
265|Adjustable fan with delay
266|Lamp with variable delay
267|Fan with variable delay
268|Lamp with on/off delay
269|Fan with on/off delay
270|Musical doorbells with different controls
271|Buzzer with different sounds
272|Loud doorbell
273|Amplified sound alarm
274|Amplified Star Wars sounds
275|Star Wars sounds through the piezo buzzer
276|Twin LEDs, light-controlled
277|Twin LEDs, water-controlled
278|Twin LEDs, touch-controlled
279|Twin lamps, light-controlled
280|Twin lamps, water-controlled
281|Twin lamps, touch-controlled
282|Amplified Star Wars sounds, sound-controlled
283|Lamp blown out by an air jet
284|Star Wars radio station
285|Star Wars radio as a security alarm
286|Star Wars sounds from the radio, light-controlled
287|Star Wars sounds from the radio, darkness-controlled
288|Star Wars sounds with delay
289|Police siren, touch-controlled
290|Star Wars sounds with a Darlington pair, touch-controlled
291|Musical security alarm reacting to a broken wire
292|Musical security alarm triggered by light
293|Darkness sound indicator
294|Star Wars alarm reacting to a broken wire
295|Star Wars security alarm, light-controlled
296|Darkness indicator with Star Wars sounds
297|Sounds reminding that it is getting dark
298|Sounds reminding that dawn is coming
299|Star Wars sounds, darkness-controlled
300|Star Wars sounds, dawn-controlled
301|Generator with power amplifier
302|Light-and-music metronome
303|Two-stage generator with amplifier
304|Fast-blinking LED
305|Megaphone
306|Sound level light indicator
307|Music amplifier
308|Alarm signal amplifier
309|AND gate for a lamp
310|OR gate
311|NOT gate for a lamp
312|NAND gate for a lamp
313|NOR gate
314|AND gate for music
315|OR gate for music
316|NOT gate for music
317|NAND gate for music
318|NOR gate for music
319|FM radio with automatic station search
320|FM radio with volume control
`,

  lessons: {
    1: {
      title: 'Batteries and rechargeable cells', section: 'Electrical phenomena. Direct current',
      theory: [
        'A battery is a galvanic cell: the voltage at its terminals comes from a chemical reaction. Strictly speaking, a "battery" is several cells connected together.',
        'Zinc-carbon and alkaline cells give 1.5 V, lithium coin cells give 3 V. A 4.5 V or 9 V battery is several cells in series inside one case.',
        'A rechargeable cell is restored by passing current through it in the opposite direction. NiMH and NiCd give 1.2 V per cell, Li-Ion gives 3.6 V.',
        'Capacity is measured in ampere-hours (A·h) or milliampere-hours (mA·h): current multiplied by running time. 1800 mA·h is about 180 mA for 10 hours.',
        'Block 19 in the kit holds two 1.5 V cells in series: 3 V.',
      ],
      formulas: ['In series: U = U₁ + U₂', 'In parallel (identical cells): U = U₁, capacities add up'],
      qa: [
        ['How is a battery different from a rechargeable cell?', 'A rechargeable cell can be recharged hundreds or thousands of times, has a slightly lower voltage (1.2 V vs 1.5 V) and loses its charge faster in storage.'],
        ['Then why do we need disposable batteries?', 'They are cheaper, keep longer and need no care. In a clock or a remote a battery lasts for years — a rechargeable cell would age first.'],
        ['What is the "memory effect"?', 'If a cell is recharged before it is fully discharged, over time it "remembers" that level and gives less capacity. Strongest in NiCd, almost absent in Li-Ion.'],
      ],
      history: 'In 1800 Alessandro Volta built the "voltaic pile" — a stack of silver and zinc discs with cloth soaked in acid between them. In 1802 St Petersburg professor Vasily Petrov built a battery of 4200 discs and was the first to obtain an electric arc.',
      tasks: [
        'Two batteries in series, plus to minus: 6 V, and the lamp burns brighter.',
        'Batteries in parallel: the voltage stays at 3 V, but each one gives half the current.',
        'Turn one battery around (remove it and place it again reversed) — the voltages cancel and the motor stops.',
      ],
    },
    2: {
      title: 'Switches', section: 'Electrical phenomena. Direct current',
      theory: [
        'The slide switch (15) closes the circuit in the ON position and opens it in OFF — and stays there.',
        'The push button (14) does not latch: the circuit is closed only while you hold it. Doorbells and keyboards work this way.',
        'The reed switch (13) is a sealed contact: two springy ferromagnetic blades in a glass tube. Bring a magnet close — the blades become magnetised, attract and close the circuit. Used in security alarms, position and level sensors.',
        'The touch plate (12) is closed by a conducting material — the skin of a finger. Skin conducts poorly, so the current through the plate is tiny and is usually amplified by a transistor.',
      ],
      qa: [
        ['Why is a reed switch sealed in glass?', 'The glass protects the contacts from dust, moisture and oxidation, so they last millions of operations.'],
        ['Why is the touch plate not connected straight to a lamp?', 'A finger has hundreds of kilohms of resistance, so the current is thousands of times smaller than a lamp needs. It has to be amplified by a transistor.'],
      ],
      tasks: [
        'Click the switch — the lamp lights and stays on.',
        'Telegraph: hold button 14 — the LED is lit only while it is pressed.',
        'Turn on "Magnet near the reed switch" — the contacts close and the lamp lights.',
      ],
    },
    3: {
      title: 'Lamps and LEDs', section: 'Light sources. Current in different media',
      theory: [
        'In an incandescent lamp the current heats a tungsten filament until it glows. The bulb is filled with inert gas so the filament evaporates less. Most of the energy becomes heat, not light.',
        'An LED is a semiconductor device with a p-n junction that glows when current flows through it. It conducts in one direction only: from the anode (+) to the cathode (−).',
        'An LED drops 1.5–4 V depending on its colour. The usual operating current is 5–20 mA. An LED must be connected with the right polarity and always through a current-limiting resistor.',
        'The 2.5 V lamp (18) is rated for a lower voltage than the 6 V lamp (27): from a 3 V battery the first burns brightly, the second dimly.',
      ],
      formulas: ['LED resistor: R = (U_bat − U_LED) / I'],
      qa: [
        ['Why does the lamp in circuit 7 barely glow while the LED is lit?', 'The LED needs only a few milliamps, the lamp needs hundreds. The current in the loop is the same and small — the lamp acts as a resistor.'],
        ['What happens if an LED is connected backwards?', 'No current flows and the LED stays dark — this is how you can find a battery\'s polarity (circuit 209).'],
      ],
      history: 'Edison did not invent the light bulb: Swan, Goebel and Alexander Lodygin worked on it long before him, and Lodygin\'s street lamps were lit in St Petersburg in 1873. Edison\'s achievement was the whole lighting system: generators, meters, sockets, switches. Oleg Losev discovered light emission from a semiconductor in 1923; the blue LED (1993) made it possible to get any colour by mixing red, green and blue.',
      tasks: [
        'The LED is lit but the lamp in the same loop is not. Look at the currents table.',
        'The LED is reversed — no current flows.',
        'The LED that matches the battery\'s polarity lights up.',
      ],
    },
    4: {
      title: 'Electric motor and generator', section: 'Electromagnetic phenomena',
      theory: [
        'An electric motor turns electrical energy into mechanical energy. Motor 24 is a DC motor.',
        'Current turns the coil (winding) into an electromagnet. Its poles are pushed away from like poles of the permanent magnet and pulled towards unlike ones — the coil turns.',
        'The commutator — two half-rings on the shaft — reverses the current in the coil every half turn. The electromagnet\'s poles swap and the coil keeps turning instead of stopping.',
        'Reverse the supply polarity and the motor spins the other way. Turn the shaft by hand or with an air jet and the motor produces voltage itself — it works as a generator.',
      ],
      qa: [
        ['Why is the commutator needed?', 'Without it the coil would turn until its pole faced the opposite pole of the magnet and stop there.'],
        ['How do you change the direction of rotation?', 'Swap the "+" and "−" of the supply (circuits 14 and 15).'],
      ],
      tasks: [
        'Switch on — the propeller spins.',
        'Compare with 14: the motor is connected the other way round and spins in the opposite direction.',
        'Switch off and turn on "Blow on the fan": the motor becomes a generator.',
      ],
    },
    5: {
      title: 'Resistors and rheostats', section: 'Electrical phenomena. Direct current',
      theory: [
        'A resistor gives a known resistance to current in order to set the right current or voltage. The higher the resistance, the lower the current.',
        'Main characteristics: nominal value (Ω, kΩ = 10³ Ω, MΩ = 10⁶ Ω), tolerance (e.g. ±10%: a 1 kΩ resistor may be anywhere from 900 Ω to 1.1 kΩ), rated power and temperature coefficient.',
        'Small resistors show their value with colour bands: the first two are digits, the third is the multiplier. 100 Ω = brown, black, brown.',
        'The variable resistor (53, 50 kΩ) has three terminals. The resistance between the ends is fixed, and the wiper divides it into two parts. Used to control current it is called a rheostat, as a voltage divider — a potentiometer.',
      ],
      formulas: ['Ohm\'s law: I = U / R', 'Power: P = I²·R = U·I'],
      qa: [
        ['Why can a resistor burn out?', 'It turns energy into heat at a rate P = I²R. If that exceeds its rating, the resistor overheats.'],
        ['Where are variable resistors used?', 'Volume, brightness and speed controls.'],
      ],
      tasks: [
        'The 100 Ω resistor passes more current than the 1 kΩ one — compare the LEDs\' brightness and the currents.',
        'Move the "53 wiper" slider — the lamp\'s brightness changes.',
      ],
    },
    6: {
      title: 'Series and parallel connection', section: 'Electrical phenomena',
      theory: [
        'In series: the same current flows through every element, the voltages add up and the resistances add up. The larger resistance takes the larger share of the voltage.',
        'If one element in a series circuit breaks, current stops in the whole circuit — that is how a fuse and a security loop work.',
        'In parallel: every element gets the same voltage, the currents add up. More current flows through the smaller resistance. If one element fails, the others keep working — that is how appliances are wired at home.',
      ],
      formulas: ['Series: R = R₁ + R₂, same I, U = U₁ + U₂', 'Parallel: 1/R = 1/R₁ + 1/R₂, same U, I = I₁ + I₂'],
      qa: [
        ['Why does the 6 V lamp glow in circuit 210 while the 2.5 V one barely does?', 'The current is the same, and the voltage splits in proportion to the resistances: the 6 V lamp (higher resistance) takes almost all of it.'],
        ['Why are wall sockets connected in parallel?', 'So every appliance gets the full voltage and works independently of the others.'],
      ],
      tasks: [
        'Lamps in series: compare the currents — they are equal.',
        'Lamps in parallel: each gets the full 3 V, the currents differ — the 2.5 V lamp burns at full brightness.',
        'Lamp and motor in series — both work weaker than in circuit 6.',
      ],
    },
    7: {
      title: 'Conductors and insulators', section: 'Electrical phenomena',
      theory: [
        'Conductors carry current well — they have low resistivity. Copper: 0.017 Ω·mm²/m, used for wires. Nichrome conducts 65 times worse and glows red-hot from current — it is used for heater coils.',
        'Water with salts conducts current (from a few to hundreds of kilohms), so you must not swim in a thunderstorm or put out burning wiring with water. The human body conducts current too.',
        'Insulators (dielectrics) practically do not conduct — their resistance is gigaohms and teraohms. Porcelain, glass, plastic, rubber.',
      ],
      qa: [
        ['Is it dangerous to touch the kit\'s parts?', 'No: 3–6 V is safe. Danger begins at voltages of tens of volts and more.'],
      ],
      history: 'In 1729 the English physicist Stephen Gray tested many materials and divided them into conductors and non-conductors of electricity.',
      tasks: [
        'Tester: put any part between the free studs and check whether it conducts.',
      ],
    },
    10: {
      title: 'Loudspeakers', section: 'Mechanical oscillations and waves. Sound',
      theory: [
        'A loudspeaker turns electrical oscillations into sound. Characteristics: resistance, frequency range, power.',
        'Speaker (20): a voice coil inside a ring magnet is glued to a paper cone. Alternating current pushes the coil, the coil shakes the cone, the cone shakes the air.',
        'People hear 20–20,000 Hz. One speaker cannot cover the whole range, so sound systems use several speakers for different frequencies.',
        'The piezo buzzer (11) is a metal disc with piezo ceramic: under voltage the ceramic bends. It is thin, efficient and loud at high frequencies but poor at low ones. It also works the other way round — as a microphone.',
      ],
      qa: [
        ['Why does direct current produce no sound?', 'The coil just moves once and stays there. Sound is oscillation — it needs alternating current.'],
      ],
      tasks: [
        'Turn on "Speaker sound" and the switch — the music chip plays through the speaker.',
        'Transistor generator: turn on the sound and the switch — you hear a tone.',
      ],
    },
    11: {
      title: 'Microphone', section: 'Mechanical oscillations and waves. Sound',
      theory: [
        'A microphone turns sound oscillations into electrical ones. There are carbon, dynamic, piezoelectric and electrostatic (condenser and electret) microphones.',
        'Microphone 28 is an electret one. It is a capacitor: one plate is fixed, the other is a membrane. Sound changes the distance between them, the capacitance changes — and so does the voltage. The charge of the electret film lasts over 30 years, so the plates need no external voltage.',
        'A dynamic microphone is a speaker in reverse: the membrane moves a coil in a magnetic field, inducing a current in it.',
      ],
      qa: [
        ['Where are electret microphones used?', 'In almost every phone, headset and laptop.'],
      ],
      tasks: [
        'Press "👏 Clap" — the piezo buzzer works as a microphone and disturbs the generator\'s tone.',
        'Build a circuit with microphone 28 and turn on "Real microphone" — the simulator will hear your voice.',
      ],
    },
    12: {
      title: 'Capacitors', section: 'Electrostatics',
      theory: [
        'A capacitor is two plates separated by a thin layer of insulator. It stores electric charge. Characteristics: capacitance, working voltage.',
        'The kit has ceramic (40, 41) and electrolytic (42–44) capacitors. Electrolytic ones must be connected with the right polarity.',
        'Direct current does not flow through a capacitor: it only charges it. Alternating current passes more easily the higher its frequency — a capacitor\'s resistance falls as frequency rises.',
        'Charging and discharging are not instant: charging through a resistor takes about R·C. The bigger the capacitance, the longer it takes and the lower the frequency of a generator built with it.',
      ],
      formulas: ['Parallel: C = C₁ + C₂', 'Series: C = C₁·C₂ / (C₁ + C₂)', 'AC resistance: X = 1 / (2πfC)', 'Charge time: τ = R·C'],
      qa: [
        ['Why does the LED in circuit 216 go out after charging?', 'The capacitor has charged almost to the battery voltage and the current stops. On discharge the current takes another path — through the green LED.'],
        ['What happens to the generator\'s tone if the capacitance grows?', 'The tone gets lower: the capacitor takes longer to charge and the oscillations slow down (circuits 234–236).'],
      ],
      tasks: [
        'Hold button 14: the red LED flashes and goes out — the capacitor has charged. Release it and turn on the switch — the capacitor discharges through the green LED.',
        'Add capacitor 40 in parallel with the piezo buzzer (circuit 234) — the tone gets lower. With 41 — lower still.',
      ],
    },
    14: {
      title: 'Bipolar transistors', section: 'Current in different media. Semiconductor devices',
      theory: [
        'A transistor is a semiconductor device for amplifying, generating and switching signals. A bipolar transistor has three terminals: emitter (E), base (B) and collector (C).',
        'There are NPN (52) and PNP (51) transistors — they differ in the arrangement of the p-n junctions and the direction of the currents.',
        'With voltage only between collector and emitter the transistor is closed. A small base current opens it: a small base current controls a collector current tens or hundreds of times larger.',
        'Two transistors of opposite types can amplify each other in turn — that makes a strong amplifier or, with a capacitor in the feedback, a generator.',
      ],
      formulas: ['Ic ≈ β·Ib (β is the current gain, tens to hundreds)'],
      qa: [
        ['How is a transistor different from a diode?', 'A diode only needs the right polarity to conduct. A transistor also needs base current — so it can be controlled.'],
      ],
      history: 'The first (germanium) transistor was made in December 1947 by John Bardeen, Walter Brattain and William Shockley. It was kept secret for six months and announced on 30 June 1948.',
      tasks: [
        'The rheostat slider sets a tiny base current — and the transistors control the lamp\'s current.',
        'Two transistors and the piezo buzzer form a sound generator.',
      ],
    },
    16: {
      title: 'Radio receivers', section: 'Electromagnetic waves',
      theory: [
        'A radio receiver turns radio waves into sound. Characteristics: frequency range, sensitivity, output power.',
        'Radio waves are electromagnetic waves, like light. Wavelength and frequency are related: λ = 3·10⁸ / f.',
        'FM stations broadcast at 88–108 MHz, AM on long, medium and short waves. The same station may use different frequencies in different cities.',
        'A tuned circuit of the antenna coil (25) and the variable capacitor (54) picks out one station — turning the rotor changes the capacitance and the tuning frequency.',
      ],
      formulas: ['λ = c / f, c = 3·10⁸ m/s'],
      qa: [
        ['What is the wavelength of a 100 MHz station?', 'λ = 3·10⁸ / 10⁸ = 3 m.'],
      ],
      tasks: [
        'AM receiver: turn on the sound and move the "54 tuning" slider — stations at 0.2, 0.5 and 0.8.',
        'FM receiver: turn on the sound and the switch, press T on the chip to seek a station, R to reset.',
      ],
    },
    17: {
      title: 'Photoresistor', section: 'Photoelectric effect. Semiconductor photocells',
      theory: [
        'A photoresistor\'s resistance depends on the light level: in light it drops thousands of times. According to the book: over 20 MΩ in the dark, about 250 Ω in bright light.',
        'The current through a photoresistor grows with light non-linearly, but at constant light it obeys Ohm\'s law.',
        'Construction: a winding track of semiconductor is laid on an insulating plate and covered with clear varnish.',
        'Used in metro turnstiles, security and fire alarms, cameras and automatic street lighting.',
      ],
      qa: [
        ['How do you make a street light that switches on by itself at night?', 'The photoresistor controls a transistor: in the dark its resistance is high and the circuit turns the lamp on.'],
      ],
      tasks: [
        'Build battery 19, photoresistor 16, resistor 30 and LED 17 into one loop. Untick "Light" — the LED goes out.',
      ],
    },
    18: {
      title: 'Integrated circuits', section: 'Current in different media. Semiconductor devices',
      theory: [
        'An integrated circuit is a semiconductor crystal in which transistors, diodes, resistors and capacitors are connected together. It works as an amplifier, generator, memory or converter.',
        '"Micro" refers to the package, not the circuit: inside there may be millions of elements. Packages are plastic, metal or ceramic; in cheap devices the crystal is just covered with a drop of black resin.',
        'In the kit\'s blocks the chip is hidden together with the resistors and capacitors it needs — only the power, input and output studs are left outside.',
      ],
      qa: [
        ['Where can you find chips without a package?', 'In musical greeting cards, LED torches and toys — they are a drop of resin on the board.'],
      ],
      tasks: [
        'Music chip 21 plays a tune.',
        'Alarm chip 22: the sound depends on which inputs are connected.',
        '"Star Wars" chip: the switch and the button give different effects.',
      ],
    },
  } as Record<number, LessonText>,
}

export type LessonText = {
  title: string
  section: string
  theory: string[]
  formulas?: string[]
  qa: [string, string][]
  history?: string
  tasks: string[]
}

export type Dict = typeof en
