# TMU Study Website Implementation Plan

**Goal** — Deliver the first local build using Chapter 1 of Chuyển đổi số trong kinh doanh.

**Architecture** — Static HTML and CSS, a browser module for navigation and interaction, a quiz module for session rules, and a JSON catalog with one file per course.

**Spec** — [SPEC.md](../../../SPEC.md).

- [x] Verify the Chapter 1 extraction against the HTML export. Keep source order and flag ambiguous annotations.
- [x] Test sampling, restoration, grading, and wrong-answer review with Node’s test runner. Implement the quiz module against those cases.
- [x] Build the course shelf, chapter page, quiz, and result. Use a plum accent on a lilac background, strong typographic hierarchy, a wide desktop sidebar, and a stacked mobile layout.
- [x] Serve locally and verify the actual browser flows at desktop and mobile widths. Use additional courses and chapters only as test fixtures.
