import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CancelReservationDto } from './dto/cancel-reservation.dto';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsService } from './reservations.service';
import {
  ConfirmReservationResponse,
  ReservationResponse,
} from './types/reservation-response.type';

@Controller('reservations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.USER)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReservationDto,
  ): Promise<ReservationResponse> {
    return this.reservationsService.create(user.id, dto);
  }

  @Get('my')
  findMy(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ReservationResponse[]> {
    return this.reservationsService.findMy(user.id);
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CancelReservationDto,
  ): Promise<ReservationResponse> {
    return this.reservationsService.cancel(id, user.id, dto);
  }

  @Patch(':id/confirm-borrow')
  confirmBorrow(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ConfirmReservationResponse> {
    return this.reservationsService.confirmBorrow(id, user.id);
  }
}
