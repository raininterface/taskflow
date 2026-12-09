import type { Db } from '../db/client.js';
import type { Config } from '../config/index.js';
import type { Clock } from '../clock.js';

export interface Deps { db: Db; config: Config; clock: Clock }
