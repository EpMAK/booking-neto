import { IsNotEmpty, IsString } from 'class-validator';

/** DTO входа пользователя. */
export class LoginDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
