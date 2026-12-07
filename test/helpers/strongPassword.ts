import * as crypto from 'crypto';

export function generateStrongPassword(): string {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const specials = '!@#$%^&*()_+-=[]{}|;:,.<>?';

    const passwordChars = [
        uppercase[crypto.randomInt(uppercase.length)],
        lowercase[crypto.randomInt(lowercase.length)],
        numbers[crypto.randomInt(numbers.length)],
        specials[crypto.randomInt(specials.length)],
    ];

    const allChars = uppercase + lowercase + numbers + specials;
    for (let i = passwordChars.length; i < 12; i++) {
        const randomIndex = crypto.randomInt(allChars.length);
        passwordChars.push(allChars[randomIndex]);
    }

    let index = passwordChars.length, replacer, temp
    while(--index > 0) {
        replacer = Math.floor(crypto.randomInt(index + 1))
        temp = passwordChars[replacer]
        passwordChars[replacer] = passwordChars[index]
        passwordChars[index] = temp
    }

    return passwordChars.join('');
}