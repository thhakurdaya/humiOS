import type { CandidateRecord } from '../src/types';
import rawCandidates from './candidates.json';

export const TEST_CANDIDATES: CandidateRecord[] = rawCandidates as CandidateRecord[];

export const TEST_CANDIDATE_COUNT = TEST_CANDIDATES.length;
