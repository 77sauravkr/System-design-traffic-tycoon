import { load, save } from '../store/storage';
import { answer, type History } from './history';

export const loadHistory = () => load<History>('history', {});
export const record = (id: string, topic: string, correct: boolean) => save('history', answer(loadHistory(), id, topic, correct));
