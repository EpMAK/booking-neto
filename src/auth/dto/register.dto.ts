import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

/** DTO публичной регистрации пользователя. */
export class RegisterDto {
  @IsString()
  @MinLength(3)
  username: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @MinLength(8)
  password: string;
}
