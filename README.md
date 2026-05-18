# 🏫 Classroom Allocation System

A fully client-side web application that automates classroom scheduling and room allocation for academic institutions. Originally written in C++, rebuilt as a modern, interactive web app using vanilla HTML, CSS, and JavaScript — no frameworks, no dependencies, no server required.

---

## 📌 Overview

Managing classroom schedules manually is error-prone and time-consuming. This tool takes your course and section data, applies a **greedy bin-packing algorithm**, and instantly tells you:

- How many rooms you need
- Which sections go in which room
- Which sections cannot be accommodated (over-capacity)
- Smart recommendations for **merging** or **transferring** students across sections

---

## ✨ Features

- ✅ Step-by-step guided input (4-step wizard UI)
- ✅ Supports both **Theory** (90 min) and **Lab** (180 min) courses
- ✅ Greedy bin-packing for optimal room usage
- ✅ Detects **over-capacity** sections automatically
- ✅ **Merge recommendations** — suggests combining sections that fit in one room
- ✅ **Transfer recommendations** — suggests moving students to reduce overcrowding
- ✅ Configurable room capacity and working hours
- ✅ Live progress bar across steps
- ✅ Full input validation with inline error messages
- ✅ Enter-key support for keyboard navigation
- ✅ Fully responsive — works on mobile and desktop
- ✅ Zero dependencies — pure HTML, CSS, JavaScript

---

## 🗂️ Project Structure

```
classroom-allocation-system/
│
├── index.html       # Main HTML — 5-step wizard UI with semantic structure
├── style.css        # All styling — CSS Grid, Flexbox, CSS Variables, animations
├── app.js           # All logic — allocation algorithm, recommendations, UI control
└── README.md        # This file
```

---

## 🧠 Algorithm

### Room Allocation — Greedy Bin Packing

1. Sections are sorted by **duration (descending)** — longer classes (labs) go first
2. Each section is placed into the **first room** that has enough remaining time
3. If no room fits, a **new room** is opened
4. Sections exceeding room capacity are marked **unassignable**

### Merge Recommendation

- Groups sections of the same course whose **combined student count ≤ room capacity**
- Reports how many rooms would be saved by merging

### Transfer Recommendation

- Identifies over-capacity sections and calculates how many students can be moved to other sections of the same course
- Warns if excess students cannot be accommodated anywhere

---

## 🖥️ Tech Stack

| Layer   | Technology                        |
| ------- | --------------------------------- |
| Markup  | HTML5 (semantic, class/id-driven) |
| Styling | CSS3 (Grid, Flexbox, Variables)   |
| Logic   | Vanilla JavaScript (ES6+)         |
| Fonts   | Google Fonts (Barlow, Space Mono) |
| Icons   | Inline SVG                        |
| Backend | None — 100% client-side           |

---

## 📐 CSS Architecture

- **CSS Custom Properties** for the entire color system and spacing
- **CSS Grid** for: results summary stats, rooms list, section input grid, config inputs
- **Flexbox** for: header, nav, button groups, radio toggles, room cards, assignment rows
- **Keyframe animation** (`stepIn`) for smooth step transitions
- **Responsive breakpoints** at `700px`, `600px`, `500px`

---

## 📷 UI Steps

| Step | Description                                                       |
| ---- | ----------------------------------------------------------------- |
| 01   | Enter the total number of courses                                 |
| 02   | For each course: name + lab/theory type                           |
| 03   | For each course: number of sections + students per section        |
| 04   | Room capacity + working hours per day                             |
| —    | Results: room assignments, unassignable sections, recommendations |

---

language: **HTML + CSS + JavaScript**

---

## 🚀 Live Demo

🔗 [View Live App](#) ← *https://classroom-allocation-system.vercel.app/*

## 👤 Author

**Istiak Hasan Masfi**

- GitHub: https://github.com/Istiak-Hasan-Masfi

---
