import { parseArgs } from 'node:util';
import { addCharacter } from './character-ids.js';

try {
    const string = { type: 'string' };
    const { values } = parseArgs({ options: { name: string, lang: string, slug: string } });
    console.log(addCharacter(values));
} catch (error) {
    console.error(error.code === 'EEXIST' ? 'Character allocation locked. Check scripts/character-counter.lock.' : error.message);
    process.exitCode = 1;
}
