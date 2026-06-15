import { PartialType } from '@nestjs/mapped-types';
import { CreateWorkshopDto } from './create-workshop.dto';

/** DTO частичного обновления мастер-класса. */
export class UpdateWorkshopDto extends PartialType(CreateWorkshopDto) {}
