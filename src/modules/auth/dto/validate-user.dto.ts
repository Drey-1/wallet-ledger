import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CreateUserDto } from './create-user.dto.js';

export class ValidateUserDto extends CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  declare password: string;
}
