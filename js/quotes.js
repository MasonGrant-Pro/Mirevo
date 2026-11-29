// Add your own quotes here: { text, author }
export const QUOTES = [
  { text: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  { text: 'Lost time is never found again.', author: 'Benjamin Franklin' },
  { text: 'The best way out is always through.', author: 'Robert Frost' },
  { text: 'Waste no more time arguing what a good man should be. Be one.', author: 'Marcus Aurelius' },
  { text: 'The impediment to action advances action. What stands in the way becomes the way.', author: 'Marcus Aurelius' },
  { text: 'While we are postponing, life speeds by.', author: 'Seneca' },
  { text: 'We suffer more often in imagination than in reality.', author: 'Seneca' },
  { text: 'It is not that we have a short time to live, but that we waste a lot of it.', author: 'Seneca' },
  { text: 'The unexamined life is not worth living.', author: 'Socrates' },
  { text: 'The journey of a thousand miles begins with one step.', author: 'Lao Tzu' },
  { text: 'Knowing others is intelligence; knowing yourself is true wisdom.', author: 'Lao Tzu' },
  { text: 'Hope is a good breakfast, but it is a bad supper.', author: 'Francis Bacon' },
  { text: 'Not everything that is faced can be changed, but nothing can be changed until it is faced.', author: 'James Baldwin' },
  { text: 'Ever tried. Ever failed. No matter. Try again. Fail again. Fail better.', author: 'Samuel Beckett' },
  { text: 'Fall seven times, stand up eight.', author: 'Japanese proverb' },
  { text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Proverb' },
  { text: 'If you want to go fast, go alone. If you want to go far, go together.', author: 'Proverb' },
  { text: "You miss 100% of the shots you don't take.", author: 'Wayne Gretzky' },
  { text: 'Plans are worthless, but planning is everything.', author: 'Dwight D. Eisenhower' },
  { text: 'Price is what you pay. Value is what you get.', author: 'Warren Buffett' },
  { text: 'Be fearful when others are greedy and greedy when others are fearful.', author: 'Warren Buffett' },
  { text: "Someone's sitting in the shade today because someone planted a tree a long time ago.", author: 'Warren Buffett' },
  { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  { text: 'Real artists ship.', author: 'Steve Jobs' },
  { text: 'Stay hungry. Stay foolish.', author: 'The Whole Earth Catalog' },
  { text: 'Make something people want.', author: 'Paul Graham' },
  { text: "Do things that don't scale.", author: 'Paul Graham' },
  { text: 'Premature optimization is the root of all evil.', author: 'Donald Knuth' },
  { text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds' },
  { text: 'Not all those who wander are lost.', author: 'J.R.R. Tolkien' },
  { text: 'All we have to decide is what to do with the time that is given us.', author: 'J.R.R. Tolkien' },
  { text: 'I am not a product of my circumstances. I am a product of my decisions.', author: 'Stephen Covey' },
];

// Same quote all day, a different one tomorrow.
export function quoteIndexForToday(offset = 0) {
  const now = new Date();
  const day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000) + now.getFullYear() * 366;
  return (day + offset) % QUOTES.length;
}
