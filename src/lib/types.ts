// Tipos compartidos. Todo funciona en el navegador del móvil (sin servidor).

export type GameKey =
  | 'rosco'
  | 'quien-dijo'
  | 'juicio'
  | 'no-te-rias'
  | 'gymkana'
  | 'quien-es'
  | 'mimica'
  | 'desafio';

export interface Player {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  /** Emoji, o "media:<id>" para una imagen guardada en el móvil */
  avatar: string;
  players: Player[];
}

export interface ProgramItem {
  id: string;
  game: GameKey;
  title: string;
  /** Puntos base por acierto / prueba superada */
  points: number;
  /** Duración base (segundos) del temporizador de la prueba */
  seconds: number;
  enabled: boolean;
  done: boolean;
}

export interface EventSettings {
  style: string;
  /** Efectos de sonido activados */
  soundOnTv: boolean;
}

// ---------- Contenido editable ----------

export type RoscoMode = 'empieza' | 'contiene';

export interface RoscoQuestion {
  letter: string;
  mode: RoscoMode;
  definition: string;
  answer: string;
  category?: string;
}

export interface Rosco {
  id: string;
  name: string;
  theme: string;
  difficulty: 1 | 2 | 3;
  questions: RoscoQuestion[];
  createdAt: number;
}

export interface Phrase {
  id: string;
  text: string;
  author: string;
  context: string;
}

export interface Accusation {
  id: string;
  text: string;
}

export interface Video {
  id: string;
  title: string;
  /** media subida al servidor */
  mediaId?: string;
  /** o enlace externo compatible (mp4/webm directo o YouTube/Vimeo embebido) */
  url?: string;
  seconds: number;
  tags: string;
  enabled: boolean;
}

export type GymCategory =
  | 'habilidad'
  | 'velocidad'
  | 'memoria'
  | 'interpretacion'
  | 'ingenio'
  | 'absurdas'
  | 'personalizada';

export interface GymTest {
  id: string;
  name: string;
  category: GymCategory;
  instructions: string;
  materials: string;
  seconds: number;
  difficulty: 1 | 2 | 3;
  points: number;
  solution: string;
  enabled: boolean;
}

export type PhotoKind = 'peque' | 'antigua' | 'recortada' | 'grupo';

export interface Photo {
  id: string;
  mediaId: string;
  kind: PhotoKind;
  who: string;
  year: string;
  age: string;
  anecdote: string;
  hint: string;
}

export interface Word {
  id: string;
  word: string;
  category: string;
  taboo: string[];
  difficulty: 1 | 2 | 3;
}

export type QuizType = 'opciones' | 'estimacion' | 'rapida';

export interface QuizQuestion {
  id: string;
  type: QuizType;
  category: string;
  question: string;
  options: string[];
  /** índice correcto (opciones) */
  correct: number;
  /** respuesta textual (rápida) o numérica (estimación) */
  answer: string;
  unit: string;
}

export interface Content {
  roscos: Rosco[];
  phrases: Phrase[];
  accusations: Accusation[];
  videos: Video[];
  gymTests: GymTest[];
  photos: Photo[];
  words: Word[];
  quiz: QuizQuestion[];
}

export type ContentKind = keyof Content;

// ---------- Aportaciones anónimas ----------

export type ContributionType =
  | 'anecdota'
  | 'frase'
  | 'rosco'
  | 'situacion'
  | 'pregunta'
  | 'acusacion'
  | 'gymkana'
  | 'foto'
  | 'reto';

export interface Contribution {
  id: string;
  type: ContributionType;
  createdAt: number;
  /** Nombre opcional del autor (null = anónimo) */
  author: string | null;
  data: Record<string, string>;
  mediaId?: string;
  status: 'ok' | 'approved' | 'rejected';
  flagged: boolean;
  flagReasons: string[];
  usedAt: number | null;
  usedIn: string | null;
  deleteTokenHash: string;
}


// ---------- Media ----------

export interface MediaMeta {
  id: string;
  kind: 'image' | 'video';
  mime: string;
  size: number;
  name: string;
  createdAt: number;
}

// ---------- Puntuación y cartas ----------

export type ScoreKind = 'game' | 'bonus' | 'penalty' | 'card' | 'tiebreak';

export interface ScoreEntry {
  id: string;
  teamId: string;
  points: number;
  reason: string;
  kind: ScoreKind;
  programItemId: string | null;
  ts: number;
}

export type CardType = 'doble' | 'robo' | 'rebote' | 'revancha' | 'sabotaje' | 'comodin' | 'apuesta';

export interface CardInstance {
  id: string;
  type: CardType;
  used: boolean;
  usedAt: number | null;
}

export interface Effect {
  id: string;
  type: 'doble' | 'apuesta';
  teamId: string;
  programItemId: string | null;
  amount?: number;
}

// ---------- Estado en directo ----------

export interface TimerState {
  /** duración total configurada en ms */
  durationMs: number;
  /** ms restantes cuando está parado */
  remainingMs: number;
  /** timestamp (ms epoch) en el que acaba si está en marcha */
  endsAt: number | null;
  running: boolean;
  label: string;
}

export interface Announcement {
  id: string;
  at: number;
  title: string;
  subtitle: string;
  color: string;
  icon: string;
}

export type FxKind = 'correct' | 'wrong' | 'pass' | 'fanfare' | 'whoosh' | 'drum' | 'card' | 'tick' | 'buzzer';

export type Screen = 'lobby' | 'intro' | 'game' | 'scoreboard' | 'podium' | 'blank';

export interface LiveGame {
  key: GameKey;
  itemId: string;
  // El estado concreto lo define cada módulo de juego
  state: unknown;
}

export interface LiveState {
  screen: Screen;
  programIndex: number | null;
  game: LiveGame | null;
  timer: TimerState;
  announcement: Announcement | null;
  fx: { id: string; kind: FxKind } | null;
  effects: Effect[];
  rev: number;
}

export interface EventDoc {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  settings: EventSettings;
  teams: Team[];
  program: ProgramItem[];
  content: Content;
  scores: ScoreEntry[];
  cards: Record<string, CardInstance[]>;
  live: LiveState;
  media: Record<string, MediaMeta>;
}

/** Datos del evento para las pantallas de configuración */
export type HostEventView = Omit<EventDoc, 'live'>;

export interface TeamScore {
  teamId: string;
  total: number;
}

/** Proyección pública que se dibuja en el escenario (lo que ve la tele): sin respuestas */
export interface PublicLive {
  eventId: string;
  name: string;
  teams: Team[];
  totals: TeamScore[];
  recentScores: ScoreEntry[];
  cards: Record<string, { type: CardType; used: boolean }[]>;
  screen: Screen;
  program: { id: string; game: GameKey; title: string; points: number; seconds: number; done: boolean; enabled: boolean }[];
  programIndex: number | null;
  game: { key: GameKey; itemId: string; view: unknown } | null;
  timer: TimerState;
  announcement: Announcement | null;
  fx: { id: string; kind: FxKind } | null;
  effects: Effect[];
  soundOnTv: boolean;
  rev: number;
  serverNow: number;
}

/** Proyección del presentador: lo público + estado completo del juego + historial */
export interface HostLive extends PublicLive {
  gameState: unknown;
  scores: ScoreEntry[];
  cardsFull: Record<string, CardInstance[]>;
}
