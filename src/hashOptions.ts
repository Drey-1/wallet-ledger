import { randomBytes } from 'crypto';
import { IArgon2Options } from 'hash-wasm';

export function hashOptions(password: string): IArgon2Options {
  return {
    password,
    salt: randomBytes(16).toString('hex'),
    memorySize: 65536,
    iterations: 3,
    parallelism: 1,
    hashLength: 32,
    outputType: 'encoded',
  };
}
