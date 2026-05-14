// ============================================================
//  Classroom Allocation System — JavaScript (converted from C++)
// ============================================================

const App = (() => {

  // ── State ──────────────────────────────────────────────────
  let state = {
    step: 'courseCount',   // courseCount | courseInfo | sectionInfo | roomConfig | results
    courseCount: 0,
    courses: [],           // { name, hasLab }
    currentCourseIdx: 0,
    currentSectionIdx: 0,
    sections: [],          // { course, secNo, students, durationMin }
    roomCapacity: 60,
    hoursPerDay: 8,
  };

  // ── Core allocation algorithm ──────────────────────────────
  function runAllocation() {
    const { sections, roomCapacity, hoursPerDay } = state;
    const minutesPerRoom = hoursPerDay * 60;

    const unassignable = [];
    const toPack = [];

    sections.forEach(sec => {
      if (sec.students > roomCapacity)
        unassignable.push(`${sec.course}-${sec.secNo}`);
      else
        toPack.push({ ...sec });
    });

    // Sort by duration descending (longest first — greedy bin-pack)
    toPack.sort((a, b) => b.durationMin - a.durationMin);

    const rooms = [];

    toPack.forEach(sec => {
      let placed = false;
      for (const room of rooms) {
        if (room.remainingMinutes >= sec.durationMin) {
          room.assignments.push({ label: `${sec.course}-${sec.secNo}`, duration: sec.durationMin });
          room.remainingMinutes -= sec.durationMin;
          placed = true;
          break;
        }
      }
      if (!placed) {
        rooms.push({
          id: rooms.length + 1,
          capacity: roomCapacity,
          remainingMinutes: minutesPerRoom - sec.durationMin,
          assignments: [{ label: `${sec.course}-${sec.secNo}`, duration: sec.durationMin }],
        });
      }
    });

    return { rooms, unassignable };
  }

  // ── Recommendation engine ─────────────────────────────────
  function buildRecommendations() {
    const { sections, roomCapacity } = state;
    const recommendations = [];

    // Group by course
    const byCourse = {};
    sections.forEach(sec => {
      if (!byCourse[sec.course]) byCourse[sec.course] = [];
      byCourse[sec.course].push(sec);
    });

    // RECOMMENDATION 1: Merge sections
    Object.entries(byCourse).forEach(([courseName, secs]) => {
      const n = secs.length;
      if (n < 2) return;
      const used = new Array(n).fill(false);

      for (let i = 0; i < n; i++) {
        if (used[i] || secs[i].students > roomCapacity) continue;
        const group = [i];
        let total = secs[i].students;

        for (let j = i + 1; j < n; j++) {
          if (used[j] || secs[j].students > roomCapacity) continue;
          if (total + secs[j].students <= roomCapacity) {
            group.push(j);
            total += secs[j].students;
          }
        }

        if (group.length > 1) {
          group.forEach(idx => { used[idx] = true; });
          recommendations.push({
            type: 'merge',
            course: courseName,
            sections: group.map(idx => ({ secNo: secs[idx].secNo, students: secs[idx].students })),
            combinedStudents: total,
            roomsSaved: group.length - 1,
          });
        }
      }
    });

    // RECOMMENDATION 2: Transfer students from over-capacity sections
    Object.entries(byCourse).forEach(([courseName, secs]) => {
      const n = secs.length;
      if (n < 2) return;
      const studentCount = secs.map(s => s.students);

      for (let i = 0; i < n; i++) {
        if (studentCount[i] <= roomCapacity) continue;

        const transfers = [];
        let excess = studentCount[i] - roomCapacity;
        const origExcess = excess;

        for (let j = 0; j < n && excess > 0; j++) {
          if (i === j) continue;
          const space = roomCapacity - studentCount[j];
          if (space <= 0) continue;
          const canMove = Math.min(excess, space);
          transfers.push({ toSecNo: secs[j].secNo, canMove, currentStudents: studentCount[j], space });
          studentCount[i] -= canMove;
          studentCount[j] += canMove;
          excess -= canMove;
        }

        recommendations.push({
          type: 'transfer',
          course: courseName,
          fromSecNo: secs[i].secNo,
          originalStudents: secs[i].students,
          excess: origExcess,
          transfers,
          remaining: excess,
        });
      }
    });

    return recommendations;
  }

  // ── UI Helpers ─────────────────────────────────────────────
  function getEl(id) { return document.getElementById(id); }

  function showStep(stepId) {
    document.querySelectorAll('.step').forEach(el => el.classList.remove('active'));
    const el = getEl(stepId);
    if (el) { el.classList.add('active'); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  function setError(inputEl, msg) {
    const wrapper = inputEl.closest('.input-group');
    const errEl = wrapper ? wrapper.querySelector('.error-msg') : null;
    if (errEl) errEl.textContent = msg;
    inputEl.classList.add('input-error');
  }

  function clearError(inputEl) {
    const wrapper = inputEl.closest('.input-group');
    const errEl = wrapper ? wrapper.querySelector('.error-msg') : null;
    if (errEl) errEl.textContent = '';
    inputEl.classList.remove('input-error');
  }

  function updateProgress() {
    const steps = ['courseCount', 'courseInfo', 'sectionInfo', 'roomConfig', 'results'];
    const idx = steps.indexOf(state.step);
    const pct = Math.round(((idx) / (steps.length - 1)) * 100);
    const bar = getEl('progress-bar');
    const label = getEl('progress-label');
    if (bar) bar.style.width = pct + '%';
    if (label) label.textContent = pct + '%';
  }

  // ── STEP 1: Course Count ───────────────────────────────────
  function initStep1() {
    state.step = 'courseCount';
    updateProgress();
    showStep('step-course-count');
    const inp = getEl('input-course-count');
    if (inp) inp.focus();
  }

  function submitCourseCount() {
    const inp = getEl('input-course-count');
    const val = parseInt(inp.value, 10);
    if (isNaN(val) || val < 1 || val > 1000) {
      setError(inp, 'Please enter a number between 1 and 1000.');
      return;
    }
    clearError(inp);
    state.courseCount = val;
    state.courses = [];
    state.currentCourseIdx = 0;
    initStep2();
  }

  // ── STEP 2: Course Info ────────────────────────────────────
  function initStep2() {
    state.step = 'courseInfo';
    updateProgress();
    const idx = state.currentCourseIdx;
    getEl('course-info-heading').textContent = `Course ${idx + 1} of ${state.courseCount}`;
    getEl('input-course-name').value = '';
    getEl('lab-yes').checked = false;
    getEl('lab-no').checked = true;
    getEl('input-course-name').focus();
    showStep('step-course-info');
  }

  function submitCourseInfo() {
    const nameInp = getEl('input-course-name');
    const name = nameInp.value.trim();
    if (!name) { setError(nameInp, 'Course name cannot be empty.'); return; }
    clearError(nameInp);

    const hasLab = getEl('lab-yes').checked;
    state.courses.push({ name, hasLab });
    state.currentCourseIdx++;

    if (state.currentCourseIdx < state.courseCount) {
      initStep2();
    } else {
      state.currentCourseIdx = 0;
      state.sections = [];
      state.currentSectionIdx = 0;
      initStep3();
    }
  }

  // ── STEP 3: Section Info ───────────────────────────────────
  function initStep3() {
    state.step = 'sectionInfo';
    updateProgress();
    renderSectionForm();
    showStep('step-section-info');
  }

  function renderSectionForm() {
    const container = getEl('section-forms-container');
    container.innerHTML = '';

    state.courses.forEach((course, ci) => {
      const card = document.createElement('div');
      card.className = 'course-card';
      card.id = `course-card-${ci}`;
      card.innerHTML = `
        <div class="course-card-header">
          <span class="course-card-name">${escHtml(course.name)}</span>
          <span class="course-badge">${course.hasLab ? 'Lab (180 min)' : 'Theory (90 min)'}</span>
        </div>
        <div class="input-group">
          <label for="sec-count-${ci}">Number of sections</label>
          <input type="number" id="sec-count-${ci}" class="text-input" min="0" max="1000" value="1" placeholder="0">
          <span class="error-msg"></span>
        </div>
        <div id="sec-details-${ci}" class="sec-details-grid"></div>
      `;
      container.appendChild(card);

      const secCountInp = getEl(`sec-count-${ci}`);
      secCountInp.addEventListener('input', () => renderSectionInputs(ci));
      renderSectionInputs(ci);
    });
  }

  function renderSectionInputs(ci) {
    const course = state.courses[ci];
    const countInp = getEl(`sec-count-${ci}`);
    const count = parseInt(countInp.value, 10);
    const grid = getEl(`sec-details-${ci}`);
    grid.innerHTML = '';

    if (isNaN(count) || count <= 0) return;

    for (let s = 1; s <= count; s++) {
      const div = document.createElement('div');
      div.className = 'input-group sec-input-item';
      div.innerHTML = `
        <label for="students-${ci}-${s}">Section ${s} — students</label>
        <input type="number" id="students-${ci}-${s}" class="text-input" min="1" max="10000" placeholder="e.g. 45">
        <span class="error-msg"></span>
      `;
      grid.appendChild(div);
    }
  }

  function submitSectionInfo() {
    let valid = true;
    state.sections = [];

    for (let ci = 0; ci < state.courses.length; ci++) {
      const course = state.courses[ci];
      const countInp = getEl(`sec-count-${ci}`);
      const count = parseInt(countInp.value, 10);

      if (isNaN(count) || count < 0 || count > 1000) {
        setError(countInp, 'Enter a valid section count (0–1000).');
        valid = false;
        continue;
      } else clearError(countInp);

      for (let s = 1; s <= count; s++) {
        const stuInp = getEl(`students-${ci}-${s}`);
        const stuVal = parseInt(stuInp.value, 10);
        if (isNaN(stuVal) || stuVal < 1 || stuVal > 10000) {
          setError(stuInp, 'Enter 1–10000 students.');
          valid = false;
        } else {
          clearError(stuInp);
          state.sections.push({
            course: course.name,
            secNo: s,
            students: stuVal,
            durationMin: course.hasLab ? 180 : 90,
          });
        }
      }
    }

    if (!valid) return;

    if (state.sections.length === 0) {
      alert('No sections were entered. Please add at least one section.');
      return;
    }

    initStep4();
  }

  // ── STEP 4: Room Config ────────────────────────────────────
  function initStep4() {
    state.step = 'roomConfig';
    updateProgress();
    getEl('input-capacity').value = 60;
    getEl('input-hours').value = 8;
    showStep('step-room-config');
  }

  function submitRoomConfig() {
    const capInp = getEl('input-capacity');
    const hrInp = getEl('input-hours');
    const cap = parseInt(capInp.value, 10);
    const hrs = parseInt(hrInp.value, 10);
    let valid = true;

    if (isNaN(cap) || cap < 1) { setError(capInp, 'Minimum capacity is 1.'); valid = false; }
    else clearError(capInp);

    if (isNaN(hrs) || hrs < 1) { setError(hrInp, 'Minimum 1 working hour.'); valid = false; }
    else clearError(hrInp);

    if (!valid) return;

    state.roomCapacity = cap;
    state.hoursPerDay = hrs;
    initStep5();
  }

  // ── STEP 5: Results ────────────────────────────────────────
  function initStep5() {
    state.step = 'results';
    updateProgress();
    const { rooms, unassignable } = runAllocation();
    const recommendations = buildRecommendations();
    renderResults(rooms, unassignable, recommendations);
    showStep('step-results');
  }

  function renderResults(rooms, unassignable, recommendations) {
    // Summary cards
    getEl('stat-rooms').textContent = rooms.length;
    getEl('stat-sections').textContent = state.sections.length;
    getEl('stat-unassignable').textContent = unassignable.length;
    getEl('stat-capacity').textContent = state.roomCapacity;

    // Rooms list
    const roomsList = getEl('rooms-list');
    roomsList.innerHTML = '';
    rooms.forEach(room => {
      const usedMin = (state.hoursPerDay * 60) - room.remainingMinutes;
      const usagePct = Math.round((usedMin / (state.hoursPerDay * 60)) * 100);
      const card = document.createElement('div');
      card.className = 'room-card';
      card.innerHTML = `
        <div class="room-card-header">
          <span class="room-title">Room ${room.id}</span>
          <span class="room-usage-badge">${usagePct}% used</span>
        </div>
        <div class="usage-bar-bg"><div class="usage-bar-fill" style="width:${usagePct}%"></div></div>
        <ul class="assignment-list">
          ${room.assignments.map(a => `<li><span class="sec-label">${escHtml(a.label)}</span><span class="sec-dur">${a.duration} min</span></li>`).join('')}
        </ul>
        <div class="room-remaining">Remaining: ${room.remainingMinutes} min</div>
      `;
      roomsList.appendChild(card);
    });

    // Unassignable
    const unassignSection = getEl('unassignable-section');
    if (unassignable.length > 0) {
      unassignSection.style.display = '';
      getEl('unassignable-list').innerHTML = unassignable.map(u =>
        `<li class="unassignable-item">${escHtml(u)}</li>`
      ).join('');
    } else {
      unassignSection.style.display = 'none';
    }

    // Recommendations
    const recList = getEl('recommendations-list');
    recList.innerHTML = '';
    if (recommendations.length === 0) {
      recList.innerHTML = '<p class="no-rec">No merge or transfer recommendations at this time.</p>';
    } else {
      recommendations.forEach(rec => {
        const card = document.createElement('div');
        card.className = `rec-card rec-${rec.type}`;
        if (rec.type === 'merge') {
          card.innerHTML = `
            <div class="rec-header">
              <span class="rec-badge rec-badge-merge">MERGE</span>
              <span class="rec-course">${escHtml(rec.course)}</span>
            </div>
            <p class="rec-desc">These sections can be merged into <strong>1 room</strong> (combined <strong>${rec.combinedStudents}</strong> students, capacity ${state.roomCapacity}):</p>
            <ul class="rec-items">
              ${rec.sections.map(s => `<li>Section ${s.secNo} — ${s.students} students</li>`).join('')}
            </ul>
            <div class="rec-saving">💡 Saves ${rec.roomsSaved} room(s)</div>
          `;
        } else {
          card.innerHTML = `
            <div class="rec-header">
              <span class="rec-badge rec-badge-transfer">TRANSFER</span>
              <span class="rec-course">${escHtml(rec.course)}</span>
            </div>
            <p class="rec-desc">Section <strong>${rec.fromSecNo}</strong> has <strong>${rec.originalStudents}</strong> students — exceeds capacity by <strong>${rec.excess}</strong>.</p>
            <ul class="rec-items">
              ${rec.transfers.map(t => `<li>Move <strong>${t.canMove}</strong> student(s) → Section ${t.toSecNo} (currently ${t.currentStudents}, ${t.space} free seat(s))</li>`).join('')}
            </ul>
            ${rec.remaining > 0 ? `<div class="rec-warning">⚠️ ${rec.remaining} student(s) cannot be accommodated — consider opening a new section.</div>` : ''}
          `;
        }
        recList.appendChild(card);
      });
    }
  }

  // ── Utility ────────────────────────────────────────────────
  function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function restart() {
    state = {
      step: 'courseCount', courseCount: 0, courses: [],
      currentCourseIdx: 0, currentSectionIdx: 0, sections: [],
      roomCapacity: 60, hoursPerDay: 8,
    };
    initStep1();
  }

  // ── Enter-key support ──────────────────────────────────────
  function bindEnter(inputId, handler) {
    const el = getEl(inputId);
    if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') handler(); });
  }

  // ── Init ───────────────────────────────────────────────────
  function init() {
    // Button bindings
    getEl('btn-course-count').addEventListener('click', submitCourseCount);
    getEl('btn-course-info').addEventListener('click', submitCourseInfo);
    getEl('btn-section-info').addEventListener('click', submitSectionInfo);
    getEl('btn-room-config').addEventListener('click', submitRoomConfig);
    getEl('btn-restart').addEventListener('click', restart);

    // Enter key
    bindEnter('input-course-count', submitCourseCount);
    bindEnter('input-course-name', submitCourseInfo);

    initStep1();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);
