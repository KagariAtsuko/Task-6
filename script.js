const state = {
  tasks: [
    { id: 1, title: "Update Sprint 1", dueDate: "2026-04-03", completed: false },
    { id: 2, title: "Check Sprint 2", dueDate: "2026-04-06", completed: false }
  ],
  meetings: [],
  nextTaskId: 3,
  timeSelection: {
    hour: "09",
    minute: "05",
    period: "PM"
  }
};

const dom = {
  addTaskForm: document.getElementById("addTaskForm"),
  taskTitle: document.getElementById("taskTitle"),
  taskDate: document.getElementById("taskDate"),
  taskError: document.getElementById("taskError"),
  tasksList: document.getElementById("tasksList"),
  calendarEntries: document.getElementById("calendarEntries"),
  modalOverlay: document.getElementById("modalOverlay"),
  closeModal: document.getElementById("closeModal"),
  meetingForm: document.getElementById("meetingForm"),
  meetingTitle: document.getElementById("meetingTitle"),
  meetingDate: document.getElementById("meetingDate"),
  meetingTime: document.getElementById("meetingTime"),
  meetingAttendees: document.getElementById("meetingAttendees"),
  meetingError: document.getElementById("meetingError"),
  toggleTimePicker: document.getElementById("toggleTimePicker"),
  timePicker: document.getElementById("timePicker"),
  hourOptions: document.getElementById("hourOptions"),
  minuteOptions: document.getElementById("minuteOptions"),
  periodOptions: document.getElementById("periodOptions"),
  selectedHour: document.getElementById("selectedHour"),
  selectedMinute: document.getElementById("selectedMinute"),
  selectedPeriod: document.getElementById("selectedPeriod")
};

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function displayMeetingTitle(taskTitle) {
  const trimmed = taskTitle.trim();
  const withoutPrefix = trimmed.replace(/^(check|update|plan|prepare|review)\s+/i, "");
  return withoutPrefix || trimmed;
}

function format24HourTime(timeObj) {
  const rawHour = Number.parseInt(timeObj.hour, 10);
  let hour24 = rawHour % 12;
  if (timeObj.period === "PM") {
    hour24 += 12;
  }
  return `${String(hour24).padStart(2, "0")}:${timeObj.minute}`;
}

function syncTimeInput() {
  const { hour, minute, period } = state.timeSelection;
  dom.meetingTime.value = `${hour}:${minute} ${period}`;
  dom.selectedHour.textContent = hour;
  dom.selectedMinute.textContent = minute;
  dom.selectedPeriod.textContent = period;
}

function renderTimeOptions() {
  const hours = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));
  const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));
  const periods = ["AM", "PM"];

  dom.hourOptions.innerHTML = hours
    .map(
      (hour) =>
        `<button type="button" class="time-option ${hour === state.timeSelection.hour ? "selected" : ""}" data-type="hour" data-value="${hour}">${hour}</button>`
    )
    .join("");

  dom.minuteOptions.innerHTML = minutes
    .map(
      (minute) =>
        `<button type="button" class="time-option ${minute === state.timeSelection.minute ? "selected" : ""}" data-type="minute" data-value="${minute}">${minute}</button>`
    )
    .join("");

  dom.periodOptions.innerHTML = periods
    .map(
      (period) =>
        `<button type="button" class="time-option ${period === state.timeSelection.period ? "selected" : ""}" data-type="period" data-value="${period}">${period}</button>`
    )
    .join("");

  syncTimeInput();
}

function scrollSelectedTimeIntoView() {
  dom.timePicker.querySelectorAll(".time-option.selected").forEach((option) => {
    option.scrollIntoView({ block: "center" });
  });
}

function showTimePicker() {
  dom.timePicker.classList.remove("hidden");
  scrollSelectedTimeIntoView();
}

function hideTimePicker() {
  dom.timePicker.classList.add("hidden");
}

function openMeetingModal(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  dom.meetingTitle.value = displayMeetingTitle(task.title);
  dom.meetingDate.value = task.dueDate;
  dom.meetingAttendees.value = "";
  dom.meetingError.textContent = "";

  state.timeSelection = { hour: "09", minute: "05", period: "PM" };
  renderTimeOptions();
  hideTimePicker();

  dom.modalOverlay.classList.remove("hidden");
  dom.modalOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  dom.meetingTitle.focus();
}

function closeMeetingModal() {
  dom.modalOverlay.classList.add("hidden");
  dom.modalOverlay.setAttribute("aria-hidden", "true");
  hideTimePicker();
  document.body.classList.remove("modal-open");
}

function renderTasks() {
  if (state.tasks.length === 0) {
    dom.tasksList.innerHTML = "";
    return;
  }

  dom.tasksList.innerHTML = state.tasks
    .map((task) => {
      const doneButton = task.completed
        ? ""
        : `<button type="button" class="btn-done" data-action="done" data-id="${task.id}">Done</button>`;

      return `
        <article class="task-row ${task.completed ? "completed" : ""}">
          <p class="task-text">${escapeHtml(task.title)} — ${task.dueDate}</p>
          <div class="task-actions">
            ${doneButton}
            <button type="button" class="btn-outline" data-action="meeting" data-id="${task.id}">Create Meeting</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCalendar() {
  const entries = [];

  state.tasks
    .filter((task) => task.completed)
    .forEach((task) => {
      entries.push({
        type: "completed",
        text: `✅ Completed Task: ${task.title} (Due: ${task.dueDate})`
      });
    });

  state.meetings.forEach((meeting) => {
    const attendeeText = meeting.attendees ? ` with ${meeting.attendees}` : "";
    entries.push({
      type: "meeting",
      text: `📌 Meeting: ${meeting.title} on ${meeting.date} at ${format24HourTime(meeting.time)}${attendeeText}`
    });
  });

  if (entries.length === 0) {
    dom.calendarEntries.innerHTML = "";
    return;
  }

  dom.calendarEntries.innerHTML = entries
    .map((entry, index) => {
      let radiusClass = "";
      if (entries.length === 1) {
        radiusClass = "single";
      } else if (index === 0) {
        radiusClass = "first";
      } else if (index === entries.length - 1) {
        radiusClass = "last";
      }

      return `<div class="calendar-item ${entry.type} ${radiusClass}">${escapeHtml(entry.text)}</div>`;
    })
    .join("");
}

function attachEvents() {
  dom.addTaskForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = dom.taskTitle.value.trim();
    const dueDate = dom.taskDate.value;

    if (!title || !dueDate) {
      dom.taskError.textContent = "Please enter both task title and due date.";
      return;
    }

    state.tasks.push({
      id: state.nextTaskId,
      title,
      dueDate,
      completed: false
    });
    state.nextTaskId += 1;

    dom.taskError.textContent = "";
    dom.taskTitle.value = "";
    dom.taskDate.value = "";

    renderTasks();
  });

  dom.tasksList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }

    const taskId = Number.parseInt(button.dataset.id, 10);
    if (!Number.isInteger(taskId)) {
      return;
    }

    if (button.dataset.action === "done") {
      const task = state.tasks.find((item) => item.id === taskId);
      if (!task || task.completed) {
        return;
      }

      task.completed = true;
      renderTasks();
      renderCalendar();
      return;
    }

    if (button.dataset.action === "meeting") {
      openMeetingModal(taskId);
    }
  });

  dom.closeModal.addEventListener("click", closeMeetingModal);

  dom.modalOverlay.addEventListener("click", (event) => {
    if (event.target === dom.modalOverlay) {
      closeMeetingModal();
    }
  });

  dom.toggleTimePicker.addEventListener("click", (event) => {
    event.stopPropagation();
    if (dom.timePicker.classList.contains("hidden")) {
      showTimePicker();
    } else {
      hideTimePicker();
    }
  });

  dom.meetingTime.addEventListener("click", (event) => {
    event.stopPropagation();
    showTimePicker();
  });

  dom.timePicker.addEventListener("click", (event) => {
    event.stopPropagation();
    const option = event.target.closest(".time-option");
    if (!option) {
      return;
    }

    const type = option.dataset.type;
    const value = option.dataset.value;

    if (!type || !value) {
      return;
    }

    state.timeSelection[type] = value;
    renderTimeOptions();
  });

  document.addEventListener("click", (event) => {
    const clickInsideTimePicker =
      dom.timePicker.contains(event.target) ||
      dom.toggleTimePicker.contains(event.target) ||
      dom.meetingTime.contains(event.target);

    if (!clickInsideTimePicker) {
      hideTimePicker();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (!dom.timePicker.classList.contains("hidden")) {
      hideTimePicker();
      return;
    }

    if (!dom.modalOverlay.classList.contains("hidden")) {
      closeMeetingModal();
    }
  });

  dom.meetingForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = dom.meetingTitle.value.trim();
    const date = dom.meetingDate.value;
    const attendees = dom.meetingAttendees.value.trim();

    if (!title || !date) {
      dom.meetingError.textContent = "Please enter meeting title and date.";
      return;
    }

    state.meetings.push({
      id: Date.now(),
      title,
      date,
      time: { ...state.timeSelection },
      attendees
    });

    dom.meetingError.textContent = "";
    closeMeetingModal();
    renderCalendar();
  });
}

function init() {
  renderTimeOptions();
  renderTasks();
  renderCalendar();
  attachEvents();
}

init();
