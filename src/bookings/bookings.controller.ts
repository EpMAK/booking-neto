import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../common/auth/authenticated-request.interface';
import { AuthGuard } from '../common/guards/auth.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

/** Контроллер собственных бронирований пользователя. */
@Controller('bookings')
@UseGuards(AuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findMine(@Req() request: AuthenticatedRequest) {
    return this.bookingsService.findMine(request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.bookingsService.findOne(id, request.user.id);
  }

  @Post()
  create(@Body() dto: CreateBookingDto, @Req() request: AuthenticatedRequest) {
    return this.bookingsService.create(dto, request.user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.bookingsService.remove(id, request.user.id);
  }
}
