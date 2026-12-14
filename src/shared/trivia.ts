// Open Trivia DB's categories (https://opentdb.com/api_category.php), for the quick-quiz popup and the game title.
export const TRIVIA_CATEGORIES: { id: number; name: string }[] = [
  { id: 9, name: "General Knowledge" },
  { id: 10, name: "Books" },
  { id: 11, name: "Film" },
  { id: 12, name: "Music" },
  { id: 13, name: "Musicals & Theatres" },
  { id: 14, name: "Television" },
  { id: 15, name: "Video Games" },
  { id: 16, name: "Board Games" },
  { id: 17, name: "Science & Nature" },
  { id: 18, name: "Computers" },
  { id: 19, name: "Mathematics" },
  { id: 20, name: "Mythology" },
  { id: 21, name: "Sports" },
  { id: 22, name: "Geography" },
  { id: 23, name: "History" },
  { id: 24, name: "Politics" },
  { id: 25, name: "Art" },
  { id: 26, name: "Celebrities" },
  { id: 27, name: "Animals" },
  { id: 28, name: "Vehicles" },
  { id: 29, name: "Comics" },
  { id: 30, name: "Gadgets" },
  { id: 31, name: "Japanese Anime & Manga" },
  { id: 32, name: "Cartoon & Animations" },
];

export const TRIVIA_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type TriviaDifficulty = (typeof TRIVIA_DIFFICULTIES)[number];

// What a correct answer scores per difficulty, when the questions come in mixed difficulties ("Any").
export type DifficultyPoints = Record<TriviaDifficulty, number>;
export const DEFAULT_DIFFICULTY_POINTS: DifficultyPoints = { easy: 500, medium: 750, hard: 1000 };
export const POINTS_STEP = 50;
export const MAX_POINTS = 1000;
