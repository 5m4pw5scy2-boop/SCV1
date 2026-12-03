import questionsJson from '../data/questions.json';
import historyJson from '../data/historik.json';
import type { History, Question } from './types';

export const BANK = questionsJson as Question[];
export const HISTORY = historyJson as History;
