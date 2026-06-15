import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';
import { IsFutureDate } from '../../common/validators/is-future-date.validator';

/** DTO создания мастер-класса администратором. */
export class CreateWorkshopDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsFutureDate({ message: 'Дата начала должна быть в будущем.' })
  startsAt: string;

  @IsInt()
  @Min(1)
  capacity: number;
}
