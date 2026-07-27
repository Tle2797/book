import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { BorrowsService } from './borrows.service';
import { CreateBorrowDto } from './dto/create-borrow.dto';
import { BorrowResponse } from './types/borrow-response.type';

@Controller('borrows')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.USER)
export class BorrowsController {
  constructor(private readonly borrowsService: BorrowsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBorrowDto,
  ): Promise<BorrowResponse> {
    return this.borrowsService.create(user.id, dto);
  }

  @Get('my/history')
  findMyHistory(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BorrowResponse[]> {
    return this.borrowsService.findMyHistory(user.id);
  }

  @Get('my')
  findMyActive(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BorrowResponse[]> {
    return this.borrowsService.findMyActive(user.id);
  }
}
