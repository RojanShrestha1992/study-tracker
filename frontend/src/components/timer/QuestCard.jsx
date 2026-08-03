import { useState } from "react";

const QUOTES = [
  {
    text: "Small steps still move you forward. One focused session can change your whole day.",
    author: "Study rhythm",
  },
  {
    text: "The best way to beat procrastination is to begin with a tiny, visible win.",
    author: "Focus tip",
  },
  {
    text: "Fun fact: short study bursts can help your brain retain information better than cramming.",
    author: "Learning science",
  },
  {
    text: "Consistency beats intensity. A calm 25-minute session still matters.",
    author: "Pomodoro wisdom",
  },
  {
    text: "You don't have to be perfect to make progress. Just start.",
    author: "Study mindset",
  },
  {
    text: "Every minute of focused study is an investment in the person you're becoming.",
    author: "Learning mindset",
  },
  {
    text: "Discipline is choosing what you want most over what you want now.",
    author: "Focus guide",
  },
  {
    text: "The secret of getting ahead is getting started.",
    author: "Mark Twain",
  },
  {
    text: "It always seems impossible until it's done.",
    author: "Nelson Mandela",
  },
  {
    text: "Don't watch the clock; do what it does. Keep going.",
    author: "Sam Levenson",
  },
  {
    text: "Success is the sum of small efforts, repeated day in and day out.",
    author: "Robert Collier",
  },
  {
    text: "The expert in anything was once a beginner.",
    author: "Helen Hayes",
  },
  {
    text: "Focus on the process, not the outcome, and results will follow.",
    author: "Study wisdom",
  },
  {
    text: "A river cuts through rock not because of its power, but because of its persistence.",
    author: "James N. Watkins",
  },
  {
    text: "You don't need more time; you need more focus.",
    author: "Productivity tip",
  },
  {
    text: "Deep work is the superpower of the 21st century.",
    author: "Cal Newport",
  },
  {
    text: "Learning never exhausts the mind.",
    author: "Leonardo da Vinci",
  },
  {
    text: "Fun fact: spaced study sessions build stronger memory than all-nighters.",
    author: "Learning science",
  },
  {
    text: "Fun fact: short, focused study bursts boost recall more than one long cramming marathon.",
    author: "Learning science",
  },
  {
    text: "Fun fact: a short walk after studying helps your brain consolidate what you just learned.",
    author: "Brain science",
  },
  {
    text: "Fun fact: writing notes by hand activates more of your brain than typing them.",
    author: "Brain science",
  },
  {
    text: "Fun fact: your brain focuses best in 25–50 minute windows — perfect for a Pomodoro.",
    author: "Brain science",
  },
  {
    text: "Fun fact: explaining a concept out loud can double how well you understand it.",
    author: "Study science",
  },
  {
    text: "Fun fact: sleep is when your brain files away what you studied, rest is part of studying.",
    author: "Sleep science",
  },
  {
    text: "Fun fact: multitasking can cut productivity by up to 40%, single-tasking wins.",
    author: "Focus science",
  },
];

const STORAGE_KEY = "study-tracker-quote-index";

// Pick a quote that is always different from the one shown on the last load,
// so every page reload reliably shows something fresh.
function pickQuoteForLoad() {
  const previous = Number(window.sessionStorage.getItem(STORAGE_KEY) || -1);

  let index = Math.floor(Math.random() * QUOTES.length);
  while (index === previous && QUOTES.length > 1) {
    index = Math.floor(Math.random() * QUOTES.length);
  }

  window.sessionStorage.setItem(STORAGE_KEY, String(index));

  return QUOTES[index];
}

function MotivationQuoteCard() {
  const [quote] = useState(pickQuoteForLoad);

  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-hero p-5 shadow-warm">
      <div className="mt-4 rounded-2xl bg-surface p-5 text-center shadow-warm">
        <p className="text-3xl leading-none text-primary">“</p>

        <p className="text-sm leading-relaxed text-espresso">{quote?.text}</p>
      </div>
    </div>
  );
}

export default MotivationQuoteCard;
