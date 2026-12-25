# Znatok

A web version of the «Знаток» electronics kit: a 3D board you build circuits on, a real-time circuit simulator, the original manuals and lessons from the kit's physics book. Interface in Ukrainian and English.

```sh
npm install
npm run dev    # http://localhost:5173
npm test
```

The manual scans are not in the repo (they are copyrighted). For the "Circuits & manual" and "PDF books" tabs, put
the page images in `public/pages/` (`p-01.jpg` … `p-93.jpg`) and the PDFs in `public/books/`
(`znatok-320.pdf`, `znatok-999-book-1.pdf`).

## Ideas and known gaps

- [ ] More circuits: only part of the 320 manual and of book 1 is built in 3D (`src/data/presets.ts`)
- [ ] Lesson 21 of book 1 (digital recorder) and its part 62
- [ ] Figures are traced by their connections, not stud for stud from the drawings
- [ ] Transistor gain is low (β = 80), so the NOT gate's lamp in fig. 20.1 is dim
- [ ] The coil only induces current when the magnet checkbox changes, not from moving a magnet over the board
- [ ] Save, load and share your own circuits (local storage, link in the URL)
- [ ] Undo/redo in the builder
- [ ] Turn new parts about their middle instead of their first stud
- [ ] Try drag and drop on touch screens
- [ ] Deploy to GitHub Pages (the manual scans would have to stay out)
- [ ] "Page N in the manual" links could open the PDF instead of the page images

## Similar projects

- [urfdvw/snap-map](https://github.com/urfdvw/snap-map) ([live](https://urfdvw.github.io/snap-map/)): a 2D drag-and-drop designer for Snap Circuits, a kit that works the same way.
