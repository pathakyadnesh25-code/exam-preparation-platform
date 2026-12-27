# Exam Preparation Platform

An independent online examination-preparation product, separate from EDUVORA.

## Current frontend milestone

The repository currently contains a responsive JEE Main-focused landing experience with:

- PYQ library introduction and question-finder UI preview
- Physics, Chemistry and Mathematics formula-library previews
- Four mock-test formats: full-length, four-chapter, half-syllabus and chapter-wise
- Performance-insights concept preview
- Responsive desktop, tablet and mobile layouts
- Accessible navigation and interactive frontend previews

## Run locally

This is a static frontend at this stage. Open `index.html` in a browser, or use a local static server such as VS Code Live Server.

## Important implementation status

- No Supabase connection is configured yet.
- No real student authentication, payment processing, question bank or test submission is active.
- Illustrative charts and interface elements are clearly labelled as previews, not real student results.
- The official JEE Main exam pattern must be checked against the applicable NTA information bulletin before the live test engine is implemented.

## Planned next milestones

1. Finalise the business brand and visual identity.
2. Complete and test all frontend pages and responsive states.
3. Design the Supabase PostgreSQL schema, authentication and Row Level Security.
4. Connect verified PYQs, formula content and test configurations.
5. Implement the timed test engine, scoring, analytics and recommendations.
6. Integrate payments only after secure server-side verification is ready.

## Technology direction

- HTML, CSS and vanilla JavaScript for the initial frontend
- Supabase (PostgreSQL, Auth and Edge Functions) for the backend phase
- GitHub for source control and collaboration
