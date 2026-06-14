# Internship Tracker

A polished internship application tracker built with **HTML, CSS, and JavaScript**.

## Overview

I designed and developed this tool during my own internship search to stay on top of applications across different companies and recruitment stages. It persists data in the browser using local storage, so your applications are there every time you open it.

## Features

- Add internship applications with company, role, date applied, status, optional deadline, and notes
- 8 recruitment stages — Watchlist, Applied, Online Assessment, Interview, Assessment Centre, Offer, Rejected, Withdrawn
- View applications as modern cards with status badges and days-since-applied tracking
- Deadline warnings — cards highlight when a deadline is within 7 days or overdue
- Dashboard with 5 live stats — total, active pipeline, interviews, offers, rejected
- Insights bar — most recent application, top status, offer conversion rate
- Inline status updates directly from each card
- Edit any application — click Edit on a card to update all fields
- Search by company, role, or notes
- Filter by status
- Sort by newest, oldest, company name, status, or deadline
- Duplicate detection on submission
- Export all applications to CSV (includes deadline and notes columns)
- Clear All with confirmation
- Delete individual applications with confirmation
- Keyboard shortcut: Ctrl + Enter (or Cmd + Enter on Mac) to submit the form
- Persistent storage — nothing is sent to a server
- Fully responsive — works on mobile, tablet, and desktop

## Technologies Used

- HTML5
- CSS3
- JavaScript (ES6)
- Browser Local Storage API

## Getting Started

No installation required.

1. Download or clone the repository
2. Open `index.html` in any modern browser
3. Start adding applications

To share it publicly, push to GitHub and enable **GitHub Pages** under Settings → Pages → Deploy from branch `main`.

## Project Structure

```
internship-tracker/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Future Improvements

- Edit all fields in a modal (currently uses form-based editing)
- Import applications from CSV
- Kanban board view with drag-and-drop columns
- Application trend charts over time
- Dark/light mode toggle

## Recruiter-Friendly Project Summary

> I designed and developed a web-based Internship Application Tracker using HTML, CSS, and JavaScript. The application allows users to record and edit internship applications, update progress across recruitment stages, set deadlines with visual warnings, search and filter records, and export data to CSV. All data is persisted using browser local storage with no backend required. The project strengthened my understanding of front-end development, DOM manipulation, state management, and user-focused interface design.

## How to Run

1. Download or clone the repository.
2. Open `index.html` in your browser.
3. Start tracking your applications.
