
import { franc } from 'franc';

const LANGUAGE_NAMES = {
    eng: 'English',
    rus: 'Russian',
    spa: 'Spanish',
    fra: 'French',
    deu: 'German',
    ukr: 'Ukrainian',
    pol: 'Polish',
    ita: 'Italian',
    por: 'Portuguese',
    hye: 'Armenian',
    nld: 'Dutch',
    tur: 'Turkish',
    jpn: 'Japanese',
    cmn: 'Chinese',
    kor: 'Korean'
};

export function detectResponseLanguage(answers) {
    const text = Object.values(answers)
        .filter(value => typeof value === 'string')
        .join(' ')
        .trim();

    if (text.length < 20) {
        return 'English';
    }

    const detectedCode = franc(text, {
        minLength: 20
    });

    return LANGUAGE_NAMES[detectedCode] || 'English';
}
