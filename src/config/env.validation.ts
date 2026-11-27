import { plainToClass } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  MinLength,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsString() NODE_ENV!: string;
  @IsInt() PORT!: number;
  @IsString() DATABASE_URL!: string;
  @IsString() @IsNotEmpty() @MinLength(32) JWT_ACCESS_SECRET!: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToClass(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validated;
}
