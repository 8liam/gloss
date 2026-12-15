import { z } from 'zod';
import { ID_PATTERN } from './ids.config';

export const IdSchema = z.string().regex(ID_PATTERN, 'kebab-case id');
