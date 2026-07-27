import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { BorrowsService } from './borrows.service';
import { BorrowQueryDto } from './dto/borrow-query.dto';
import { RejectBorrowDto } from './dto/reject-borrow.dto';
import { ReturnBorrowDto } from './dto/return-borrow.dto';
import {
  BorrowResponse,
  PaginatedBorrowsResponse,
} from './types/borrow-response.type';

@Controller('admin/borrows')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminBorrowsController {
  constructor(private readonly borrowsService: BorrowsService) {}

  @Get()
  findAll(@Query() query: BorrowQueryDto): Promise<PaginatedBorrowsResponse> {
    return this.borrowsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<BorrowResponse> {
    return this.borrowsService.findOneForAdmin(id);
  }

  @Patch(':id/approve')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<BorrowResponse> {
    return this.borrowsService.approve(id, admin.id);
  }

  @Patch(':id/reject')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: RejectBorrowDto,
  ): Promise<BorrowResponse> {
    return this.borrowsService.reject(id, admin.id, dto);
  }

  @Patch(':id/return')
  returnBook(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: ReturnBorrowDto,
  ): Promise<BorrowResponse> {
    return this.borrowsService.returnBook(id, admin.id, dto);
  }
}
